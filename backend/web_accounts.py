"""Independent accounts, private keys and revocable sessions for Podcast Notes."""
import hashlib
import hmac
import html
import json
import os
import re
import secrets
import sqlite3
import time
from pathlib import Path
from urllib.parse import parse_qs, urlencode
from backend.auth_navigation import safe_next
from cryptography.fernet import Fernet
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import HTMLResponse, RedirectResponse

DATA = Path(os.environ.get('ACCOUNT_DATA_DIR', '/app/data/accounts'))
DATA.mkdir(parents=True, exist_ok=True)
KEY = DATA / 'encryption.key'
if not KEY.exists():
    with KEY.open('xb') as stream:
        stream.write(Fernet.generate_key())
    KEY.chmod(0o600)
BOX = Fernet(KEY.read_bytes())
COOKIE = '__Host-podcast_session'
router = APIRouter()

def db():
    conn = sqlite3.connect(DATA / 'accounts.sqlite', timeout=30)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys=ON')
    return conn

with db() as conn:
    conn.executescript('''
    CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,password TEXT NOT NULL,key TEXT,provider TEXT DEFAULT 'bailian');
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),expires REAL NOT NULL);
    CREATE TABLE IF NOT EXISTS tasks(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),query TEXT NOT NULL,status TEXT NOT NULL,result TEXT,created_at TEXT NOT NULL,finished_at TEXT);
    CREATE TABLE IF NOT EXISTS attempts(ip TEXT NOT NULL,created REAL NOT NULL);
    ''')
    conn.execute("UPDATE tasks SET status='failed',result='服务重启，请重新提交问题。' WHERE status='running'")

def user(request):
    token = hashlib.sha256(request.cookies.get(COOKIE, '').encode()).hexdigest()
    with db() as conn:
        row = conn.execute('SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token=? AND s.expires>?', (token,time.time())).fetchone()
    if not row:
        raise HTTPException(401, '请先登录')
    return dict(row)

def digest(password, salt):
    return hashlib.pbkdf2_hmac('sha256', password.encode(), bytes.fromhex(salt), 600000).hex()

async def form(request):
    if request.headers.get('origin') != 'https://podcast.podnotes.cloud':
        raise HTTPException(403, '请从本产品页面提交')
    body = await request.body()
    if len(body) > 8192:
        raise HTTPException(413)
    return {k:v[0] for k,v in parse_qs(body.decode()).items()}

def throttle(request):
    # Gateway replaces, rather than trusts, the incoming client address header.
    ip=request.headers.get('x-real-ip', request.client.host)
    with db() as conn:
        conn.execute('DELETE FROM attempts WHERE created<?',(time.time()-600,))
        count=conn.execute('SELECT count(*) FROM attempts WHERE ip=?',(ip,)).fetchone()[0]
        if count>=20:
            raise HTTPException(429,'操作频繁，请十分钟后重试')
        conn.execute('INSERT INTO attempts VALUES(?,?)',(ip,time.time()))

STYLE=':root{color-scheme:dark;--bg:#030305;--surface:#0c0c12;--ink:#f8fafc;--muted:#a4a8b9;--line:#ffffff17;--action:#c7d2fe;--primary:#4f46e5}*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 72% 8%,#6366f115,transparent 58%),var(--bg);color:var(--ink);font:15px/1.75 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;min-height:100dvh}header,main,footer{width:min(1080px,calc(100% - 40px));margin:auto}header{display:flex;align-items:center;justify-content:space-between;padding:26px 0;border-bottom:1px solid var(--line)}a{color:var(--action);text-decoration:none}a:hover{color:#fff}nav{display:flex;gap:22px;align-items:center}h1{font-family:inherit;font-size:clamp(30px,4vw,48px);line-height:1.4;font-weight:600;letter-spacing:-.04em}h2{font-size:23px;font-weight:600}p{color:var(--muted)}main{padding:64px 0}.eyebrow{font-size:12px;letter-spacing:.16em;color:var(--action)}.button,button{display:inline-flex;align-items:center;justify-content:center;background:var(--primary);color:white;border:1px solid transparent;padding:12px 22px;min-height:44px;border-radius:12px;font:inherit;cursor:pointer;transition:background .16s,transform .16s}.button:hover,button:hover{background:#5b52ec}.button:active,button:active{transform:scale(.98)}.secondary{background:transparent;color:var(--action);border:1px solid #818cf842}.secondary:hover{background:#818cf812}.actions{display:flex;gap:14px;flex-wrap:wrap;margin-top:28px}.features{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:30px;margin:64px 0;padding-top:30px;border-top:1px solid var(--line)}.features span{color:var(--action)}.form{max-width:450px;margin:0 auto;padding:32px;border:1px solid var(--line);border-radius:20px;background:var(--surface);box-shadow:0 20px 70px #0005,0 0 70px #6366f108}.form h1{font-size:28px;margin-top:0}.form>p{font-size:14px}label{display:block;margin-top:18px;color:#e2e4ef;font-size:14px}input,select{display:block;width:100%;margin-top:8px;padding:12px;min-height:46px;border:1px solid #30303d;border-radius:10px;font:inherit;background:#08080d;color:var(--ink)}input::placeholder{color:#858a9e}input:hover,select:hover{border-color:#51516b}button{margin-top:24px}footer{padding:24px 0;border-top:1px solid var(--line);color:#858a9e;font-size:13px}.error{color:#fca5a5}input:focus-visible,a:focus-visible,button:focus-visible,select:focus-visible{outline:3px solid #818cf8;outline-offset:3px}@media(max-width:650px){.features{grid-template-columns:1fr;margin-top:40px;gap:16px}main{padding:36px 0}header{gap:16px;flex-wrap:wrap}nav{gap:12px;font-size:14px}.form{padding:24px}.form h1{font-size:25px}}@media(prefers-reduced-motion:reduce){button,a,input,select{transition:none}.button:active,button:active{transform:none}}'

STYLE += '.auth-password{position:relative}.form .auth-password input{padding-right:86px}.form .password-toggle{position:absolute;right:5px;top:8px;margin:0;width:auto;padding:8px 10px;min-height:42px;background:transparent;color:var(--action);border-radius:8px;font-size:12px}.form .auth-hint{font-size:12px;margin:6px 0;color:var(--muted)}.auth-guest-entry{display:block;text-align:center;margin-top:24px;padding-top:18px;border-top:1px solid var(--line);font-size:14px}.form button:disabled{opacity:.65;cursor:wait}.form .success{background:#142b23;color:#a7dfb6;font-size:14px;padding:12px;border-radius:12px}'

STYLE += 'nav form{margin:0}nav .nav-logout{background:transparent;color:var(--muted);border:0;min-height:44px;padding:8px 0;font-size:14px}nav .nav-logout:hover{color:var(--ink);background:transparent}'

# Minimal account-entry presentation.
STYLE += "/* Podcast account entry retains the black and indigo product identity. */\nbody:has(.auth-entry){min-height:100dvh;display:flex;flex-direction:column;background:radial-gradient(ellipse 600px 480px at 50% 0%,#6366f114,transparent 75%),#030305;color:#f8fafc}\nbody:has(.auth-entry)>header{width:min(1120px,calc(100% - 64px));min-height:80px;justify-content:flex-start;gap:0;border:0}\nbody:has(.auth-entry)>header>a,body:has(.auth-entry)>header nav>a:first-child{display:none!important}\nbody:has(.auth-entry)>header nav>a:last-child{display:inline-flex;align-items:center;gap:8px;min-height:44px;font-size:14px;color:#a4a8b9;border-radius:8px}\nbody:has(.auth-entry)>header nav>a:last-child::before{content:'←';font-size:18px}\nbody:has(.auth-entry)>main{width:min(380px,calc(100% - 48px));margin:clamp(28px,6vh,72px) auto 48px;padding:0}\n.form.auth-entry{width:100%;max-width:none;padding:0;margin:0;border:0;border-radius:0;box-shadow:none;background:transparent}\n.auth-entry .auth-identity{display:flex;flex-direction:column;align-items:center;gap:14px;width:fit-content;margin:auto;font-size:16px;font-weight:550;color:var(--ink)}\n.auth-entry .auth-identity img{width:44px;height:44px;border-radius:12px}\n.form.auth-entry h1{font-size:28px;font-weight:600;line-height:1.4;letter-spacing:-.6px;text-align:center;margin:16px 0 32px}\n.auth-entry form{margin:0}.form.auth-entry label{font-size:14px;font-weight:500;margin-top:20px;line-height:1.6;color:#d5d8e4}\n.form.auth-entry form>label:first-of-type{margin-top:0}\n.form.auth-entry input{min-height:48px;padding:11px 14px;margin-top:8px;border:1px solid #30303d;border-radius:11px;background:#0c0c12;color:var(--ink);font-size:16px;line-height:1.5;box-shadow:0 1px 2px #00000014;transition:border-color .16s,box-shadow .16s}\n.form.auth-entry input:hover{border-color:#56576c}.form.auth-entry input:focus{outline:2px solid transparent;outline-offset:2px;border-color:#818cf8;box-shadow:0 0 0 3px #818cf822}\n.form.auth-entry .auth-password input{padding-right:92px}\n.form.auth-entry .password-toggle{top:2px;right:2px;min-height:44px;min-width:44px;padding:8px 10px;border-radius:9px;color:#c7d2fe;font-size:12px}\n.form.auth-entry .password-toggle:hover{background:#818cf814;transform:none}\n.form.auth-entry .auth-hint{font-size:12px;line-height:1.6;color:#a4a8b9;margin:8px 0 0}\n.form.auth-entry button[type=submit]{min-height:48px;width:100%;margin-top:24px;border:1px solid var(--primary);border-radius:11px;font-size:15px;font-weight:550;box-shadow:0 2px 4px #4f46e51a}\n.form.auth-entry .auth-switch{text-align:center;font-size:14px;color:#a4a8b9;margin:20px 0 0}\n.auth-entry .auth-switch a{display:inline-flex;align-items:center;min-height:44px;text-decoration:underline;text-underline-offset:4px}\n.auth-entry .auth-guest-entry{display:block;width:fit-content;min-height:44px;padding:10px 14px;border:0;border-radius:10px;margin:20px auto 0;color:#a4a8b9;font-size:14px;transition:background .16s}\n.auth-entry .auth-guest-entry:hover{background:#ffffff08;color:var(--ink)}\n.form.auth-entry .error:empty{display:none}.form.auth-entry .error:not(:empty),.form.auth-entry .success{font-size:14px;line-height:1.7;margin:0 0 24px;padding:12px 14px;border-radius:11px}\nbody:has(.auth-entry)>footer{width:min(800px,calc(100% - 48px));margin-top:auto;padding:24px 0 28px;border:0;font-size:12px;text-align:center;color:#a4a8b9}\n@media(max-width:600px){body:has(.auth-entry)>header{width:calc(100% - 40px);min-height:68px}body:has(.auth-entry)>main{margin-top:28px;margin-bottom:40px}.form.auth-entry h1{font-size:26px;margin-bottom:28px}}\n\n.form.auth-entry .error:not(:empty){background:#351b2699;color:#fca5a5;border:1px solid #f8717126}\n"

def page(title, content, authenticated=False):
    navigation = '<a href="/dashboard">工作台</a><form method="post" action="/logout"><button type="submit" class="nav-logout">退出登录</button></form>' if authenticated else '<a href="/guest">游客体验</a><a href="/login">登录</a><a href="/register">注册</a><a href="https://podnotes.cloud/">个人主页</a>'
    if title in ('创建账户', '欢迎回来'): navigation = '<a href="/guest">游客体验</a><a href="/">返回首页</a>'
    return HTMLResponse('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" type="image/svg+xml" href="/brand/icon.svg?v=20261126-mono1"><link rel="alternate icon" href="/favicon.ico?v=20261126-mono1"><link rel="apple-touch-icon" href="/brand/icon-180.png?v=20261126-mono1"><script src="/auth-ui.js?v=20261125-authguest1" defer></script><title>'+html.escape(title)+' · 播客手账</title><style>'+STYLE+'</style><header><a href="/" aria-label="播客手账首页" style="display:inline-flex;align-items:center;gap:10px;white-space:nowrap;font-weight:600"><img src="/brand/icon.svg?v=20261126-mono1" width="34" height="34" alt="">播客手账</a><nav>'+navigation+'</nav></header><main>'+content+'</main><footer>听见，理解，留下。AI 辅助整理，内容由你核对。</footer></html>',headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"})

def auth_page(mode, error='', next_path='/dashboard', values=None):
    register = mode == 'register'
    title = '创建账户' if register else '欢迎回来'
    next_path = safe_next(next_path)
    values = values or {}
    escape = lambda value: html.escape(str(value), quote=True)
    fields = '<input type="hidden" name="next" value="'+escape(next_path)+'">'
    if register:
        fields += '<label>昵称<input name="name" required minlength="2" maxlength="40" autocomplete="nickname" value="'+escape(values.get('name', ''))+'"></label>'
    fields += '<label>邮箱<input name="email" type="email" required maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false" value="'+escape(values.get('email', ''))+'"></label>'
    fields += '<label for="auth-password">密码</label><div class="auth-password"><input id="auth-password" name="password" type="password" required minlength="'+('10' if register else '1')+'" maxlength="128" autocomplete="'+('new-password' if register else 'current-password')+'"'+(' aria-describedby="password-rule"' if register else '')+'><button type="button" class="password-toggle" data-password-toggle="auth-password" aria-pressed="false">显示密码</button></div>'
    if register:
        fields += '<p id="password-rule" class="auth-hint">至少 10 位，最多 128 位。</p><label>确认密码<input name="confirmation" type="password" required minlength="10" maxlength="128" autocomplete="new-password"></label>'
    label = '创建账户' if register else '登录'
    other = 'login' if register else 'register'
    switch = '/' + other + '?' + urlencode({'next': next_path})
    success = error.startswith('注册成功')
    return page(title, '<section class="form auth-entry"><a class="auth-identity" href="/" aria-label="播客手账首页"><img src="/brand/icon.svg?v=20261126-mono1" width="44" height="44" alt=""><span>播客手账</span></a><h1>'+title+'</h1><p class="'+('success' if success else 'error')+'" role="'+('status' if success else 'alert')+'">'+escape(error)+'</p><form data-auth-form method="post" action="/'+mode+'">'+fields+'<button type="submit" data-label="'+label+'">'+label+'</button></form><p class="auth-switch"><a href="'+escape(switch)+'">'+('已有账户？登录' if register else '还没有账户？注册')+'</a></p><a class="auth-guest-entry" href="/guest">先以游客身份体验</a></section>')

@router.get('/register')
def register_page(request:Request, next:str='/dashboard'):
    try: user(request)
    except HTTPException: return auth_page('register', next_path=next)
    return RedirectResponse(safe_next(next),303)

@router.get('/login')
def login_page(request:Request, next:str='/dashboard'):
    try: user(request)
    except HTTPException: return auth_page('login', next_path=next)
    return RedirectResponse(safe_next(next),303)

@router.post('/register')
async def register(request:Request):
    values=await form(request);throttle(request)
    email=values.get('email','').strip().lower(); password=values.get('password',''); name=values.get('name','').strip()
    if not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+',email) or len(email)>254 or not 2<=len(name)<=40 or not 10<=len(password)<=128 or password!=values.get('confirmation'):
        return auth_page('register','请检查昵称、邮箱，以及两次一致的至少 10 位密码。', values.get('next'), values)
    salt=secrets.token_hex(16)
    try:
        with db() as conn:
            conn.execute('INSERT INTO users(id,email,name,password) VALUES(?,?,?,?)',(secrets.token_hex(16),email,name,salt+':'+digest(password,salt)))
    except sqlite3.IntegrityError:
        return auth_page('register','该邮箱无法注册，请尝试登录或使用其他邮箱。', values.get('next'), values)
    return auth_page('login','注册成功，请登录后继续。', values.get('next'), {'email':email})

@router.post('/login')
async def login(request:Request):
    values=await form(request);throttle(request)
    with db() as conn:
        row=conn.execute('SELECT * FROM users WHERE email=?',(values.get('email','').strip().lower(),)).fetchone()
        salt,expected=(row['password'].split(':') if row else ('00'*16,'00'*32))
        actual=digest(values.get('password','')[:128],salt)
        if not row or not hmac.compare_digest(actual,expected):
            return auth_page('login','邮箱或密码不正确。', values.get('next'), {'email':values.get('email','')})
        token=secrets.token_urlsafe(48)
        conn.execute('DELETE FROM sessions WHERE expires<?',(time.time(),))
        conn.execute('INSERT INTO sessions VALUES(?,?,?)',(hashlib.sha256(token.encode()).hexdigest(),row['id'],time.time()+43200))
    response=RedirectResponse(safe_next(values.get('next')),303)
    response.set_cookie(COOKIE,token,max_age=43200,secure=True,httponly=True,samesite='lax',path='/')
    return response

@router.post('/logout')
async def logout(request:Request):
    await form(request)
    with db() as conn:
        conn.execute('DELETE FROM sessions WHERE token=?',(hashlib.sha256(request.cookies.get(COOKIE,'').encode()).hexdigest(),))
    response=RedirectResponse('/login',303);response.delete_cookie(COOKIE,secure=True,httponly=True,path='/');return response

@router.get('/account')
def account(request:Request, error: str = ''):
    try: current=user(request)
    except HTTPException: return RedirectResponse('/login?next=%2Faccount',303)
    from backend.web_llm import ledger
    quota=ledger().status(current['id'])
    status=('个人 Key 已配置，优先使用；留空保留。' if current['key'] else '默认百炼 qwen3.7-flash；运营服务未配置时请自备 Key。')+f" 每账号累计3次AI体验：已用 {quota['used']}，处理中 {quota['reserved']}，剩余 {quota['remaining']}。多段生成共用一次；删除 Key 不重置额度。"
    selected=current['provider']
    options=''.join('<option value="'+v+'"'+(' selected' if selected==v else '')+'>'+n+'</option>' for v,n in [('bailian','百炼 · 北京 qwen3.7-flash'),('deepseek','DeepSeek'),('openai','OpenAI')])
    return page('模型设置','<section class="form"><h1>配置你的模型</h1><p class="error" role="alert">'+html.escape(error)+'</p><p>'+status+'</p><form method="post" action="/account"><label>服务商<select name="provider">'+options+'</select></label><label>API Key<input type="password" name="key" autocomplete="off" maxlength="512" placeholder="输入新 Key，或留空保留"></label><button>保存并验证</button></form><form method="post" action="/account/delete-key"><button class="secondary">删除已保存的 Key</button></form><p>百炼配置：在阿里云百炼北京地域控制台开通按量模型服务，创建 API Key，确认账户余额及 qwen3.7-flash 权限。仅支持北京 Key；其他地域请勿混用。401 请检查 Key，403 检查权限，429 稍后重试或检查限流，余额不足请充值。验证使用个人 Key 的少量付费请求，不占免费次数。请勿在聊天中发送 Key。</p><p><a href="https://bailian.console.aliyun.com/" target="_blank" rel="noopener noreferrer">打开百炼控制台</a></p><p><a href="/dashboard">返回工作台 →</a></p></section>', authenticated=True)

@router.post('/account')
async def save_account(request:Request):
    current=user(request);values=await form(request)
    provider=values.get('provider');key=values.get('key','').strip()
    if provider not in ('bailian','deepseek','openai') or len(key)>512:
        raise HTTPException(400,'模型配置无效')
    if key:
        from backend.web_llm import ENDPOINTS
        from starlette.concurrency import run_in_threadpool
        def validate():
            from openai import OpenAI
            endpoint,model=ENDPOINTS[provider]
            params={'model':model,'messages':[{'role':'user','content':'回复 OK'}],'max_tokens':16}
            if provider=='bailian':params['extra_body']={'enable_thinking':False}
            return OpenAI(api_key=key,base_url=endpoint,timeout=20,max_retries=0).chat.completions.create(**params)
        try:await run_in_threadpool(validate)
        except Exception:return account(request,'个人 Key 验证失败，请检查地域、余额、模型权限和 Key 后重试；原配置已保留。')
    with db() as conn:
        if key:
            conn.execute('UPDATE users SET key=?,provider=? WHERE id=?',(BOX.encrypt(key.encode()).decode(),provider,current['id']))
        elif provider!=current['provider']:
            conn.execute('UPDATE users SET key=NULL,provider=? WHERE id=?',(provider,current['id']))
    return RedirectResponse('/account',303)

@router.post('/account/delete-key')
async def delete_key(request:Request):
    current=user(request);await form(request)
    with db() as conn: conn.execute('UPDATE users SET key=NULL WHERE id=?',(current['id'],))
    return RedirectResponse('/account',303)

@router.get('/auth/me')
def me(request:Request):
    current=user(request)
    from backend.web_llm import ledger
    return {'id':current['id'],'name':current['name'],'configured':bool(current['key']),'provider':current['provider'],'quota':ledger().status(current['id'])}
