"use client"

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

export type FrameSequenceStep = {
  from: number; to: number; color: string; num: string; total: string
  icon?: ReactNode; title: string; description: string; label: string
}
export type FrameSequenceHeroProps = {
  frameCount: number; framePath: (i: number) => string; eagerCount?: number
  scrollHeight?: string; brand?: ReactNode; navLinks?: { label: string; href: string }[]
  ctaLabel?: string; ctaHref?: string; title: ReactNode; subtitle?: string
  steps: FrameSequenceStep[]; className?: string; imageAlt?: string
}

/** A section-relative, cancellable adaptation of the supplied frame-sequence hero. */
export function FrameSequenceHero({ frameCount, framePath, eagerCount = 8,
  scrollHeight = "480svh", brand, navLinks = [], ctaLabel, ctaHref = "#",
  title, subtitle, steps, className = "", imageAlt = "" }: FrameSequenceHeroProps) {
  const root = useRef<HTMLElement>(null)
  const image = useRef<HTMLImageElement>(null)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState("Loading scene")

  useEffect(() => {
    const count = Math.max(1, Math.floor(frameCount))
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let cancelled = false, raf = 0, displayed = 0, target = 0, next = 0, settled = 0, successful = 0
    const cache: (HTMLImageElement | undefined)[] = new Array(count)
    const paint = () => {
      if (cancelled) return
      displayed += (target - displayed) * .22
      if (Math.abs(target - displayed) < .05) displayed = target
      let index = Math.round(displayed)
      // Keep the last available frame visible when a frame fails or is still loading.
      while (index > 0 && !cache[index]) index--
      if (cache[index] && image.current && image.current.src !== cache[index]!.src) image.current.src = cache[index]!.src
      raf = displayed !== target ? requestAnimationFrame(paint) : 0
    }
    const update = () => {
      if (!root.current) return
      const rect = root.current.getBoundingClientRect()
      const p = motion.matches ? 0 : Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - window.innerHeight)))
      target = p * (count - 1)
      setProgress(p)
      if (!raf) raf = requestAnimationFrame(paint)
    }
    const loadNext = () => {
      if (cancelled || next >= (motion.matches ? 1 : count)) return
      const index = next++
      const img = new Image()
      img.decoding = "async"
      const settle = (ok: boolean) => {
        if (cancelled) return
        if (ok) { cache[index] = img; successful++ }
        settled++
        setStatus(successful ? "Illustrative system replay · demo data" : settled === (motion.matches ? 1 : count) ? "Scene unavailable · explore the system below" : "Loading scene")
        if (!raf) raf = requestAnimationFrame(paint)
        loadNext()
      }
      img.onload = () => settle(true)
      img.onerror = () => settle(false)
      img.src = framePath(index + 1)
    }
    for (let i = 0; i < Math.min(count, Math.max(1, eagerCount)); i++) loadNext()
    const onMotion = () => { update(); loadNext() }
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    motion.addEventListener("change", onMotion)
    update()
    return () => {
      cancelled = true; cancelAnimationFrame(raf)
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
      motion.removeEventListener("change", onMotion)
    }
  }, [frameCount, framePath, eagerCount])

  const active = Math.max(0, steps.findIndex(s => progress >= s.from && progress < s.to))
  return (
    <section ref={root} className={`fsh-root ${className}`} style={{ "--scroll-height": scrollHeight } as CSSProperties}>
      <div className="fsh-stage">
        <nav className="fsh-nav" aria-label="TradeXLabs navigation">
          <a className="fsh-brand" href="/">{brand}</a>
          <div className="fsh-nav-links">{navLinks.map(link => <a key={link.label} href={link.href}>{link.label}</a>)}</div>
          {ctaLabel && <a className="fsh-cta" href={ctaHref}>{ctaLabel}<span aria-hidden> ↗</span></a>}
        </nav>
        <div className="fsh-copy">
          <p className="fsh-eyebrow"><span /> THE FUNDED TRADER’S OPERATING SYSTEM</p>
          <h1>{title}</h1>
          <p className="fsh-sub">{subtitle}</p>
        </div>
        <div className="fsh-scene">
          {/* Local, generated SVG frames need no remote image service. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={image} src={framePath(1)} alt={imageAlt} draggable={false} />
        </div>
        <div className="fsh-cards" aria-label="The operator workflow">
          {steps.map((s, i) => <article key={s.num} className={`fsh-card ${active === i ? "fsh-card-active" : ""}`} style={{ "--step-color": s.color } as CSSProperties}>
            <div className="fsh-card-head"><span>{s.num} / {s.total} — {s.label}</span><span aria-hidden>{s.icon ?? "↗"}</span></div>
            <h2>{s.title}</h2><p>{s.description}</p>
            <div className="fsh-ticks" aria-hidden>{steps.map((step, j) => <span key={step.num}><i style={{ transform: `scaleX(${j < active ? 1 : j === active ? Math.min(1, (progress - s.from) / (s.to - s.from)) : 0})` }} /></span>)}</div>
          </article>)}
        </div>
        <div className="fsh-bottom"><span>{status}</span><a href="#system">Explore the workflow ↓</a><span>{String(Math.round(progress * 100)).padStart(3, "0")} / 100</span></div>
        <div className="fsh-progress" aria-hidden><span style={{ transform: `scaleX(${progress})` }} /></div>
      </div>
    </section>
  )
}
