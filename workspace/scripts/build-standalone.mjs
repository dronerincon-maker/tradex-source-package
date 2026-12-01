// Bundles the /app operator workspace (journal, playbooks, risk, psychology, Prop Oracle preview,
// Evidence bench, Backtest bench) into ONE self-contained HTML file: inline CSS, inline JS,
// inline data, inline logo. Fonts come from Google Fonts. Run: node scripts/build-standalone.mjs [out.html]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url)); const root = resolve(here, '..')
const esbuildPath = process.env.ESBUILD || '/Users/chase/.npm/_npx/67eb4586ca667318/node_modules/esbuild/lib/main.js'
const esbuild = await import(esbuildPath)
const out = process.argv[2] || resolve(root, 'dist/tradex-workspace.html')
const introPath = process.env.INTRO === 'none' ? null : (process.env.INTRO || resolve(root, 'scripts/standalone/operator-sequence.html'))

/** The operator-sequence scroll hero (96 inline frames) becomes the boot screen: pinned intro, then "Open the operator workspace" swaps to the app. */
function buildIntro(path) {
  const src = readFileSync(path, 'utf8')
  let style = src.slice(src.indexOf('<style>') + 7, src.indexOf('</style>'))
  style = style.replace(/\*\{box-sizing:border-box\}html,body\{[^}]*\}body\{[^}]*\}a\{[^}]*\}h1,h2,p\{margin:0\}button\{font:inherit\}\.tx-sequence\{--font-geist-mono:"Courier New"\}/, '')
  let main = src.slice(src.indexOf('<main class="tx-sequence">'), src.indexOf('</main>') + 7)
  main = main.replace(/<a class="fsh-brand"[^>]*>.*?<\/a>/, '<a class="fsh-brand" href="#system" data-progress="0"><img src="/brand/logo-lockup.png" alt="TradeXLabs"></a>')
  main = main.replace('<a href="#review" data-progress="1">Implementation</a>', '<a href="#review" data-progress="1">The workflow</a><a href="#enter" data-enter>The workspace</a>')
  main = main.replace(/<a class="fsh-cta" href="#review" data-progress="1">.*?<\/a>/, '<a class="fsh-cta" href="#enter" data-enter>Open the workspace<span aria-hidden="true"> ↗</span></a>')
  main = main.replace('<a href="#review" data-progress="0.26">Explore the workflow ↓</a>', '<a href="#review" data-progress="0.26">Explore the workflow ↓</a><a class="fsh-enter-link" href="#enter" data-enter hidden>Enter the workspace →</a>')
  main = main.replace('</main>', `<section id="enter" class="fsh-gate" aria-label="Enter the workspace"><p class="tx-eyebrow">BOOT COMPLETE · 04 / 04</p><h2>Your workspace is ready.</h2><p>Journal, playbooks, risk simulator, Prop Glitch preview, and the Strategy lab with the platform exports. Sample workspace, nothing connected.</p><button type="button" class="fsh-enter-btn" data-enter>Open the operator workspace <span aria-hidden="true">→</span></button></section></main>`)
  let script = src.slice(src.indexOf('<script>') + 8, src.lastIndexOf('</script>'))
  script = script.replace("const active=Math.min(3,Math.floor(p*4));", "const active=Math.min(3,Math.floor(p*4));document.querySelector('.fsh-enter-link').hidden=active<3;")
  script = script.replace("addEventListener('scroll',update,{passive:true});addEventListener('resize',update);staticMode.addEventListener('change',update);",
    "const ac=new AbortController();addEventListener('scroll',update,{passive:true,signal:ac.signal});addEventListener('resize',update,{signal:ac.signal});staticMode.addEventListener('change',update,{signal:ac.signal});")
  script += `
function enterWorkspace(){ac.abort();cancelAnimationFrame(raf);document.documentElement.dataset.stage='app';try{if(!localStorage.getItem('txl-workspace-theme'))localStorage.setItem('txl-workspace-theme','dark')}catch(e){}document.getElementById('intro').hidden=true;scrollTo({top:0,behavior:'instant'});window.__TX_MOUNT__&&window.__TX_MOUNT__();history.replaceState(null,'','#workspace')}
document.querySelectorAll('[data-enter]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();enterWorkspace()}));
if(location.hash==='#workspace')enterWorkspace();`
  const extra = `
/* intro sits on the workspace type + tokens */
#intro{--font-heading:"Poppins",ui-sans-serif,system-ui,sans-serif;--font-body:"Montserrat",ui-sans-serif,system-ui,sans-serif;--font-mono:"Geist Mono",ui-monospace,monospace;--font-geist-mono:"Geist Mono";font-family:var(--font-body)}.tx-sequence{--font-geist-mono:"Geist Mono"}.fsh-copy h1,.fsh-card h2,.fsh-gate h2{font-family:var(--font-heading);font-weight:600;letter-spacing:-.03em}
.fsh-brand img{height:22px;width:auto;display:block}.fsh-nav-links a{font-family:var(--font-mono);font-size:10.5px;letter-spacing:.14em;text-transform:uppercase}
.fsh-cta{border-radius:999px;background:#F2F4F8;color:#050608;border-color:#F2F4F8;font-weight:500}.fsh-cta:hover{background:#D2DFFF}
.fsh-card{border-radius:3px}.fsh-eyebrow{letter-spacing:.2em}
.fsh-enter-link{margin-left:auto}
.fsh-gate{padding:96px 8% 120px;display:grid;gap:18px;max-width:760px;position:relative}.fsh-gate::before{content:"";position:absolute;left:0;right:0;top:0;height:1px;background:linear-gradient(90deg,transparent 0%,#22D3EE 18%,#2E6BFF 40%,#9A46F2 62%,#E93DF0 82%,transparent 100%);opacity:.7}
.fsh-gate .tx-eyebrow{font-family:var(--font-mono);font-size:10.5px;letter-spacing:.2em;color:#5C687A}.fsh-gate h2{font-size:clamp(30px,3.4vw,52px);line-height:1.08;color:#F2F4F8}.fsh-gate p{font-size:14px;line-height:1.7;color:#8493A8;max-width:56ch}
.fsh-enter-btn{justify-self:start;margin-top:10px;display:inline-flex;align-items:center;gap:12px;padding:14px 22px;border-radius:999px;background:#F2F4F8;color:#050608;font:500 14px var(--font-body);cursor:pointer;border:1px solid #F2F4F8}.fsh-enter-btn:hover{background:#D2DFFF}
html[data-stage=app] #intro{display:none}
@media(max-width:600px){.fsh-gate{padding:64px 6% 80px}}`
  return { style: style + extra, main: `<div id="intro">${main}</div>`, script }
}
const intro = introPath ? buildIntro(introPath) : null

const result = await esbuild.build({
  entryPoints: [resolve(root, 'scripts/standalone/entry.tsx')], bundle: true, write: false, minify: true, format: 'iife', target: ['es2020'],
  jsx: 'automatic', alias: { '@': root },
  plugins: [{ name: 'clerk-stub', setup(build) { build.onResolve({ filter: /clerk-user-button$/ }, () => ({ path: resolve(root, 'scripts/standalone/clerk-user-button.stub.tsx') })) } }], define: { 'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID': '"agent_8901m20na1ykedva5sgy7jsvekvn"', 'process.env.NEXT_PUBLIC_ELEVENLABS_BRANCH_ID': '"agtbrch_2401m20na1ymet190qf8ytp3zege"', 'process.env.ELEVENLABS_API_KEY': '""' }, logLevel: 'warning', legalComments: 'none',
  outdir: 'out', loader: { '.css': 'css' },
})
let js = '', css = ''
for (const f of result.outputFiles) { if (f.path.endsWith('.js')) js += f.text; else if (f.path.endsWith('.css')) css += f.text }
const logo = 'data:image/png;base64,' + readFileSync(resolve(root, 'public/brand/logo-lockup.png')).toString('base64')
js = js.split('/brand/logo-lockup.png').join(logo)
// The candlestick DNA ribbon is a sandboxed iframe in /public/artwork; inline it as a data URL. The app appends
// "?theme=dark|light" to the src, which in a data URL is trailing text: the artwork ends with an open comment so
// the suffix is swallowed, and its theme reader also accepts the suffix at the end of location.href.
let ribbon = readFileSync(resolve(root, 'public/artwork/candlestick-dna.html'), 'utf8')
ribbon = ribbon.replace("new URLSearchParams(location.search).get('theme') === 'dark' ? 'dark' : 'light'", "(new URLSearchParams(location.search).get('theme') === 'dark' || /theme=dark\\s*$/.test(location.href)) ? 'dark' : 'light'")
ribbon = ribbon.replace(/<\/html>\s*$/, '</html><!--')
js = js.split('/artwork/candlestick-dna.html?theme=').join('data:text/html;charset=utf-8,' + encodeURIComponent(ribbon) + '?theme=')
if (intro) intro.main = intro.main.split('/brand/logo-lockup.png').join(logo)
const data = { '/data/evidence-runs.json': JSON.parse(readFileSync(resolve(root, 'public/data/evidence-runs.json'), 'utf8')), '/data/orcl-2005-2014.json': JSON.parse(readFileSync(resolve(root, 'public/data/orcl-2005-2014.json'), 'utf8')), '/data/learn.json': JSON.parse(readFileSync(resolve(root, 'public/data/learn.json'), 'utf8')) }
const safe = s => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')
const html = `<title>TradeX Operator Workspace</title>
<meta name="description" content="TradeXLabs operator workspace: journal, playbooks, risk simulator, psychology check-in, Prop Oracle preview, Evidence bench (NinjaTrader and TradeStation exports) and Backtest bench (backtrader engine model).">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@500;600&family=Montserrat:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap">
<style>
:root{color-scheme:dark;--font-poppins:"Poppins";--font-montserrat:"Montserrat";--font-geist-mono:"Geist Mono";--font-geist-sans:"Montserrat"}
html,body{margin:0;background:#050608;color:#F2F4F8;min-height:100%}
*{box-sizing:border-box}button{font:inherit;color:inherit;background:none;border:0;padding:0}input,select,textarea{font:inherit}h1,h2,h3,h4,p,ul,ol,dl,dd{margin:0}ul,ol{padding:0;list-style:none}table{border-collapse:collapse}svg{display:block}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
${css}
${intro ? intro.style : ''}
</style>
${intro ? intro.main : ''}
<div id="root" class="tx-shell"${intro ? ' hidden' : ''}><div class="tx-app tx-loading" role="status"><span class="tx-logo">X</span> Opening your workspace…</div></div>
<script>window.__TX_DATA__=${safe(JSON.stringify(data))}</script>
<script>${safe(js)}</script>
${intro ? `<script>${safe(intro.script)}</script>` : ''}
`
mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, html)
console.log(`wrote ${out} ${(Buffer.byteLength(html) / 1048576).toFixed(2)} MB (js ${(js.length / 1024).toFixed(0)} KB, css ${(css.length / 1024).toFixed(0)} KB)`)
