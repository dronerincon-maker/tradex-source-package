'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {PrismLight as SyntaxHighlighter} from 'react-syntax-highlighter';
import yaml from 'react-syntax-highlighter/dist/cjs/languages/prism/yaml';
import json from 'react-syntax-highlighter/dist/cjs/languages/prism/json';
import {Check,Copy,FileCode2} from 'lucide-react';
import {Button} from './button';
SyntaxHighlighter.registerLanguage('yaml',yaml);SyntaxHighlighter.registerLanguage('json',json);
type CodeTab={name:string;code:string;language?:string;highlightLines?:number[]};
export type CodeBlockProps={language:string;filename:string;highlightLines?:number[]}&({code:string;tabs?:never}|{code?:never;tabs:CodeTab[]});
export function CodeBlock({language,filename,code,highlightLines=[],tabs=[]}:CodeBlockProps){
 const [copied,setCopied]=useState(false),[activeTab,setActiveTab]=useState(0),[status,setStatus]=useState('');
 const timeout=useRef<ReturnType<typeof setTimeout>|null>(null),buttons=useRef<(HTMLButtonElement|null)[]>([]),id=useId();
 const selected=Math.min(activeTab,Math.max(0,tabs.length-1)),active=tabs[selected],activeCode=active?.code??code??'',activeLanguage=active?.language||language,highlights=active?.highlightLines||highlightLines;
 useEffect(()=>()=>{if(timeout.current)clearTimeout(timeout.current)},[]);
 function select(index:number){setActiveTab(index);setCopied(false);setStatus('');if(timeout.current)clearTimeout(timeout.current)}
 async function copy(){try{await navigator.clipboard.writeText(activeCode);setCopied(true);setStatus('Setup summary copied.');if(timeout.current)clearTimeout(timeout.current);timeout.current=setTimeout(()=>setCopied(false),2000)}catch{setStatus('Clipboard unavailable. Select the summary text to copy it.')}}
 return <div className="tx-code-block">
  <div className="tx-code-title"><span><FileCode2 size={13}/>{filename}</span><Button aria-label="Copy setup summary" onClick={copy}>{copied?<Check size={14}/>:<Copy size={14}/>}<span>{copied?'Copied':'Copy'}</span></Button></div>
  {tabs.length>0&&<div className="tx-code-tabs" role="tablist" aria-label="Founder setup summary">{tabs.map((tab,index)=><Button ref={node=>{buttons.current[index]=node}} key={tab.name} id={`${id}-tab-${index}`} role="tab" aria-selected={selected===index} aria-controls={`${id}-panel`} tabIndex={selected===index?0:-1} onClick={()=>select(index)} onKeyDown={event=>{let next=index;if(event.key==='ArrowRight')next=(index+1)%tabs.length;else if(event.key==='ArrowLeft')next=(index-1+tabs.length)%tabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;event.preventDefault();select(next);buttons.current[next]?.focus()}}>{tab.name}</Button>)}</div>}
  <div className="tx-code-content" id={`${id}-panel`} role={tabs.length?'tabpanel':undefined} aria-labelledby={tabs.length?`${id}-tab-${selected}`:undefined} tabIndex={0} data-lenis-prevent>
   <SyntaxHighlighter language={activeLanguage} useInlineStyles={false} wrapLines showLineNumbers lineProps={number=>({className:highlights.includes(number)?'tx-highlight-line':''})} PreTag="div">{activeCode}</SyntaxHighlighter>
  </div><p className="tx-code-note">Readable inclusion summary. No code to install.</p><span className="sr-only" role="status">{status}</span>
 </div>;
}
