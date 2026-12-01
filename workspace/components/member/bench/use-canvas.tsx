'use client'

import { useEffect, useRef } from 'react'
import { useWorkspaceTheme } from '../workspace-theme'

export type Ctx2D = CanvasRenderingContext2D
export type Layout = { x0: number; x1: number; y0: number; y1: number; x: (i: number) => number; y: (v: number) => number }

/** Resolved per workspace; canvas pixels must redraw when the theme changes. */
const lightPalette = {
  grid: 'rgba(65,85,115,.10)', line: 'rgba(65,85,115,.20)', lineStrong: 'rgba(65,85,115,.30)',
  muted: '#637085', slate: '#526176', signal: '#18212f', plate: '#ffffff',
  accent: '#3159b8', accentSoft: 'rgba(49,89,184,.12)', compare: '#637085',
  price: '#526176', priceSoft: 'rgba(132,147,168,.10)',
  ind: ['#5B8CFF', '#8054b9', '#078399'],
  good: '#16834c', goodSoft: 'rgba(74,222,128,.14)', bad: '#bc343b', badSoft: 'rgba(229,72,77,.15)',
}

export type ChartPalette = typeof lightPalette
const darkPalette: ChartPalette = {
  grid: 'rgba(160,178,214,.07)', line: 'rgba(160,178,214,.14)', lineStrong: 'rgba(160,178,214,.26)',
  muted: '#8493A8', slate: '#A0AEC2', signal: '#F2F4F8', plate: '#0B0D12',
  accent: '#A9C4FF', accentSoft: 'rgba(169,196,255,.14)', compare: '#75849A',
  price: '#A0AEC2', priceSoft: 'rgba(132,147,168,.10)',
  ind: ['#5B8CFF', '#B07BFF', '#22D3EE'],
  good: '#4ADE80', goodSoft: 'rgba(74,222,128,.14)', bad: '#E5484D', badSoft: 'rgba(229,72,77,.15)',
}
export function useChartPalette() {
  return useWorkspaceTheme().theme === 'dark' ? darkPalette : lightPalette
}

/**
 * Sizes a canvas for the device pixel ratio, redraws on resize and once fonts are ready,
 * and hands the draw function the resolved font-family so labels match the page's mono face.
 */
export function useCanvas(draw: (ctx: Ctx2D, w: number, h: number, font: string, palette: ChartPalette) => void, deps: unknown[], height: number) {
  const palette = useChartPalette()
  const ref = useRef<HTMLCanvasElement>(null)
  const drawRef = useRef(draw); drawRef.current = draw
  useEffect(() => {
    const c = ref.current; if (!c) return
    let raf = 0, disposed = false
    const render = () => {
      if (disposed) return
      const w = c.clientWidth; if (!w) return
      // CSS height is independent of the DPR-scaled backing buffer.
      const h = height; const dpr = window.devicePixelRatio || 1
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.height = h + 'px'
      const ctx = c.getContext('2d'); if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h)
      drawRef.current(ctx, w, h, getComputedStyle(c).fontFamily || 'monospace', palette)
    }
    render()
    const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(render) }); ro.observe(c)
    if (typeof document !== 'undefined' && document.fonts?.ready) document.fonts.ready.then(render).catch(() => {})
    return () => { disposed = true; ro.disconnect(); cancelAnimationFrame(raf) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, height, palette])
  return ref
}

export type Tip = { x: number; y: number; flip: boolean; title: string; rows: [string, string][] } | null

/** Tooltip + cursor overlays for a chart wrapper. */
export function ChartTip({ tip, cursorX }: { tip: Tip; cursorX?: number | null }) {
  return <>
    {cursorX != null && <div className="tx-cursor" style={{ left: cursorX }} />}
    {tip && <div className="tx-tip" style={{ left: tip.x, top: tip.y, transform: tip.flip ? 'translate(calc(-100% - 14px),0)' : 'translate(14px,0)' }}><b>{tip.title}</b>{tip.rows.map(([k, v]) => <div className="r" key={k}><span>{k}</span><b>{v}</b></div>)}</div>}
  </>
}

export function ticks(lo: number, hi: number, n: number): number[] {
  const span = hi - lo || 1, raw = span / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p, step = (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p, out: number[] = []
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(8))
  return out
}
export function grid(ctx: Ctx2D, L: Layout, yt: number[], fmt: (v: number) => string, font: string, P: ChartPalette) {
  ctx.strokeStyle = P.grid; ctx.lineWidth = 1; ctx.fillStyle = P.muted; ctx.font = `10.5px ${font}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
  for (const t of yt) { const y = L.y(t); ctx.beginPath(); ctx.moveTo(L.x0, y); ctx.lineTo(L.x1, y); ctx.stroke(); ctx.fillText(fmt(t), L.x1 + 8, y) }
}
