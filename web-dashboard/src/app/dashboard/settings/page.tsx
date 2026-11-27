"use client";
import { useEffect, useState, type FormEvent } from "react";
import { KeyRound, Mic, Search, Save, ArrowUpRight } from "lucide-react";
import { getApplicationSettings, saveApplicationSettings } from "@/lib/api";

export default function SettingsPage() {
  const [loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false);
  const [error,setError]=useState(""),[message,setMessage]=useState("");
  const [configured,setConfigured]=useState<Record<string,boolean>>({});
  const [voice,setVoice]=useState(""),[searchKey,setSearchKey]=useState(""),[searchSecret,setSearchSecret]=useState("");
  async function load(){
    setError("");
    try { const result=await getApplicationSettings();setConfigured(result.configured);setLoaded(true); }
    catch {setError("设置加载失败，请重试。");}
  }
  useEffect(()=>{void load();},[]);
  async function save(event:FormEvent){
    event.preventDefault();setBusy(true);setError("");setMessage("");
    try {
      const result=await saveApplicationSettings({llm_provider:"openai",llm_api_key:"",stt_engine:"elevenlabs",stt_api_key:voice,podcastindex_key:searchKey,podcastindex_secret:searchSecret});
      setConfigured(result.configured);setVoice("");setSearchKey("");setSearchSecret("");setMessage("个人配置已保存。");
    } catch(error) {setError(error instanceof Error?error.message:"保存失败，请重试。");}
    finally{setBusy(false);}
  }
  const field=(label:string,value:string,change:(value:string)=>void,configuredKey:string)=><label>{label}<input type="password" autoComplete="off" spellCheck={false} value={value} onChange={event=>change(event.target.value)} placeholder={configured[configuredKey]?"已配置，留空保留":"填写你自己的 Key"} disabled={!loaded||busy}/></label>;
  return <div className="personal-settings">
    <style>{`.personal-settings{max-width:850px;margin:0 auto;padding:24px 0 64px;color:#f8fafc}.personal-settings section,.personal-settings>details{background:#0c0c12;border:1px solid #ffffff12;border-radius:20px;padding:24px;margin:0 0 20px}.personal-settings h2{display:flex;gap:10px;align-items:center;font-size:18px;font-weight:550}.personal-settings section p,.personal-settings details p{margin:12px 0;color:#a4a8b9;font-size:14px;line-height:1.75}.personal-settings a{color:#c7d2fe;display:inline-flex;align-items:center;gap:8px;min-height:44px;margin-top:12px;border-radius:8px}.personal-settings label{display:block;font-size:14px;margin-top:20px;color:#dce0ee}.personal-settings input{display:block;width:100%;min-height:48px;margin-top:8px;padding:11px 14px;font-size:16px;border:1px solid #30303d;border-radius:11px;background:#08080d;color:#f8fafc;transition:border-color .16s,box-shadow .16s}.personal-settings input:hover{border-color:#56576c}.personal-settings input:focus{border-color:#818cf8;box-shadow:0 0 0 3px #818cf820}.personal-settings button{display:inline-flex;gap:8px;align-items:center;justify-content:center;min-height:44px;padding:10px 18px;border-radius:11px;background:#4f46e5;color:#fff;font-size:14px;transition:background .16s,transform .16s}.personal-settings button:hover:not(:disabled){background:#5b52ec}.personal-settings button:active:not(:disabled){transform:scale(.985)}.personal-settings button:disabled{opacity:.5;cursor:not-allowed}.personal-settings :is(input,button,a,summary):focus-visible{outline:2px solid #818cf8;outline-offset:3px}.personal-settings .status{padding:12px 0;color:#a7dfb6;font-size:14px}.personal-settings .status:empty{display:none}.personal-settings .error{padding:12px 0;color:#fca5a5}.personal-settings>details{margin-top:24px;background:transparent}.personal-settings summary{display:flex;align-items:center;min-height:44px;cursor:pointer;font-size:14px;color:#a4a8b9}@media(max-width:600px){.personal-settings{padding-top:8px}.personal-settings section,.personal-settings>details{padding:20px}}@media(prefers-reduced-motion:reduce){.personal-settings *{transition:none!important}.personal-settings button:active{transform:none!important}}`}</style>

    <section><h2><KeyRound size={20}/> AI 笔记模型</h2><a href="/account">管理模型与额度 <ArrowUpRight size={16}/></a></section>
    <form onSubmit={save}>
      <section><h2><Mic size={20}/> 语音转写</h2><p>使用 ElevenLabs Scribe 转写音频，费用由你的服务账号承担。</p>{field("ElevenLabs API Key",voice,setVoice,"stt_api_key")}</section>
      <section><h2><Search size={20}/> 播客搜索</h2><p>搜索需要 PodcastIndex 配置。通过 RSS 或音频直链导入时可先跳过。</p>{field("PodcastIndex API Key",searchKey,setSearchKey,"podcastindex_key")}{field("PodcastIndex API Secret",searchSecret,setSearchSecret,"podcastindex_secret")}</section>
      <p className="status" role="status">{message||(!loaded&&!error?"正在加载个人配置…":"")}</p>
      {error&&<div className="error" role="alert">{error} {!loaded&&<button type="button" onClick={()=>void load()}>重新加载</button>}</div>}
      <button disabled={!loaded||busy} type="submit"><Save size={16}/>{busy?"保存中…":"保存个人配置"}</button>
    </form>
    <details><summary>配置与文件保存说明</summary><p>Key 保存后不回显，留空保留原配置。音频与笔记保存在个人工作空间，下载时由浏览器选择本机位置。</p></details>
  </div>;
}
