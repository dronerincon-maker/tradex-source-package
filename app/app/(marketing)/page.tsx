'use client';
import {MagicText} from '@/components/ui/magic-text';
import {Button,ButtonLink} from '@/components/ui/button';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowUpRight, ArrowDown, ArrowRight, Pause, Play, Plus, Minus } from 'lucide-react';
import ReviewSphere from '@/app/review-sphere';
import FitAssessment from '@/app/fit-assessment';
import FounderCapabilities from '@/components/ui/founder-capabilities';
import {CinematicHero} from '@/components/ui/cinematic-landing-hero';
import ScrollNavigation from '@/app/scroll-navigation';
import {ParallaxComponent} from '@/components/ui/parallax';
import {AssistantLink} from '@/components/ui/assistant-link';
import {Community} from '@/app/product-previews';
import {SetupChapters} from '@/app/horizontal-chapters';
import AlgorithmPortfolio from '@/components/ui/algorithm-portfolio';

const scenes = [
  {id:'01-precision',label:'Precision',alt:'Sculptural titanium X in a quiet concrete research laboratory'},
  {id:'02-windows-desk',label:'Windows server',alt:'A Windows trading workstation displaying a TradeXLabs ORB chart study'},
  {id:'03-tradex-charts',label:'TradeXLabs ORB',alt:'A close-up Windows monitor with a TradeXLabs ORB chart reference'},
  {id:'04-windows-operation',label:'Automated execution',alt:'A dual-monitor Windows trading workstation with a TradeXLabs chart'},
  {id:'05-discipline',label:'Discipline',alt:'Precisely aligned graphite plates with periwinkle glass separators'},
];
const trust = 'Futures trading involves substantial risk. No guaranteed results.';
const disclosure = 'Futures trading involves substantial risk of loss. Backtests are hypothetical and do not predict future results. Automation requires your oversight. TradeXLabs provides software, infrastructure and education, not prop-firm accounts. Alex and Prop Oracle are AI assistants, not financial advisers.';
const src=(i:number)=>`/assets/${scenes[i].id}.jpg`;

function Brand(){return <a className="brand brand-original" href="#top" aria-label="TradeXLabs home"><img src="/brand/logo-lockup.png" alt="TradeXLabs" width={937} height={140}/></a>}
function Journey(){
 function watchFilm(event:MouseEvent<HTMLAnchorElement>){
  const target=document.getElementById('approach');if(!target)return;
  event.preventDefault();event.stopPropagation();
  const top=target.getBoundingClientRect().top+window.scrollY;
  const scroll=new CustomEvent('tradex:scroll-to',{cancelable:true,detail:{top,immediate:false}});
  if(window.dispatchEvent(scroll))window.scrollTo({top,behavior:'instant'});
  history.replaceState(null,'','#approach');
 }
 const film=useRef<HTMLVideoElement>(null);
 const [active,setActive]=useState(0),[paused,setPaused]=useState(false),[reduced,setReduced]=useState(false);
 useEffect(()=>{const mq=matchMedia('(prefers-reduced-motion: reduce)'); const update=()=>setReduced(mq.matches);update();mq.addEventListener('change',update);return()=>mq.removeEventListener('change',update)},[]);
 useEffect(()=>{if(paused||reduced)return;const timer=setTimeout(()=>setActive(v=>(v+1)%5),9000);return()=>clearTimeout(timer)},[paused,reduced,active]);
 useEffect(()=>{if(!film.current)return;if(paused||reduced)film.current.pause();else film.current.play().catch(()=>{})},[paused,reduced,active]);
 return <section id="top" className="journey journey-direct" aria-label="TradeXLabs visual introduction"><div className="journey-stage" data-phase="dark">
  <div className="journey-intro">
   <div className="hero-visual" aria-hidden="true">{scenes.map((s,i)=><img key={s.id} className={active===i?'slide active':'slide'} src={src(i)} alt="" fetchPriority={i===0?'high':'auto'}/>)}<video key={scenes[active].id} ref={film} className="hero-film active" poster={src(active)} autoPlay={!paused&&!reduced} muted loop playsInline preload="none" src={reduced?undefined:`/assets/${scenes[active].id}-motion.mp4`}/><div className="hero-shade"/></div>
   <div className="hero-copy"><p className="eyebrow">FOUNDER PRO</p><h1>The Future<br/>of <em>Futures.</em></h1><p className="hero-description">Take emotion out of execution. Four algorithms. Automated rules. AI support.</p><div className="hero-actions"><ButtonLink className="button" href="#founder-seat">Apply for access <ArrowUpRight size={18}/></ButtonLink><a className="text-link" href="#approach" onClick={watchFilm}>Watch the film · 32s <Play size={15}/></a><AssistantLink surface="founder-pro">Ask Alex</AssistantLink></div><p className="trust hero-trust">{trust}</p></div>
   <div className="hero-controls"><span className="eyebrow">SCROLL TO WATCH THE FILM</span><ArrowDown size={16}/><Button onClick={()=>setPaused(!paused)} aria-label={paused?'Play background motion':'Pause background motion'}>{paused?<Play size={14}/>:<Pause size={14}/>}</Button></div>
  </div>
  <header className="nav hero-header"><Brand/><ButtonLink className="nav-cta" href="#founder-seat">Apply for access <ArrowUpRight size={14}/></ButtonLink></header>
 </div></section>
}

const questions=[
 ["What’s included in Founder Pro?",'Four ORB + PIVOTS algorithms, automated execution on a managed Windows server, the desktop and mobile app, AI assistants, and setup support.'],
 ['Is there a month-to-month option?','No. Founder Pro is an annual commitment: $399 per month, billed yearly as $4,788. Pay the year up front by crypto or another approved non-chargeback method and the total is $4,069.80, 15% off.'],
 ['What does the grandfather clause mean?','Founders keep their locked rate and move into the $8,000 Institutional tier at no additional license cost when it opens. The founding cohort is capped at 50 seats.'],
 ['Do I need my own VPS or server?','No. Founder Pro includes a managed execution server with ORB and PIVOTS preloaded and your supported prop-firm platform connected before your first session.'],
 ['Which prop firms are supported?','Tradeify, MyFundedFutures, Lucid, and Take Profit Trader. You bring your own account with the firm. TradeXLabs does not issue evaluations or accounts.'],
 ['What do the AI assistants do?','Alex helps assess your fit and setup. Prop Oracle answers product, research and firm-rule questions with source references when available. AI supports your decisions. The configured algorithms execute the trades. Neither assistant places orders.'],
 ['Is any result guaranteed?','No. Futures trading involves substantial risk of loss. TradeXLabs provides software, infrastructure, and education. We do not promise profit, income, funded status, evaluation outcomes, or payouts.'],
];

export default function Page(){return <><ScrollNavigation/><a className="access-skip" href="#membership">Skip to pricing</a><ParallaxComponent><Journey/>
<FounderCapabilities/>
<SetupChapters/>
<AlgorithmPortfolio/>
<CinematicHero/>
<Community/>
<section id="reviews" className="reviews section"><div className="section-top"><p className="eyebrow">MEMBER REVIEWS</p><a className="text-link" href="https://www.tradexlabs.io/reviews" target="_blank" rel="noreferrer">Read the originals <ArrowUpRight size={15}/></a></div><div className="review-heading"><h2><MagicText text={"Don’t take our word."}/><br/><MagicText text="Read theirs."/></h2></div><ReviewSphere/><div className="section-action"><p className="review-disclosure">Published ORB member feedback. Individual experiences, not verified Founder Pro results.</p><a className="text-link" href="#membership">Explore Founder Pro <ArrowRight size={17}/></a></div></section>
<section id="membership" className="section membership"><div className="section-top"><p className="eyebrow">PRICING / FOUNDER PRO</p><span className="eyebrow muted">50-SEAT FOUNDING COHORT</span></div><div className="split-heading"><h2><MagicText text="Four algorithms."/><br/><em>One founder rate.</em></h2><p>Trading algorithms. Automated execution. AI support.</p></div><div className="pricing-grid"><article className="price-panel"><p className="eyebrow">ANNUAL BILLING</p><div className="founder-amount">$399<span>/mo</span></div><p>Annual commitment. $4,788 charged yearly.</p><p className="price-detail">Your founder rate stays locked.</p></article><article className="price-panel featured-price"><p className="eyebrow">PAY IN FULL · 15% OFF</p><div className="founder-amount">$4,069.80</div><p>The full year, 15% off</p><p className="price-detail">Crypto or an approved non-chargeback method. Confirm eligibility with the team.</p></article><article className="price-panel"><p className="eyebrow">INSTITUTIONAL UPGRADE</p><div className="founder-amount">$0</div><p>Extra license cost for founders</p><p className="price-detail">The $8,000 Institutional tier, included when it opens.</p></article></div><div className="section-action"><p>Application first. Access after review.</p><ButtonLink className="button" href="#founder-seat">Apply for access <ArrowUpRight size={17}/></ButtonLink></div><div className="assistant-actions pricing-assistants"><AssistantLink surface="pricing">Talk it through with Alex</AssistantLink></div></section>
<section id="founder-questions" className="faq section"><div><p className="eyebrow">QUESTIONS FOUNDERS ASK</p><h2><MagicText text={"Before you"}/><br/><em><MagicText text={"apply."}/></em></h2><div className="assistant-actions"><AssistantLink surface="prop-oracle">Ask Prop Oracle</AssistantLink></div></div><div className="questions">{questions.map(([q,a])=><details key={q} id={q==='Which prop firms are supported?'?'supported-firms':undefined}><summary>{q}<Plus className="plus" size={18}/><Minus className="minus" size={18}/></summary><p>{a}</p></details>)}</div></section>
<section id="founder-seat" className="section closing"><h2><MagicText text="Ready to trade"/><br/><MagicText text="by your rules?"/></h2><p><MagicText text={"Talk to Alex. Access starts with a fit review."}/></p><FitAssessment/><a className="text-link" href="mailto:ai@tradexlabs.io">Talk to the team <ArrowUpRight size={16}/></a></section>
</ParallaxComponent><footer id="footer" className="footer"><div id="footer-links" className="footer-main"><Brand/><span>Your rules. Automated execution. AI support.</span><a href="#top">Back to top ↑</a></div><p id="risk-disclosure">{disclosure}</p><div className="footer-bottom"><span>© {new Date().getFullYear()} TradeXLabs</span><a href="mailto:ai@tradexlabs.io">ai@tradexlabs.io</a><a href="https://www.instagram.com/tradexlabs/" target="_blank" rel="noreferrer">Instagram</a><a href="https://www.tradexlabs.io/privacy" target="_blank" rel="noreferrer">Privacy</a><a href="https://www.tradexlabs.io/terms" target="_blank" rel="noreferrer">Terms</a><a href="#founder-questions">Offer FAQs</a><a href="#risk-disclosure">Risk disclosure</a></div></footer></>}
