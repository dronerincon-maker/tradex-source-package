const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')
const cache = {}
function load(name) {
  if (cache[name]) return cache[name]
  const exports = cache[name] = {}
  const code = ts.transpileModule(readFileSync(__dirname + '/' + name + '.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  vm.runInNewContext(code, { exports, require: path => load(path.replace('./', '')), URL, URLSearchParams })
  return exports
}
const { pointAtOrBefore, performanceModel } = load('performance')
const { tradesFor } = load('evidence')
const { readEvidenceView, writeEvidenceView } = load('evidence-view')
const row = (xt, net, cost = 2) => ({ et: xt - 1, xt, net, cost, side: 1, qty: 1, ep: 100, xp: 102 })

test('cursor uses the latest completed trade, including duplicate timestamps, without future leakage', () => {
  const curve = [{ x: 10, y: 5, dd: 0 }, { x: 20, y: 3, dd: 2 }, { x: 20, y: 8, dd: 0 }]
  assert.equal(pointAtOrBefore(curve, 9).y, 0)
  assert.equal(pointAtOrBefore(curve, 15).y, 5)
  assert.equal(pointAtOrBefore(curve, 20).y, 8)
  assert.equal(pointAtOrBefore(curve, 99).y, 8)
  assert.equal(pointAtOrBefore([], 50).dd, 0)
})
test('cost comparison and drawdown use independent cumulative peaks', () => {
  const net = [row(10, 8), row(20, -7), row(30, 6)]
  const gross = net.map(t => ({ ...t, net: t.net + t.cost, cost: 0 }))
  const m = performanceModel(net, gross)
  assert.equal(m.net.net, 7)
  assert.equal(m.gross.net, 13)
  assert.equal(m.difference, 6)
  assert.equal(m.net.maxdd, 7)
  assert.equal(m.gross.maxdd, 5)
  assert.equal(m.sameTrades, true)
  assert.equal(m.times[0], 9)
  assert.equal(performanceModel(net, gross.slice(1)).sameTrades, false)
})
test('all shipped exports match their independently stored verification figures', () => {
  const data = JSON.parse(readFileSync(__dirname + '/../../public/data/evidence-runs.json', 'utf8'))
  for (const [key, run] of Object.entries(data.runs)) {
    const plat = key.startsWith('nt_') ? 'nt' : 'ts'
    const m = performanceModel(tradesFor(run, plat, 'comm'), tradesFor(run, plat, 'nocomm'))
    for (const [cost, computed] of [['comm', m.net], ['nocomm', m.gross]]) {
      assert.ok(Math.abs(computed.net - run.verify[cost].net) < .011, key + ' ' + cost + ' net')
      assert.ok(Math.abs(computed.maxdd - run.verify[cost].maxdd) < .011, key + ' ' + cost + ' drawdown')
    }
    if (plat === 'nt') { assert.equal(m.sameTrades, true); assert.ok(Math.abs(m.difference - m.net.cost) < .011) }
  }
})
test('URL state normalizes invalid selections and preserves valid deep links', () => {
  const invalid = readEvidenceView(new URLSearchParams('system=orb41&platform=ts&side=bad&cost=bad&detail=bad'))
  assert.equal(invalid.plat, 'nt'); assert.equal(invalid.side, 'all'); assert.equal(invalid.cost, 'comm'); assert.equal(invalid.tab, 'analyzer')
  const selected = readEvidenceView(new URLSearchParams('system=meta&platform=ts&cost=nocomm&side=short&detail=verify&compare=0'))
  const url = writeEvidenceView(new URL('http://localhost/app?keep=1'), selected)
  assert.deepEqual(readEvidenceView(url.searchParams), selected)
  assert.equal(url.searchParams.get('view'), 'evidence-bench')
  assert.equal(url.searchParams.get('keep'), '1')
})
