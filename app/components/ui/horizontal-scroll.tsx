'use client';

import {useEffect, useRef, useState, type ReactNode} from 'react';
import Image from 'next/image';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {ArrowDown, ArrowRight} from 'lucide-react';
import {Button} from '@/components/ui/button';

export interface HorizontalPanel {
  id: string;
  label: string;
  kicker: string;
  title: string;
  description: string;
  body?: ReactNode;
  image?: {src: string; alt: string; caption: string; fit?: 'contain' | 'cover'};
  visual?: ReactNode;
  tone?: 'steel' | 'mist' | 'ink';
}

interface HorizontalScrollProps {
  id: string;
  label: string;
  panels: HorizontalPanel[];
  nextId: string;
}

/** Measured, vertical-driven chapters. Inspired by the supplied Matt Perry panel demo.
 * Shares the page's Lenis clock; owns only this track, its observers and its trigger.
 */
export function HorizontalScroll({id, label, panels, nextId}: HorizontalScrollProps) {
  const root = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const jump = useRef<(index: number, immediate?: boolean) => void>(() => {});
  const [active, setActive] = useState(0);
  const signature = panels.map(panel => panel.id).join('|');

  useEffect(() => {
    const section = root.current, stage = viewport.current, rail = track.current;
    if (!section || !stage || !rail) return;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    const cards = Array.from(rail.children) as HTMLElement[];
    jump.current = index => cards[index]?.scrollIntoView({block: 'center', behavior: 'instant'});

    media.add('(min-width: 1000px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)', () => {
      if (cards.length < 2) return;
      section.dataset.horizontal = 'true';
      let travel = 0, frame = 0, disposed = false;
      const measure = () => {
        travel = Math.max(0, rail.scrollWidth - stage.clientWidth);
        section.style.height = `${stage.clientHeight + travel}px`;
      };
      measure();
      const titles = cards.map(card => card.querySelector<HTMLElement>('.horizontal-title'));
      const images = cards.map(card => card.querySelector<HTMLElement>('.horizontal-image'));
      let previousIndex = -1;
      const render = (value: number) => {
        const position = value * (cards.length - 1);
        const index = Math.round(position);
        if (index !== previousIndex) {previousIndex = index; setActive(index);}
        if (progress.current) progress.current.style.transform = `scaleX(${value})`;
        cards.forEach((_, i) => {
          const distance = Math.max(-1, Math.min(1, position - i));
          if (titles[i]) gsap.set(titles[i], {xPercent: distance * 3});
          if (images[i]) {
            const preserveImage = images[i]?.dataset.fit === 'contain';
            gsap.set(images[i], {xPercent: preserveImage ? 0 : distance * 6, scale: preserveImage ? 1 : 1.13});
          }
        });
      };
      const animation = gsap.to(rail, {
        x: () => -travel, ease: 'none',
        onUpdate() {render(this.progress());},
        scrollTrigger: {
          id: `horizontal-${id}`, trigger: section,
          start: 'top top', end: 'bottom bottom', scrub: .35,
          invalidateOnRefresh: true, onRefreshInit: measure,
        },
      });
      jump.current = (index, immediate = false) => {
        const trigger = animation.scrollTrigger;
        if (!trigger) return;
        const target = trigger.start + Math.min(cards.length - 1, Math.max(0, index)) * stage.clientWidth;
        // The page handler prevents this event after routing through its single Lenis instance.
        const event = new CustomEvent('tradex:scroll-to', {cancelable: true, detail: {top: target, immediate}});
        if (window.dispatchEvent(event)) window.scrollTo({top: target, behavior: 'instant'});
        if (immediate) {
          ScrollTrigger.update();
          trigger.getTween()?.progress(1);
          animation.progress(index / (cards.length - 1));
        }
        // Browsers can horizontally scroll a clipped container while focusing descendants.
        stage.scrollLeft = 0;
      };
      const resize = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          if (!disposed) {measure(); ScrollTrigger.refresh();}
        });
      };
      const observer = new ResizeObserver(resize);
      observer.observe(stage);
      observer.observe(rail);
      window.addEventListener('resize', resize);
      void document.fonts.ready.then(() => {if (!disposed) resize();});
      render(animation.progress());
      return () => {
        disposed = true;
        cancelAnimationFrame(frame);
        observer.disconnect();
        window.removeEventListener('resize', resize);
        animation.scrollTrigger?.kill();
        animation.kill();
        gsap.set([rail, ...titles.filter(Boolean), ...images.filter(Boolean)], {clearProps: 'transform'});
        section.style.removeProperty('height');
        delete section.dataset.horizontal;
        if (progress.current) progress.current.style.removeProperty('transform');
        jump.current = index => cards[index]?.scrollIntoView({block: 'center', behavior: 'instant'});
      };
    });
    return () => {media.revert(); jump.current = () => {};};
  }, [id, signature]);

  if (!panels.length) return null;
  return <section ref={root} id={id} className="horizontal-story" aria-label={label}>
    <div ref={viewport} className="horizontal-viewport">
      <header className="horizontal-chrome">
        <p className="eyebrow">{label}</p>
        <a href={`#${nextId}`} className="horizontal-skip">Continue <ArrowDown size={14}/></a>
      </header>
      <div ref={track} className="horizontal-track">
        {panels.map((panel, index) => <article key={panel.id} className="horizontal-panel" data-tone={panel.tone || 'steel'} aria-labelledby={`${panel.id}-title`} onFocusCapture={event => {
          // Only keyboard focus should bring an offscreen horizontal panel into
          // view. Pointer focus must not move a button before its click lands.
          const target = event.target as HTMLElement;
          if (root.current?.dataset.horizontal === 'true' && target.matches(':focus-visible') && !target.closest('dialog')) jump.current(index, true);
        }}>
          <div className="horizontal-copy">
            <p className="eyebrow horizontal-kicker"><span>{String(index + 1).padStart(2, '0')}</span> {panel.kicker}</p>
            <h2 id={`${panel.id}-title`} className="horizontal-title">{panel.title}</h2>
            <p className="horizontal-description">{panel.description}</p>
            {panel.body && <div className="horizontal-detail">{panel.body}</div>}
          </div>
          <div className="horizontal-visual">
            {panel.image && <figure>
              <div className="horizontal-image-frame"><Image className="horizontal-image" data-fit={panel.image.fit || 'cover'} src={panel.image.src} alt={panel.image.alt} fill sizes="(min-width: 1000px) 48vw, 100vw"/></div>
              <figcaption>{panel.image.caption}</figcaption>
            </figure>}
            {panel.visual}
          </div>
        </article>)}
      </div>
      <footer className="horizontal-controls">
        <span className="horizontal-instruction">SCROLL TO EXPLORE <ArrowRight size={14}/></span>
        <nav aria-label={`${label} chapters`}>
          {panels.map((panel, index) => <Button key={panel.id} className="horizontal-chapter" aria-current={active === index ? 'step' : undefined} onClick={() => jump.current(index)}><span>{String(index + 1).padStart(2, '0')}</span>{panel.label}</Button>)}
        </nav>
        <div className="horizontal-progress" aria-hidden="true"><div ref={progress}/></div>
      </footer>
    </div>
  </section>;
}
