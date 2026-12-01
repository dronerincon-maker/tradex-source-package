'use client';

import {useEffect,useMemo,useRef,useState,type CSSProperties} from 'react';
import dynamic from 'next/dynamic';
import {useGSAP} from '@gsap/react';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {ArrowUpRight} from 'lucide-react';
import {AlgorithmGallery} from './algorithm-gallery';
import {Card,CardContent} from './card';
import {ButtonLink} from './button';
import {AssistantLink} from './assistant-link';
import {PORTFOLIO,calendarPoints} from '@/lib/portfolio';
import './algorithm-portfolio.css';

const LineChart9=dynamic(()=>import('./line-charts-9').then(module=>module.LineChart9),{
  loading:()=> <div className="algo-chart-loading" role="status">Loading chart…</div>,
});
gsap.registerPlugin(useGSAP,ScrollTrigger);
const money=(value:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2}).format(value);

export default function AlgorithmPortfolio(){
  const root=useRef<HTMLElement>(null),[selected,setSelected]=useState<string>('orb31');
  const strategy=PORTFOLIO.find(item=>item.id===selected)??PORTFOLIO[0];
  const points=useMemo(()=>calendarPoints(strategy.data.net.equity).map((point,trade)=>({...point,trade})),[strategy]);
  useGSAP(()=>{
    const media=gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)',()=>{
      gsap.fromTo('.portfolio-heading',{y:25},{y:0,ease:'none',scrollTrigger:{trigger:root.current,start:'top 90%',end:'top 35%',scrub:.5}});
      gsap.fromTo('.portfolio-dashboard',{y:35,opacity:.6},{y:0,opacity:1,ease:'none',scrollTrigger:{trigger:'.portfolio-dashboard',start:'top 95%',end:'top 40%',scrub:.6}});
    });
    return()=>media.revert();
  },{scope:root});
  useEffect(()=>{
    if(!root.current)return;
    let frame=0;
    const observer=new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>ScrollTrigger.refresh())});
    observer.observe(root.current);return()=>{cancelAnimationFrame(frame);observer.disconnect()};
  },[]);
  const view=strategy.data.net;
  return <section id="algorithm-portfolio" ref={root} className="section algorithm-portfolio" aria-labelledby="portfolio-heading">
    <div className="portfolio-heading"><p className="eyebrow">03 / THE ALGORITHM PORTFOLIO</p><div className="portfolio-heading-row"><h2 id="portfolio-heading">Four algorithms.<br/><em>One automated portfolio.</em></h2><p>Rules over reactions.<br/>Inspect the backtests.</p></div></div>
    <AlgorithmGallery selected={selected} onSelect={setSelected}/>
        <Card id="portfolio-comparison" className="portfolio-dashboard" style={{'--algo-color':strategy.color} as CSSProperties}>
          <CardContent className="algo-chart-content">
            <div className="algo-chart-heading" aria-live="polite" aria-atomic="true"><div><p className="algo-chart-label">{strategy.label} · NET BACKTEST P&amp;L</p><strong className="algo-chart-balance">{money(view.netProfit)}</strong></div><div className="algo-chart-context"><span>{strategy.family==='orb'?'Opening range':'Pivot structure'}</span><p>{strategy.data.period}</p></div></div>
            <div className="algo-chart-stats"><span>Trades <b>{strategy.data.trades.toLocaleString('en-US')}</b></span><span>Max. drawdown <b>{money(-view.maxDrawdown)}</b></span><span>Profit factor <b>{view.profitFactor.toFixed(2)}</b></span></div>
            <LineChart9 key={strategy.id} data={points} color={strategy.color} label={strategy.label}/>
            <div className="algo-chart-footer"><span>MNQ futures · After commissions · Hypothetical backtest</span><a href={`https://drive.google.com/file/d/${strategy.source.net.fileId}/view`} target="_blank" rel="noreferrer">Source <ArrowUpRight size={13}/></a></div>
          </CardContent>
        </Card>

    <div className="algo-section-bottom"><p>Original test windows and sizing. Slippage not modeled. Closed-trade drawdown only. Past performance does not predict future results.</p><div><AssistantLink surface="prop-oracle">Ask Oracle</AssistantLink><ButtonLink href="#app-preview" className="button">See the app <ArrowUpRight size={15}/></ButtonLink></div></div>
  </section>;
}
