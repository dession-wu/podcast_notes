'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AudioLines, Search, FolderOpen, PenLine, NotebookPen, Settings, Home, ArrowRight, Upload, X, Download } from 'lucide-react';
import './GuestJournal.css';
import WaveCanvas from './WaveCanvas';
import {motion, useReducedMotion} from 'framer-motion';
import ImageTicketPreview from './motion/ImageTicketPreview';
import ContentTransition from './motion/ContentTransition';
const sampleImages = [{id:'cover',src:'/examples/journal-cover.svg',title:'留下一点自己的思考',filename:'journal-cover.svg',layoutId:'guest-cover'}, {id:'question',src:'/examples/journal-question.svg',title:'一个好问题',filename:'journal-question.svg',layoutId:'guest-question'}];
const modules = [
  {id:'overview',label:'概览',icon:Home,next:'/dashboard'},
  {id:'search',label:'播客搜索',icon:Search,next:'/dashboard/search'},
  {id:'library',label:'文件库',icon:FolderOpen,next:'/dashboard/library'},
  {id:'create',label:'内容创作',icon:PenLine,next:'/dashboard/create'},
  {id:'notes',label:'我的笔记',icon:NotebookPen,next:'/dashboard/notes'},
  {id:'settings',label:'设置',icon:Settings,next:'/account'},
];
const transcript = '有时我们听完一期播客，记住的只是几句话。如果能留下一个问题，再补上自己的理解，这段对话就能与下一次行动连接起来。';
export default function GuestJournal() {
  const reduced = useReducedMotion();
  const [previewIndex,setPreviewIndex]=useState<number|null>(null);
  const params = useSearchParams(), active = modules.find(x=>x.id===params.get('module')) || modules[0];
  const [sample, setSample] = useState('notes'), [intent, setIntent] = useState('开始整理');
  const dialog=useRef<HTMLDialogElement>(null);
  const gate=(action:string)=>{setIntent(action);dialog.current?.showModal();};
  const login='/login?next='+encodeURIComponent(active.next), register='/register?next='+encodeURIComponent(active.next);
  return <div className="journal-guest"><WaveCanvas className="jg-wave"/><a className="jg-skip" href="#journal-guest-main">跳到主要内容</a>
    <aside className="jg-sidebar"><Link className="jg-brand" href="/"><img src="/brand/icon.svg?v=20261126-mono1" width={32} height={32} alt=""/>播客手账</Link><nav aria-label="功能导航">{modules.map(({id,label,icon:Icon})=><Link key={id} href={'/guest?module='+id} aria-current={id===active.id?'page':undefined}><Icon size={18}/>{label}</Link>)}</nav><Link className="jg-back" href="/">返回产品首页</Link></aside>
    <div className="jg-body"><header><h1>{active.label}</h1><div><span className="jg-muted">游客 · 示例内容</span><a className="jg-button" href={login}>登录</a></div></header>
      <main id="journal-guest-main">
        {active.id==='overview' && <><div className="jg-heading"><h2>让听过的内容，留下来。</h2><button className="jg-button" onClick={()=>gate('上传音频')}><Upload size={16}/>上传音频</button></div><section className="jg-audio"><AudioLines size={40} strokeWidth={1.2}/><div><h3>一段谈论学习的对话</h3><p>虚构音频示例 · 未连接真实播放器</p></div><Link className="jg-outline" href="/guest?module=create">查看整理结果<ArrowRight size={16}/></Link></section><div className="jg-shortcuts"><Link href="/guest?module=library"><FolderOpen size={20}/>文件库</Link><Link href="/guest?module=notes"><NotebookPen size={20}/>阅读笔记</Link></div></>}
        {active.id==='search' && <section className="jg-paper"><h2>找到想听的内容</h2><form className="jg-search" onSubmit={e=>{e.preventDefault();gate('搜索播客');}}><label className="jg-sr" htmlFor="guest-podcast-search">播客关键词</label><input id="guest-podcast-search" placeholder="输入播客名称或话题"/><button className="jg-button" type="submit"><Search size={16}/>搜索播客</button></form><div className="jg-row"><AudioLines size={24}/><span>一段谈论学习的对话</span><Link className="jg-outline" href="/guest?module=create">查看示例</Link></div></section>}
        {active.id==='library' && <section className="jg-paper"><div className="jg-heading"><h2>文件库</h2><button className="jg-button" onClick={()=>gate('上传音频')}><Upload size={16}/>上传音频</button></div><div className="jg-row"><AudioLines size={24}/><div><strong>学习对话 · 示例音频</strong><p>示例记录，不包含真实文件</p></div><Link className="jg-outline" href="/guest?module=create">查看内容</Link></div></section>}
        {active.id==='create' && <section className="jg-paper"><div className="jg-heading"><h2>一段谈论学习的对话</h2><button className="jg-button" onClick={()=>gate('整理自己的播客')}>开始整理<ArrowRight size={16}/></button></div><div className="jg-tabs" role="group" aria-label="示例输出类型">{[['transcript','转写'],['notes','笔记'],['article','图文素材']].map(([id,label])=><button key={id} aria-pressed={sample===id} onClick={()=>setSample(id)}>{label}</button>)}</div><article className="jg-reading"><ContentTransition contentKey={sample}>{sample==='transcript'?<><p className="jg-muted">00:00 · 虚构片段</p><p>{transcript}</p></>:sample==='notes'?<><h3>把听到的观点，变成自己的问题</h3><p>{transcript}</p><h4>留给自己的一个行动</h4><p>下次听完，记下最有启发的一个观点，再用自己的经历检验它。</p></>:<><h3>听过之后，留下些什么？</h3><p>一段值得回味的对话，可以从一个问题开始记录。</p><p className="jg-muted">合成图文示例，点击图片查看。</p><div className="jg-image-samples">{sampleImages.map((image,index)=><button type="button" key={image.id} aria-label={"预览图文示例："+image.title} onClick={()=>setPreviewIndex(index)}><motion.img src={image.src} alt={image.title} layoutId={reduced?undefined:image.layoutId}/></button>)}</div></>}</ContentTransition></article><button className="jg-outline" onClick={()=>gate('导出内容')}><Download size={16}/>导出</button></section>}
        {active.id==='notes' && <section className="jg-paper"><div className="jg-heading"><h2>播客笔记</h2><button className="jg-button" onClick={()=>gate('新建笔记')}><PenLine size={16}/>新建笔记</button></div><article className="jg-reading"><h3>把听到的观点，变成自己的问题</h3><p>{transcript}</p><h4>我的思考</h4><p>值得收藏的，除了信息，还有当时想继续追问的线索。</p></article><button className="jg-outline" onClick={()=>gate('编辑笔记')}>编辑笔记</button></section>}
        {active.id==='settings' && <section className="jg-paper"><h2>个人模型设置</h2><button className="jg-button" onClick={()=>gate('配置个人模型')}>配置模型<Settings size={16}/></button></section>}
      </main>
    </div>
    <ImageTicketPreview images={sampleImages} index={previewIndex} onIndexChange={setPreviewIndex} onClose={()=>setPreviewIndex(null)}/>
    <dialog ref={dialog} className="jg-dialog" aria-labelledby="jg-login-title"><button autoFocus className="jg-close" aria-label="关闭登录提示" onClick={()=>dialog.current?.close()}><X size={19}/></button><h2 id="jg-login-title">登录后{intent}</h2><p>登录后可保存音频与笔记。</p><a className="jg-button" href={login}>登录并继续<ArrowRight size={16}/></a><a className="jg-outline" href={register}>创建账户</a></dialog>
  </div>;
}
