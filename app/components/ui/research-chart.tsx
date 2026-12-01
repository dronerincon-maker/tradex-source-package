'use client';
import {useEffect, useId, useMemo, useRef, useState} from 'react';
import {scaleLinear} from 'd3-scale';
import {area, line} from 'd3-shape';
import {ChevronLeft, ChevronRight} from 'lucide-react';
import {Button} from './button';

export interface ResearchPoint {value: number; label: string; low?: number; high?: number}
export const dollars = (n: number) => new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', maximumFractionDigits:2}).format(n);
const axisNumber = (n: number) => Math.abs(n) >= 1000 ? `${(n / 1000).toLocaleString('en-US', {maximumFractionDigits:1})}k` : n.toLocaleString('en-US', {maximumFractionDigits:0});

export function ResearchChart({points, title, band = false}: {points: ResearchPoint[]; title: string; band?: boolean}) {
  const container = useRef<HTMLDivElement>(null), id = useId();
  const [width, setWidth] = useState(460), [cursor, setCursor] = useState(points.length - 1);
  useEffect(() => {
    if (!container.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(180, Math.round(entry.contentRect.width))));
    observer.observe(container.current); return () => observer.disconnect();
  }, []);
  const chart = useMemo(() => {
    const min = Math.min(0, ...points.map(p => p.low ?? p.value));
    const max = Math.max(0, ...points.map(p => p.high ?? p.value));
    const x = scaleLinear().domain([0, Math.max(1, points.length - 1)]).range([52, width - 12]);
    const y = scaleLinear().domain(min === max ? [min - 1, max + 1] : [min, max]).nice(4).range([182, 12]);
    const curve = line<ResearchPoint>().x((_, i) => x(i)).y(p => y(p.value));
    const fill = area<ResearchPoint>().x((_, i) => x(i)).y0(p => y(band ? p.low! : 0)).y1(p => y(band ? p.high! : p.value));
    return {x, y, curve:curve(points) || '', fill:fill(points) || '', ticks:y.ticks(4)};
  }, [points, width, band]);
  const index = Math.min(cursor, points.length - 1), current = points[index];
  return <div ref={container} className="research-chart">
    <div className="research-chart-heading"><strong>{title}</strong><span>USD · {band ? 'Resampled trades' : 'Every closed trade'}</span></div>
    <svg width={width} height="211" role="img" aria-labelledby={id} onPointerMove={event => {
      if (event.pointerType !== 'mouse') return;
      const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
      setCursor(Math.max(0, Math.min(points.length - 1, Math.round(chart.x.invert(x)))));
    }}>
      <title id={id}>{`${title}. ${band ? 'Pointwise 5th to 95th percentile envelope and median. Resampling experiment, not a forecast.' : 'Full trade resolution with a zero-P&L origin.'} Use the trade slider for exact values.`}</title>
      {chart.ticks.map(tick => <g key={tick}><line className="research-grid" x1="52" x2={width - 12} y1={chart.y(tick)} y2={chart.y(tick)}/><text x="44" y={chart.y(tick) + 4} textAnchor="end">{axisNumber(tick)}</text></g>)}
      <path d={chart.fill} className={band ? 'research-band' : 'research-fill'}/>
      <line className="research-zero" x1="52" x2={width - 12} y1={chart.y(0)} y2={chart.y(0)}/>
      <path d={chart.curve} className="research-curve"/>
      <line className="research-crosshair" x1={chart.x(index)} x2={chart.x(index)} y1="12" y2="182"/>
      <circle cx={chart.x(index)} cy={chart.y(current.value)} r="3.5" className="research-dot"/>
      <text x="52" y="205">0</text><text x={width - 12} y="205" textAnchor="end">{points.length - 1} trades</text>
    </svg>
    <div className="research-inspection"><span>{current.label}</span><strong>{dollars(current.value)}</strong>{band && <small>P5 {dollars(current.low!)} · P95 {dollars(current.high!)}</small>}</div>
    <div className="research-scrubber"><Button aria-label="Previous trade" disabled={index === 0} onClick={() => setCursor(index - 1)}><ChevronLeft size={15}/></Button><input type="range" aria-label="Inspect trade" aria-valuetext={`${current.label}, ${dollars(current.value)}`} min="0" max={points.length - 1} value={index} onChange={e => setCursor(Number(e.target.value))}/><Button aria-label="Next trade" disabled={index === points.length - 1} onClick={() => setCursor(index + 1)}><ChevronRight size={15}/></Button></div>
  </div>;
}
