"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { Loader2, WifiOff } from "lucide-react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";
export default function DevBanner() {
  const [status,setStatus]=useState<"checking"|"connected"|"disconnected">("checking");
  const active=useRef(false),pending=useRef(false);
  const check=useCallback(async()=>{
    if(pending.current)return;
    pending.current=true;setStatus("checking");
    try{const response=await fetch(`${API_BASE_URL}/api/health/`,{signal:AbortSignal.timeout(10000)});if(active.current)setStatus(response.ok?"connected":"disconnected");}
    catch{if(active.current)setStatus("disconnected");}
    finally{pending.current=false;}
  },[]);
  useEffect(()=>{active.current=true;void check();const timer=setInterval(()=>void check(),30000);return()=>{active.current=false;clearInterval(timer);};},[check]);
  if(status==="connected")return null;
  if(status==="checking")return <p role="status" className="flex items-center gap-2 mb-6 text-xs text-gray-400"><Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden="true"/>正在连接服务…</p>;
  return <div role="alert" className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-3 mb-6 text-sm text-red-300"><WifiOff className="w-4 h-4 shrink-0" aria-hidden="true"/><span className="flex-1">暂时无法连接服务。</span><button type="button" onClick={()=>void check()} className="min-h-11 px-3 rounded-lg hover:bg-red-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300">重试</button></div>;
}
