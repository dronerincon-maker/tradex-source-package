'use client';
import {Button,ButtonLink} from '@/components/ui/button';
import {TestimonialsColumn} from '@/components/ui/testimonials-column';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowLeft, ArrowRight, ArrowUpRight, MoveHorizontal, Pause, Play, X } from 'lucide-react';

const reviews = [
  { name: 'Noah G.', initials: 'NG', avatar: '/assets/portraits/portrait-10.jpg', topic: 'Personal support', quote: 'He really goes out of his way to help' },
  { name: 'Tim W.', initials: 'TW', avatar: '/assets/portraits/portrait-07.jpg', topic: 'Clear alerts', quote: 'the alerts are super clear.' },
  { name: 'Sofia R.', initials: 'SR', avatar: '/assets/portraits/portrait-03.jpg', topic: 'Responsive support', quote: 'when I need support I get it pretty quick!' },
];
// One consistent illustrative portrait per named review, including every globe tile.
const portraitSrc = (i: number) => reviews[i % reviews.length].avatar;
const source = 'https://www.tradexlabs.io/reviews';
const columnReviews=Array.from({length:3},(_,column)=>reviews.map((_,row)=>{
 const reviewIndex=(column+row)%reviews.length;
 const review=reviews[reviewIndex];
 return {text:review.quote,image:portraitSrc(reviewIndex),name:review.name,role:'ORB member · excerpt',topic:review.topic};
}));

// Adapted from the supplied SphereImageGrid: Fibonacci placement, 3D rotation,
// depth scaling, drag momentum, and a spotlight dialog. Repeated orbit tiles
// point to the same three clearly named reviews; they are not extra reviewers.
const points = Array.from({ length: 18 }, (_, index) => {
  let phiDegrees = Math.acos(1 - 2 * index / 18) * 180 / Math.PI;
  const poleBonus = Math.pow(Math.abs(phiDegrees - 90) / 90, 0.6) * 35;
  phiDegrees = phiDegrees < 90 ? Math.max(5, phiDegrees - poleBonus) : Math.min(175, phiDegrees + poleBonus);
  // Stable jitter preserves the reference's organic placement without reshuffling on resize.
  const phi = (15 + phiDegrees / 180 * 150 + Math.sin(index * 13.37) * 5) * Math.PI / 180;
  const theta = 2 * Math.PI * index / ((1 + Math.sqrt(5)) / 2) + Math.sin(index * 9.17) * 10 * Math.PI / 180;
  return { x: Math.sin(phi) * Math.cos(theta), y: Math.cos(phi), z: Math.sin(phi) * Math.sin(theta), pole: phi < Math.PI / 6 || phi > Math.PI * 5 / 6, review: index % reviews.length };
});
const bound = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

function ReviewDialog({ index, close }: { index: number; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const review = reviews[index];
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflow; previous?.focus({ preventScroll: true }); };
  }, []);
  return <dialog className="sphere-dialog" ref={dialog} onCancel={close} onClick={e => { if (e.target === dialog.current) close(); }} aria-labelledby="sphere-dialog-title">
    <Button className="dialog-close" onClick={close} aria-label="Close review"><X size={20} /></Button>
    <img className="sphere-spotlight-portrait" src={portraitSrc(index)} alt="Illustrative synthetic portrait, not the quoted reviewer"/>
    <p className="eyebrow">{review.topic}</p>
    <h2 id="sphere-dialog-title">{review.name}</h2>
    <blockquote>“{review.quote}”</blockquote>
    <p>ORB member · selected excerpt</p><p className="avatar-disclosure">Illustrative portrait. Not the quoted reviewer.</p>
    <ButtonLink className="button" href={source} target="_blank" rel="noreferrer">Read the original review <ArrowUpRight size={17} /></ButtonLink>
    <p className="sphere-source-note">Published on TradeXLabs. Individual experience, not a guarantee of results or a review of this annual membership.</p>
  </dialog>;
}

export default function ReviewSphere() {
  const journey = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const transition = useRef(0);
  const [columnsActive,setColumnsActive]=useState(false);
  const [columnsVisible,setColumnsVisible]=useState(false);
  const tiles = useRef<(HTMLButtonElement | null)[]>([]);
  const [size, setSize] = useState(580);
  const [selected, setSelected] = useState(0);
  const [modal, setModal] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const physics = useRef({ x: Math.PI / 12, y: Math.PI / 12, vx: 0, vy: 0, dragging: false, startX: 0, startY: 0, lastX: 0, lastY: 0, moved: false, suppressClick: false, inView: false, hovered: false, hoveredNode: -1 });
  const settings = useRef({ paused: false, reduced: false, modal: false });
  settings.current = { paused, reduced, modal: modal !== null };

  useEffect(() => {
    const el = scene.current;
    if (!el) return;
    const measure = new ResizeObserver(entries => setSize(entries[0].contentRect.width));
    measure.observe(el);
    const observer = new IntersectionObserver(([entry]) => { physics.current.inView = entry.isIntersecting; }, { threshold: 0.05 });
    observer.observe(el);
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(mq.matches);
    change(); mq.addEventListener('change', change);
    return () => { measure.disconnect(); observer.disconnect(); mq.removeEventListener('change', change); };
  }, []);

  useEffect(() => {
    const update=(progress:number)=>{
      const raw=reduced?1:bound((progress-.18)/.57,0,1);
      transition.current=raw*raw*(3-2*raw);
      setColumnsActive(transition.current>.999);
      setColumnsVisible(transition.current>.55);
    };
    if(reduced){update(1);return;}
    gsap.registerPlugin(ScrollTrigger);
    const trigger=ScrollTrigger.create({trigger:journey.current,start:'top top',end:'bottom bottom',onUpdate:self=>update(self.progress),onRefresh:self=>update(self.progress)});
    update(trigger.progress);
    return()=>trigger.kill();
  },[reduced]);

  useEffect(() => {
    let frame = 0, previous = 0, paintedWidth = -1, paintedMorph = -1;
    const paint = () => {
      const p = physics.current;
      const canvasWidth = scene.current?.clientWidth || size;
      if (canvasWidth <= 0) return;
      const height = scene.current?.clientHeight || canvasWidth;
      const globeSize = canvasWidth < 700 ? canvasWidth : Math.min(canvasWidth * 0.57, 580, height * 0.85);
      const centerX = canvasWidth < 700 ? canvasWidth / 2 : globeSize / 2 + 10;
      const centerY = canvasWidth < 700 ? globeSize / 2 : height / 2;
      const radius = globeSize * 0.40;
      const baseSize = globeSize * 0.24;
      const t = transition.current;
      paintedWidth = canvasWidth; paintedMorph = t;
      if (stage.current) {
        stage.current.style.setProperty('--review-morph', String(t));
        stage.current.dataset.layout = t > 0.55 ? 'columns' : 'globe';
      }
      const columnCount=window.matchMedia('(min-width: 800px)').matches?3:1;
      const columnWidth=Math.min(columnCount===1?320:384,(canvasWidth-24*(columnCount-1))/columnCount);
      const columnLeft=(canvasWidth-(columnWidth+24)*columnCount+24)/2;
      const lerp = (a: number, b: number) => a + (b - a) * t;
      const cosineX = Math.cos(p.x), sineX = Math.sin(p.x), cosineY = Math.cos(p.y), sineY = Math.sin(p.y);
      const projected = points.map(point => {
        const x = point.x * cosineY + point.z * sineY;
        const z1 = -point.x * sineY + point.z * cosineY;
        const y = point.y * cosineX - z1 * sineX;
        const z = point.y * sineX + z1 * cosineX;
        const worldX = x * radius, worldY = y * radius, worldZ = z * radius;
        const ratio = Math.min(Math.hypot(worldX, worldY) / radius, 1);
        const centerScale = Math.max(0.3, 1 - ratio * (point.pole ? 0.4 : 0.7));
        const depthScale = (z + 1) / 2;
        return { x: worldX, y: worldY, z, scale: centerScale * Math.max(0.5, 0.8 + depthScale * 0.3), opacity: bound((worldZ + 30) / 20, 0, 1) };
      });
      // Keep foreground nodes readable when their projected positions converge.
      const scale = projected.map((p, i) => {
        let result = p.scale;
        projected.forEach((other, j) => {
          if (i === j || p.z > other.z || p.z < -0.2) return;
          const distance = Math.hypot(p.x - other.x, p.y - other.y);
          const min = baseSize * (p.scale + other.scale) * 0.46;
          if (distance < min) result = Math.min(result, p.scale * bound(distance / min, 0.72, 1));
        });
        return result;
      });
      projected.forEach((point, i) => {
        const tile = tiles.current[i]; if (!tile) return;
        const column=i%columnCount,row=Math.floor(i/columnCount)%3;
        const targetX=columnLeft+column*(columnWidth+24)+48;
        const targetY=height*.2+row*156+(column===1?-28:column===2?28:0);
        const width=lerp(baseSize,44),nodeHeight=width;
        const arc=Math.sin(t*Math.PI)*(column%2?35:-35);
        tile.style.width=`${width}px`;tile.style.height=`${nodeHeight}px`;
        tile.style.transform=`translate(${lerp(centerX+point.x,targetX)+arc-width/2}px,${lerp(centerY+point.y,targetY)-nodeHeight/2}px) scale(${lerp(p.hoveredNode===i?Math.min(1.2,scale[i]*1.2):scale[i],1)})`;
        tile.style.opacity=`${lerp(point.opacity,1)*(1-bound((t-.48)/.4,0,1))}`;
        tile.style.zIndex=`${Math.round(100+point.z*50*(1-t))}`;
        tile.style.pointerEvents=t>.35||point.z*radius< -30?'none':'auto';
      });
    };
    const animate = (time: number) => {
      const dt = Math.min((time - (previous || time)) / 16.667, 3); previous = time;
      const p = physics.current, s = settings.current;
      const active = p.inView && !document.hidden && !s.modal;
      if (active && !p.dragging && !s.reduced && !s.paused && !p.hovered) {
        if (transition.current < 0.02) {
          p.x = bound(p.x + p.vx * dt, -1.1, 1.1);
          p.y = (p.y + (p.vy + 0.005236) * dt) % (Math.PI * 2);
        }

        p.vx *= Math.pow(0.95, dt); p.vy *= Math.pow(0.95, dt);
      }
      if (active || (scene.current?.clientWidth || size) !== paintedWidth || transition.current !== paintedMorph) paint();
      frame = requestAnimationFrame(animate);
    };
    paint(); frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [size]);

  function nudge(direction: number) { if (transition.current > 0.35) return; physics.current.y += direction * 0.3; physics.current.vx = 0; physics.current.vy = 0; }
  const review = reviews[selected];
  return <>
    <div className="review-sphere-journey" id="review-globe" ref={journey} data-reduced={reduced}><span id="review-columns" className="review-morph-target" aria-hidden="true"/><span id="review-capsules" className="review-morph-target" aria-hidden="true"/><div className="review-scroll-stage" ref={stage} data-layout="globe"><div className="columns-heading" aria-hidden={!columnsVisible}><p className="eyebrow">FROM THE COMMUNITY</p><h3>Different traders. Real perspectives.</h3><p>Three sourced reviews, repeated in the columns. Portraits are illustrative.</p></div><div className="review-sphere-layout">
      <div className="review-orbit-area" aria-hidden={columnsVisible} inert={columnsVisible}>
        <div className="review-sphere" ref={scene} role="group" aria-label="Interactive sphere of three member reviews" tabIndex={0}
          onKeyDown={e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); nudge(e.key === 'ArrowRight' ? 1 : -1); } }}
          onPointerDown={e => { if (e.button !== 0) return; const p = physics.current; if (transition.current > 0.01) { p.suppressClick = false; p.moved = false; return; } p.dragging = true; p.moved = false; p.suppressClick = false; p.vx = p.vy = 0; p.startX = p.lastX = e.clientX; p.startY = p.lastY = e.clientY; }}
          onPointerMove={e => { const p = physics.current; if (!p.dragging) return; const dx = e.clientX - p.lastX, dy = e.clientY - p.lastY; if (Math.hypot(e.clientX - p.startX, e.clientY - p.startY) > 6) { p.moved = true; if (!scene.current?.hasPointerCapture(e.pointerId)) scene.current?.setPointerCapture(e.pointerId); } p.vx = e.pointerType === 'touch' ? 0 : bound(-dy * 0.006, -0.06, 0.06); p.vy = bound(dx * 0.006, -0.06, 0.06); p.x = bound(p.x + p.vx, -1.1, 1.1); p.y += p.vy; p.lastX = e.clientX; p.lastY = e.clientY; }}
          onPointerUp={e => { const p = physics.current; p.suppressClick = p.moved; p.dragging = false; if (scene.current?.hasPointerCapture(e.pointerId)) scene.current.releasePointerCapture(e.pointerId); }}
          onPointerCancel={() => { physics.current.dragging = false; physics.current.suppressClick = true; }}>
          <div className="sphere-wireframe" aria-hidden="true"><i /><i /><i /><span className="sphere-axis horizontal"/><span className="sphere-axis vertical"/></div>
          {points.map((point, i) => { const item = reviews[point.review]; return <Button key={i} ref={el => { tiles.current[i] = el; }} className={`sphere-review-tile ${point.review === selected ? 'is-selected' : ''}`} tabIndex={-1} aria-label={`Read ${item.name}'s review`} onPointerEnter={e => { if (e.pointerType === 'mouse') physics.current.hovered = true; physics.current.hoveredNode = i; }} onPointerLeave={() => { physics.current.hovered = false; physics.current.hoveredNode = -1; }} onClick={() => { if (physics.current.suppressClick) { physics.current.suppressClick = false; return; } setSelected(point.review); setModal(point.review); }}><span className="orbit-initials"><img src={portraitSrc(i)} alt="Illustrative portrait" draggable={false} loading="lazy"/></span><span className="orbit-copy"><span className="orbit-name">{item.name}</span><span className="orbit-topic">Illustrative portrait</span></span></Button>; })}
        </div>
        <div className="sphere-controls"><a className="skip-review-morph" href="#review-columns">Skip to review columns <ArrowRight size={12}/></a><span><MoveHorizontal size={14}/><span className="globe-hint">{reduced ? 'Browse member voices' : 'Drag to explore · scroll for reviews'}</span></span><div><Button onClick={() => nudge(-1)} aria-label="Rotate reviews left"><ArrowLeft size={15}/></Button><Button onClick={() => setPaused(!paused)} aria-label={paused ? 'Resume review motion' : 'Pause review motion'} disabled={reduced}>{paused || reduced ? <Play size={14}/> : <Pause size={14}/>}</Button><Button onClick={() => nudge(1)} aria-label="Rotate reviews right"><ArrowRight size={15}/></Button></div></div>
      </div>
      <div className="sphere-featured" aria-hidden={columnsVisible} inert={columnsVisible}>
        <p className="eyebrow muted">THREE MEMBER PERSPECTIVES</p><p className="portrait-disclosure">Illustrative portraits. These do not depict the quoted reviewers.</p>
        <div className="sphere-featured-copy" aria-live="polite" aria-atomic="true"><p className="sphere-featured-topic">{review.topic}</p><blockquote>“{review.quote}”</blockquote><p className="sphere-featured-author">{review.name}<span>ORB member · excerpt</span></p></div>
        <div className="sphere-review-picker" aria-label="Select a member review">{reviews.map((item, i) => <Button key={item.initials} onClick={() => setSelected(i)} aria-label={`Show ${item.name}'s review`} aria-pressed={selected === i}>{item.initials}</Button>)}</div>
        <Button className="text-link sphere-expand" onClick={() => setModal(selected)}>Expand this review <ArrowUpRight size={16}/></Button>
        <a className="sphere-source-link" href={source} target="_blank" rel="noreferrer">Published on TradeXLabs ↗</a>
      </div>
    </div>
    <div className="testimonial-columns-stage" aria-hidden={!columnsVisible} inert={!columnsVisible}>
      <div className="testimonial-columns-grid">{columnReviews.map((items,index)=><TestimonialsColumn key={index} className={`testimonial-column-${index+1}`} testimonials={items} duration={[24,30,27][index]} active={columnsActive&&modal===null} paused={paused} accessible={index===0}/>)}</div>
    </div>
    <div className="columns-footer" aria-hidden={!columnsVisible} inert={!columnsVisible}>
      <a href="#review-globe" className="columns-back"><ArrowLeft size={13}/> Back to globe</a>
      <Button onClick={()=>setPaused(!paused)} disabled={reduced} aria-label={paused?'Resume testimonial columns':'Pause testimonial columns'}>{paused||reduced?<Play size={13}/>:<Pause size={13}/>}<span>{paused?'Resume columns':'Pause columns'}</span></Button>
      <a href={source} target="_blank" rel="noreferrer">Read the originals <ArrowUpRight size={13}/></a>
    </div>
    </div></div>
    {modal !== null && <ReviewDialog index={modal} close={() => { setModal(null); physics.current.hovered = false; }} />}
  </>;
}
