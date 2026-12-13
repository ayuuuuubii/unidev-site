"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, Mic, Square, X } from "lucide-react";
import { draftSource, wireframe, draftNames } from "./wireframes";
import type { GenScreen } from "./useGeneration";

export function Sheet({title,children,close}:{title:string;children:ReactNode;close:()=>void}) {
  const box=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=box.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return <dialog ref={box} aria-label={title} className="ws-sheet" onCancel={close}
    onClick={e=>{ if(e.target===box.current) close(); }}>
    <div><header><strong>{title}</strong><button type="button" onClick={close} aria-label="Close"><X/></button></header>{children}</div>
  </dialog>;
}

export function CopyText({value,label}:{value:string;label:string}) {
  const [status,setStatus]=useState("");
  useEffect(()=>{
    if (!status) return;
    const id=setTimeout(()=>setStatus(""),2400);
    return ()=>clearTimeout(id);
  },[status]);
  return <button className="ws-primary" onClick={async()=>{
    try { await navigator.clipboard.writeText(value); setStatus("Copied"); }
    catch { setStatus("Select the text to copy"); }
  }}>{status==="Copied"?<Check/>:<Copy/>}{status||label}</button>;
}

export function SourceView({screens,selected,preview,android}:{
  screens:GenScreen[];selected:string|null;preview:boolean;android:boolean
}) {
  const list=screens.length?screens:draftNames.map((title):GenScreen=>({title,id:title}));
  const [index,setIndex]=useState(()=>Math.max(0,list.findIndex(s=>"app-"+s.id===selected)));
  const item=list[index]??list[0];
  const source=screens.length?item.html??item.draft??"":wireframe(item.title);
  const step=(d:number)=>setIndex(i=>(i+list.length+d)%list.length);
  return <div className="ws-source">
    <div><button aria-label="Previous screen" onClick={()=>step(-1)}><ChevronLeft/></button>
      <span>{index+1} / {list.length} · {item.title}</span>
      <button aria-label="Next screen" onClick={()=>step(1)}><ChevronRight/></button></div>
    {preview ? <div className={"ws-mock"+(android?" android":"")}><Image unoptimized width={222} height={497} alt={item.title} src={draftSource(item.title)}/></div> :
      <><pre tabIndex={0}><code>{source||"This screen is still being written."}</code></pre>
        {source && <CopyText value={source} label={screens.length?"Copy HTML":"Copy SVG"}/>}</>}
  </div>;
}

export function exportFlow() {
  const file = new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="1512" height="580">
    <rect width="100%" height="100%" fill="#f7f8fa"/>
    ${draftNames.map((name,i)=>`<g transform="translate(${26+248*i} 24)"><text font-family="Arial" y="15">${name}</text><g transform="translate(0 32)">${wireframe(name)}</g></g>`).join("")}
  </svg>`], {type:"image/svg+xml"});
  const link=document.createElement("a");
  link.href=URL.createObjectURL(file);
  link.download="uniDev-wireframes.svg";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),10000);
}

type Speech = {
  lang:string; start:()=>void; stop:()=>void; abort:()=>void;
  onresult:(event:{results:ArrayLike<ArrayLike<{transcript:string}>>})=>void;
  onend:()=>void; onerror:()=>void;
};
type SpeechWindow = Window & {SpeechRecognition?:new()=>Speech;webkitSpeechRecognition?:new()=>Speech};
export function Voice({append}:{append:(text:string)=>void}) {
  const mic=useRef<Speech|null>(null);
  const [on,setOn]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>()=>{mic.current?.abort();},[]);
  const toggle=()=>{
    if(mic.current){mic.current.stop();return;}
    const env=window as SpeechWindow;
    const Engine=env.SpeechRecognition||env.webkitSpeechRecognition;
    if(!Engine) {setError("Voice input is unavailable in this browser.");return;}
    const fail=()=>{setOn(false);mic.current=null;setError("Couldn’t hear you. Check microphone access or type instead.");};
    try {
      const session=new Engine();
      session.lang=navigator.language;
      session.onend=()=>{setOn(false);mic.current=null;};
      session.onerror=fail;
      session.onresult=e=>{const words=e.results[0]?.[0]?.transcript;if(words)append(words);};
      mic.current=session;session.start();setOn(true);
    } catch {fail();}
  };
  return <><button type="button" className="ws-mic" aria-label={on?"Stop dictation":"Dictate a message"} aria-pressed={on} title="Dictate a message" onClick={toggle}>
    {on?<Square fill="currentColor"/>:<Mic/>}</button>
    {error && <button type="button" className="ws-notice" onClick={()=>setError("")}>{error}<X/></button>}</>;
}
