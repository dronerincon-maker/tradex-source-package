import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const out = fileURLToPath(new URL('../public/operator-sequence/', import.meta.url))
mkdirSync(out, { recursive: true })
const prices = Array.from({length: 66}, (_, i) => 280 - i * 1.35 + Math.sin(i * .54) * 25 + Math.sin(i * 1.74) * 12)
for (let f = 1; f <= 96; f++) {
  const p = (f - 1) / 95
  const reveal = Math.floor(12 + p * 53)
  const phase = Math.min(3, Math.floor(p * 4))
  const labels = ['STRATEGY / VALIDATION', 'RISK / DEFINED', 'EXECUTION / DISCIPLINED', 'REVIEW / REPEATABLE']
  const candles = prices.slice(0, reveal).map((v, i) => {
    const prev = i ? prices[i - 1] : v + 8
    const c = v < prev ? '#a9c4ff' : '#596477'
    return `<path d="M${66+i*9} ${Math.min(v,prev)-8}v${Math.abs(v-prev)+17}" stroke="${c}"/><rect x="${63+i*9}" y="${Math.min(v,prev)}" width="6" height="${Math.max(3,Math.abs(v-prev))}" fill="${c}"/>`
  }).join('')
  const grid = Array.from({length:6}, (_,i) => `<path d="M48 ${100+i*52}H690" stroke="#a9c4ff" stroke-opacity=".08"/><text x="710" y="${104+i*52}" fill="#77869a" font-size="10">${(1.1-i*.002).toFixed(3)}</text>`).join('')
  const curve = prices.slice(0,reveal).map((v,i)=>`${i?'L':'M'}${64+i*9} ${v+55}`).join(' ')
  const tilt = -7 + p * 9
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="780" viewBox="0 0 1200 780">
  <defs><linearGradient id="panel" x2=".8" y2="1"><stop stop-color="#192332"/><stop offset="1" stop-color="#080d15"/></linearGradient><radialGradient id="halo"><stop stop-color="#739cde" stop-opacity=".2"/><stop offset="1" stop-color="#739cde" stop-opacity="0"/></radialGradient><filter id="shadow" x="-50%" y="-50%" width="200%" height="220%"><feGaussianBlur stdDeviation="22"/></filter></defs>
  <ellipse cx="570" cy="400" rx="550" ry="360" fill="url(#halo)"/>
  <g transform="translate(122 170) rotate(${tilt} 400 230) skewX(-7)">
    <rect x="0" y="70" width="800" height="450" rx="18" fill="#000" opacity=".7" filter="url(#shadow)"/>
    <rect x="-12" y="32" width="800" height="460" rx="14" fill="#080d15" stroke="#26354c"/>
    <rect x="-6" y="16" width="800" height="460" rx="14" fill="#0c131e" stroke="#354762"/>
    <rect width="800" height="460" rx="14" fill="url(#panel)" stroke="#6686b0" stroke-opacity=".55"/>
    <g font-family="monospace"><circle cx="30" cy="30" r="4" fill="#a9c4ff"/><text x="46" y="34" font-size="12" fill="#dce7f9">TradeX<tspan fill="#a9c4ff">Labs</tspan> / OPERATOR TERMINAL</text><text x="617" y="34" fill="#8193ac" font-size="10">SIMULATION MODE</text><path d="M0 56H800" stroke="#a9c4ff" stroke-opacity=".14"/>
    <text x="48" y="85" fill="#dce7f9" font-size="12">EUR / USD</text><text x="166" y="85" fill="#8295b0" font-size="10">HISTORICAL REPLAY · 15M</text>
    ${grid}${candles}
    <path d="${curve}" fill="none" stroke="#a9c4ff" stroke-width="1.5" opacity=".25"/>
    ${phase>=1?'<rect x="48" y="314" width="642" height="40" fill="#d9a441" opacity=".06"/><path d="M48 314H690" stroke="#d9a441" stroke-dasharray="5 5" opacity=".7"/><text x="55" y="341" font-size="10" fill="#d9a441">PREDEFINED INVALIDATION</text>':''}
    <path d="M0 388H800" stroke="#a9c4ff" stroke-opacity=".14"/>
    <text x="30" y="416" fill="#8193ac" font-size="10">${labels[phase]}</text><text x="30" y="440" fill="#e1eafa" font-size="13">${['Test the rules before the trade.', 'Define the downside before entry.', 'Follow the playbook under pressure.', 'Journal the decision. Refine the process.'][phase]}</text>
    <text x="645" y="427" fill="#a9c4ff" font-size="22">0${phase+1}<tspan fill="#586b86" font-size="12"> / 04</tspan></text></g>
  </g>
  <g transform="translate(${710-p*25} ${120+p*30})" font-family="monospace"><rect width="260" height="125" rx="10" fill="#101925" stroke="#516986"/><circle cx="21" cy="25" r="3" fill="#a9c4ff"/><text x="34" y="29" font-size="10" fill="#a9c4ff">${['BACKTEST ENGINE','RISK FRAMEWORK','EXECUTION CHECK','SESSION JOURNAL'][phase]}</text><text x="20" y="65" font-size="20" fill="#f2f4f8">${['Rules before returns.','Protect the account.','Process over impulse.','Every trade, reviewed.'][phase]}</text><text x="20" y="98" font-size="10" fill="#93a2b6">${['REPLAY → VALIDATE → REFINE','SIZE → LIMIT → INVALIDATE','SETUP → CHECKLIST → EXECUTE','CAPTURE → AUDIT → ADAPT'][phase]}</text></g>
  </svg>`
  writeFileSync(`${out}frame_${String(f).padStart(3,'0')}.svg`, svg)
}
console.log('Generated 96 local operator-sequence frames.')
