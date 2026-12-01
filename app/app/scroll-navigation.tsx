'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowUp} from 'lucide-react';
const sections=[['approach','The film'],['setup','Proof'],['algorithm-portfolio','Algorithms'],['app-preview','App'],['community','Community'],['membership','Pricing']];
export default function ScrollNavigation(){
 const[visible,setVisible]=useState(false),[active,setActive]=useState('approach');const nav=useRef<HTMLElement>(null);
 useEffect(()=>{
  const update=()=>{const film=document.querySelector('.founder-film-frame')?.getBoundingClientRect();const viewingFilm=Boolean(film&&film.top<innerHeight*.85&&film.bottom>innerHeight*.25);setVisible(!viewingFilm&&scrollY>(document.getElementById("top")?.offsetHeight||innerHeight)-innerHeight*.4);let current='approach';for(const[id]of sections){const el=document.getElementById(id);if(el&&el.getBoundingClientRect().top<innerHeight*.45)current=id}setActive(current)};
  window.addEventListener('scroll',update,{passive:true});update();
  return()=>{window.removeEventListener('scroll',update)}
 },[]);
 return <nav ref={nav} className={`section-navigator ${visible?'is-visible':''}`} aria-label="Jump to section" aria-hidden={!visible}>{sections.map(([id,label])=><a key={id} href={`#${id}`} tabIndex={visible?0:-1} aria-current={active===id?'location':undefined}><span>{label}</span></a>)}<a href="#top" aria-label="Back to top" tabIndex={visible?0:-1}><ArrowUp size={14}/></a></nav>
}
