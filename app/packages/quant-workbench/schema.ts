import { z } from 'zod'

export const StrategySchema = z.object({
  schema_version: z.literal(1).default(1), name: z.string().min(1).max(100).default('Untitled quant'), symbol: z.string().regex(/^[A-Z][A-Z0-9.-]{0,9}$/).default('AAPL'),
  family: z.enum(['sma_cross','rsi_reversion','breakout']).default('sma_cross'), timeframe: z.literal('1d').default('1d'), direction: z.literal('long_only').default('long_only'),
  fast: z.number().int().min(2).max(100).default(10), slow: z.number().int().min(3).max(200).default(30), rsi_period: z.number().int().min(2).max(100).default(14), rsi_entry: z.number().min(1).max(49).default(30), rsi_exit: z.number().min(51).max(99).default(70), lookback:z.number().int().min(2).max(100).default(20),
  capital:z.number().min(1000).max(1000000).default(50000), allocation_pct:z.number().min(1).max(95).default(20), fees_bps:z.number().min(0).max(100).default(5), slippage_bps:z.number().min(0).max(100).default(5),
}).strict().refine(s=>s.fast<s.slow,{message:'Fast window must be below the slow window',path:['fast']})
export type StrategySpec = z.infer<typeof StrategySchema>
export const DEFAULT_SPEC = StrategySchema.parse({name:'Daily trend hypothesis'})
export type Bar = {date:string;open:number;high:number;low:number;close:number;volume:number}
export type Dataset = {kind:'demo'|'upload';name:string;symbol:string;bars:Bar[]}
export type Metrics = {net_return:number;max_drawdown:number;sharpe:number|null;end_value:number;closed_trades:number}
export type Result = {engine:string;version:string;spec:StrategySpec;data:{kind:string;label:string;sha256:string;bars:number;start:string;end:string;verified:boolean};metrics:Metrics;curve:{date:string;equity:number}[];orders:{date:string;side:string;quantity:number;price:number;cost:number}[];caveats:string[];sweep?:{selection:string;split_date:string;train_bars:number;holdout_bars:number;candidates:{parameters:Record<string,number>;train:Metrics}[];holdout:Metrics}}
export type Compilation = {spec:StrategySpec;method:string;assumptions:string[];unsupported:string[]}
export type ResearchBrief = {engine:'rdagent';version:string;state:'prepared';hypothesis:string;research_type:string;spec:StrategySpec;execution:'not_started';bundle_base64?:string;next_steps:string[];caveats:string[]}
export type Job = {id:string;action:string;state:'queued'|'running'|'complete'|'failed'|'cancelled';created_at:string;error?:string;result?:Result|Compilation|ResearchBrief}
export type Status = {available:boolean;error?:string;engines?:Record<string,{version:string|null;capability:string;commercial?:string;research_ready?:boolean}>;compiler?:{template:boolean;anthropic:boolean;model:string}}
const finite=z.number().finite()
const MetricsSchema=z.object({net_return:finite,max_drawdown:finite.min(-1).max(0),sharpe:finite.nullable(),end_value:finite.min(0),closed_trades:z.number().int().min(0)})
const isoDate=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(d=>Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d)
export const ResultSchema=z.object({engine:z.enum(['vectorbt','nautilus']),version:z.string(),spec:StrategySchema,
  data:z.object({kind:z.enum(['demo','upload']),label:z.string(),sha256:z.string().regex(/^[a-f0-9]{64}$/),bars:z.number().int().min(1).max(5000),start:isoDate,end:isoDate,verified:z.boolean()}),
  metrics:MetricsSchema,curve:z.array(z.object({date:isoDate,equity:finite.min(0)})).min(1).max(5000),
  orders:z.array(z.object({date:isoDate,side:z.enum(['Buy','Sell']),quantity:finite.positive(),price:finite.positive(),cost:finite.min(0)})).max(10000),caveats:z.array(z.string()),
  sweep:z.object({selection:z.string(),split_date:isoDate,train_bars:z.number().int().positive(),holdout_bars:z.number().int().positive(),candidates:z.array(z.object({parameters:z.record(z.string(),finite),train:MetricsSchema})).max(9),holdout:MetricsSchema}).optional(),
}).superRefine((r,ctx)=>{
  if(r.curve.length!==r.data.bars||r.curve[0].date!==r.data.start||r.curve.at(-1)!.date!==r.data.end||r.curve.some((p,i)=>i>0&&p.date<=r.curve[i-1].date)||Math.abs(r.curve.at(-1)!.equity-r.metrics.end_value)>.02)ctx.addIssue({code:'custom',message:'Engine receipt has inconsistent or unordered observations.'})
})
export const BundleSchema=z.object({format:z.literal('quantx.strategy'),version:z.literal(1),spec:StrategySchema,prompt:z.string().max(4000).default(''),exported_at:z.string(),source:z.enum(['quantx','tradex']),assumptions:z.array(z.string().max(1000)).max(30).default([]),unsupported:z.array(z.string().max(1000)).max(30).default([])}).strict()
export function parseCSV(text:string):Bar[]{
  if(text.length>1500000)throw new Error('CSV must be smaller than 1.5 MB.')
  const rows=text.trim().replace(/^\uFEFF/,'').split(/\r?\n/)
  const headers=rows.shift()?.toLowerCase().split(',').map(s=>s.trim())??[]
  const required=['date','open','high','low','close','volume']
  if(headers.join(',')!==required.join(','))throw new Error('CSV header must be date,open,high,low,close,volume. Use unquoted ISO dates and numeric prices.')
  if(rows.length<100||rows.length>5000)throw new Error('Upload 100–5,000 daily bars.')
  let previous=''
  return rows.map((row,i)=>{
    const [date,...numbers]=row.split(',').map(v=>v.trim());const n=numbers.map(v=>v===''?NaN:Number(v))
    const dateValue=new Date(date)
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(dateValue.getTime())||dateValue.toISOString().slice(0,10)!==date||date<=previous||date>new Date().toISOString().slice(0,10)||n.length!==5||n.some(v=>!Number.isFinite(v))||n.slice(0,4).some(v=>v<=0)||n[4]<0||n[1]<Math.max(n[0],n[3])||n[2]>Math.min(n[0],n[3]))throw new Error(`Invalid or out-of-order daily bar on row ${i+2}.`)
    previous=date;return {date,open:n[0],high:n[1],low:n[2],close:n[3],volume:n[4]}
  })
}
