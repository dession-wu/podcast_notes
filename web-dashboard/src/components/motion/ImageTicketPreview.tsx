"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Download, ExternalLink, PanelBottomOpen, X } from "lucide-react";

export type TicketImage = {id:string;src:string;title:string;filename:string;layoutId?:string};

/** Native modal semantics keep Escape, focus containment and focus restoration intact. */
export default function ImageTicketPreview({images,index,onIndexChange,onClose,onDownloadAll}: {
  images:TicketImage[];index:number|null;onIndexChange:(index:number)=>void;onClose:()=>void;onDownloadAll?:()=>void;
}) {
  const ref=useRef<HTMLDialogElement>(null), restore=useRef<HTMLButtonElement>(null), collapse=useRef<HTMLButtonElement>(null);
  const gesture=useRef<{id:number;x:number;y:number}|null>(null);
  const [panel,setPanel]=useState(true),[failed,setFailed]=useState(false),[ready,setReady]=useState(false);
  const reduced=useReducedMotion(), titleId=useId();
  const active=index!==null && Number.isInteger(index) && index>=0 && index<images.length, image=active?images[index!]:null;
  useEffect(()=>{
    if(!active || !ref.current)return;
    const dialog=ref.current;
    if(!dialog.open)dialog.showModal();
    setReady(true);
    setPanel(true);
    const previous=document.body.style.overflow;
    document.body.style.overflow="hidden";
    return ()=>{document.body.style.overflow=previous;};
  },[active]);
  useEffect(()=>{setFailed(false);},[image?.id]);
  useEffect(()=>{const dialog=ref.current;return ()=>{dialog?.close();};},[]);
  const change=(direction:number)=>{
    if(index===null || images.length<2)return;
    onIndexChange((index+direction+images.length)%images.length);
  };
  const download=()=>{
    if(!image || failed)return;
    const anchor=document.createElement('a');anchor.href=image.src;anchor.download=image.filename;anchor.click();
  };
  const togglePanel=(open:boolean)=>{
    setPanel(open);
    requestAnimationFrame(()=>{(open?collapse.current:restore.current)?.focus();});
  };
  return <dialog ref={ref} className="pn-ticket-dialog" aria-labelledby={titleId}
    onCancel={event=>{event.preventDefault();onClose();}}
    onClick={event=>{if(event.target===event.currentTarget)onClose();}}
    onKeyDown={event=>{
      if(event.key==='Tab'){
        const controls=Array.from(ref.current?.querySelectorAll<HTMLElement>('button:not([disabled]),a[href]') || []).filter(element=>!element.closest('[inert]') && element.getClientRects().length>0);
        const first=controls[0],last=controls[controls.length-1];
        if(event.shiftKey && document.activeElement===first){event.preventDefault();last?.focus();}
        else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first?.focus();}
      }
      if(event.key==='ArrowLeft'){event.preventDefault();change(-1);}
      if(event.key==='ArrowRight'){event.preventDefault();change(1);}
    }}>
    <AnimatePresence onExitComplete={()=>{if(!active){ref.current?.close();setReady(false);}}}>
      {image && ready && <motion.section key="ticket" className="pn-ticket-stage" data-expanded={!panel}
        initial={reduced?false:{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:reduced?0:12}}
        transition={{duration:reduced?0:.18}} aria-label="图片预览" onClick={event=>event.stopPropagation()}>
        <h2 id={titleId} className="pn-visually-hidden">{image.title} · 图片预览</h2>
        <button type="button" className="pn-ticket-close" aria-label="关闭图片预览" autoFocus onClick={onClose}><X size={20}/></button>
        <div className="pn-ticket-art" onPointerDown={event=>{
          // Native scrolling and pinch zoom take priority. Navigation has explicit buttons.
          gesture.current=event.isPrimary && event.pointerType!=='mouse' ? {id:event.pointerId,x:event.clientX,y:event.clientY}:null;
        }} onPointerUp={event=>{
          const start=gesture.current;gesture.current=null;
          if(start && event.pointerId===start.id && event.isPrimary && Math.abs(event.clientX-start.x)>80 && Math.abs(event.clientY-start.y)<45)change(event.clientX<start.x?1:-1);
        }} onPointerCancel={()=>{gesture.current=null;}}>
          <motion.div className="pn-ticket-image" layout={!reduced} transition={{type:'spring',stiffness:260,damping:30}}>
            <motion.img key={image.id} layoutId={reduced?undefined:image.layoutId}
              src={image.src} alt={image.title} draggable={false} onError={()=>setFailed(true)}
              transition={{type:'spring',stiffness:260,damping:30}}/>
            {failed && <p className="pn-ticket-error" role="alert">图片暂时无法加载，请关闭后重试。</p>}
          </motion.div>
          {images.length>1 && <><button type="button" className="pn-ticket-prev" aria-label="上一张图片" onClick={()=>change(-1)}><ChevronLeft size={22}/></button><button type="button" className="pn-ticket-next" aria-label="下一张图片" onClick={()=>change(1)}><ChevronRight size={22}/></button></>}
        </div>
        <div className="pn-ticket-controls" data-open={panel}>
          <motion.div className="pn-ticket-panel" aria-hidden={!panel} inert={!panel}
            animate={{opacity:panel?1:0,y:panel?0:reduced?0:24}}
            transition={{duration:reduced?0:.22,ease:[.22,1,.36,1]}}>
            <div className="pn-ticket-caption"><div><h3>{image.title}</h3><p>{index!+1} / {images.length}</p></div><button ref={collapse} type="button" aria-label="收起图片信息" onClick={()=>togglePanel(false)}><X size={18}/></button></div>
            <motion.div className="pn-ticket-actions" initial={reduced?false:{opacity:0,y:8}} animate={{opacity:1,y:0}}
              transition={{duration:reduced?0:.18,delay:reduced?0:.15}}>
              <button type="button" onClick={download} disabled={failed}><Download size={16}/>下载图片</button>
              <a href={image.src} target="_blank" rel="noopener noreferrer"><ExternalLink size={16}/>查看原图</a>
              {onDownloadAll && <button type="button" onClick={onDownloadAll}><Download size={16}/>下载全部</button>}
            </motion.div>
          </motion.div>
        </div>
        {!panel && <motion.button ref={restore} type="button" className="pn-ticket-restore" onClick={()=>togglePanel(true)}
          initial={reduced?false:{opacity:0,y:8}} animate={{opacity:1,y:0}}><PanelBottomOpen size={17}/>显示图片信息</motion.button>}
      </motion.section>}
    </AnimatePresence>
  </dialog>;
}
