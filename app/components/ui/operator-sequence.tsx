'use client';

import {useEffect, useRef, type CSSProperties, type MouseEvent} from 'react';

const steps = [
  {name: 'Validate', symbol: '⌁', color: '#a9c4ff', title: 'Conviction starts with evidence.', text: 'Inspect the supplied ORB and PIVOTS backtests. Compare costs and drawdowns before choosing your rules. Hypothetical results are not live performance.'},
  {name: 'Protect', symbol: '◇', color: '#d9a441', title: 'Know your limits. Before entry.', text: 'Define position size, daily loss limits, and session windows against your firm’s published rules. Review the configuration. Your account and risk remain yours.'},
  {name: 'Execute', symbol: '↗', color: '#a9c4ff', title: 'A playbook for the pressure.', text: 'Four algorithms across ORB and PIVOTS, preloaded on a managed Windows server. We handle updates, restarts, and maintenance. You monitor execution and risk.'},
  {name: 'Refine', symbol: '↺', color: '#c8d5e8', title: 'Review the process. Then repeat.', text: 'Review the decision behind each trade. Separate execution mistakes from strategy outcomes. Prop Oracle is in build for information only, with no order path.'},
];

/** Native adaptation of the supplied HTML. The original scene, four cards,
 * frame order, 480svh travel and .22 frame easing are preserved. */
export function OperatorSequence() {
  const root = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const navigate = useRef<(progress: number) => void>(() => {});

  useEffect(() => {
    const section = root.current, scene = image.current;
    if (!section || !scene) return;
    const cards = Array.from(section.querySelectorAll<HTMLElement>('.fsh-card'));
    const ticks = cards.map(card => Array.from(card.querySelectorAll<HTMLElement>('.fsh-ticks i')));
    const staticMode = matchMedia('(prefers-reduced-motion: reduce), (max-height:699px)');
    const controller = new AbortController();
    let frames: string[] = [], target = 0, displayed = 0, raf = 0, last = -1, disposed = false, loading = false;
    const paint = () => {
      if (disposed) return;
      displayed += (target - displayed) * .22;
      if (Math.abs(target - displayed) < .05) displayed = target;
      const index = Math.round(displayed);
      if (index !== last && frames[index]) {scene.src = frames[index]; last = index;}
      raf = displayed !== target ? requestAnimationFrame(paint) : 0;
    };
    const update = () => {
      const rect = section.getBoundingClientRect();
      const p = staticMode.matches ? 0 : Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - innerHeight)));
      const active = Math.min(3, Math.floor(p * 4));
      target = p * 95;
      if (!raf && frames.length) raf = requestAnimationFrame(paint);
      if (count.current) count.current.textContent = `${String(Math.round(p * 100)).padStart(3, '0')} / 100`;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      cards.forEach((card, i) => {
        card.classList.toggle('fsh-card-active', i === active);
        card.setAttribute('aria-hidden', String(!staticMode.matches && i !== active));
        ticks[i].forEach((tick, j) => {tick.style.transform = `scaleX(${j < active ? 1 : j === active ? Math.min(1, p * 4 - active) : 0})`;});
      });
      if (staticMode.matches) {cancelAnimationFrame(raf); raf = 0; displayed = 0; last = -1; scene.src = '/assets/operator-sequence/frame-000.svg';}
    };
    const loadFrames = async () => {
      if (loading || frames.length || staticMode.matches) return;
      loading = true;
      try {
        const response = await fetch('/assets/operator-sequence/frames.json', {signal: controller.signal});
        if (!response.ok) throw new Error('Sequence frames unavailable');
        const data: unknown = await response.json();
        if (!Array.isArray(data) || data.length !== 96 || !data.every(frame => typeof frame === 'string' && frame.startsWith('data:image/svg+xml;base64,'))) throw new Error('Invalid sequence frames');
        if (!disposed) {frames = data; last = -1; update();}
      } catch {
        // Keep the supplied first frame and all narrative cards if media cannot load.
      } finally {loading = false;}
    };
    const observer = new IntersectionObserver(entries => {if (entries.some(entry => entry.isIntersecting)) void loadFrames();}, {rootMargin: '1200px'});
    observer.observe(section);
    const resize = () => {update(); const rect = section.getBoundingClientRect(); if (rect.top < innerHeight + 1200 && rect.bottom > -1200) void loadFrames();};
    navigate.current = p => {
      if (staticMode.matches) {
        const card = cards[Math.min(3, Math.floor(p * 4))];
        (p === 0 ? section : card)?.scrollIntoView({block: 'start', behavior: 'instant'});
        return;
      }
      const top = section.getBoundingClientRect().top + scrollY + Math.max(0, section.offsetHeight - innerHeight) * p;
      const event = new CustomEvent('tradex:scroll-to', {cancelable: true, detail: {top, immediate: true}});
      if (window.dispatchEvent(event)) window.scrollTo({top, behavior: 'instant'});
      update();
    };
    window.addEventListener('scroll', update, {passive: true});
    window.addEventListener('resize', resize);
    staticMode.addEventListener('change', resize);
    resize();
    return () => {
      disposed = true; controller.abort(); observer.disconnect(); cancelAnimationFrame(raf);
      window.removeEventListener('scroll', update); window.removeEventListener('resize', resize);
      staticMode.removeEventListener('change', resize); navigate.current = () => {};
    };
  }, []);

  const jump = (event: MouseEvent<HTMLAnchorElement>, progress: number) => {event.preventDefault(); event.stopPropagation(); navigate.current(progress);};
  return <div className="tx-sequence">
    <div id="operator-system" ref={root} className="fsh-root" style={{'--scroll-height': '480svh'} as CSSProperties}>
      <div className="fsh-stage">
        <nav className="fsh-nav" aria-label="Operator sequence navigation">
          <a className="fsh-brand" href="#operator-system" onClick={event => jump(event, 0)}>Trade<span className="fsh-brand-x">X</span>Labs<span className="fsh-brand-mark">®</span></a>
          <div className="fsh-nav-links"><a href="#operator-system" onClick={event => jump(event, 0)}>The system</a><a href="#operator-review" onClick={event => jump(event, 1)}>Implementation</a></div>
          <a className="fsh-cta" href="#founder-seat">Apply for automation access<span aria-hidden="true"> ↗</span></a>
        </nav>
        <div className="fsh-copy"><p className="fsh-eyebrow"><span/>01 / FOUNDER PRO · THE OPERATOR’S SYSTEM</p><h2>Ambition needs<br/><span>an operating system.</span></h2><p className="fsh-sub">Built for the decisions that matter when pressure hits.</p></div>
        <div className="fsh-scene"><img ref={image} src="/assets/operator-sequence/frame-000.svg" alt="Illustrative TradeXLabs MNQ terminal and operator workflow. Schematic demo prices, not historical or live performance." width={1200} height={780} loading="lazy" draggable={false}/></div>
        <div id="operator-review" className="fsh-cards" aria-label="The operator workflow">{steps.map((step, i) => <article key={step.name} className={`fsh-card ${i === 0 ? 'fsh-card-active' : ''}`} style={{'--step-color': step.color} as CSSProperties}>
          <div className="fsh-card-head"><span>0{i + 1} / 04 · {step.name}</span><span aria-hidden="true">{step.symbol}</span></div><h3>{step.title}</h3><p>{step.text}</p><div className="fsh-ticks" aria-hidden="true">{steps.map(tick => <span key={tick.name}><i style={{transform: 'scaleX(0)'}}/></span>)}</div>
        </article>)}</div>
        <div className="fsh-bottom"><span>Illustrative system replay · demo data</span><a href="#operator-review" onClick={event => jump(event, .26)}>Explore the workflow ↓</a><span ref={count}>000 / 100</span></div><div className="fsh-progress" aria-hidden="true"><span ref={bar} style={{transform: 'scaleX(0)'}}/></div>
      </div>
    </div>
  </div>;
}
