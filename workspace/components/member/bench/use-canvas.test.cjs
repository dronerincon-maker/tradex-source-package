const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')

test('retina redraws preserve CSS height, support height changes, and stop after cleanup', () => {
  const canvas = { clientWidth: 600, width: 300, height: 220, style: {}, getContext: () => ({ setTransform() {}, clearRect() {} }) }
  let effect, cleanup, resize, fontsReady, draws = 0, theme = 'light'
  const exports = {}
  const code = ts.transpileModule(readFileSync(__dirname + '/use-canvas.tsx', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText
  vm.runInNewContext(code, {
    exports, require: name => name === 'react' ? { useRef: v => ({ current: v === null ? canvas : v }), useEffect: fn => { effect = fn } } : name === '../workspace-theme' ? { useWorkspaceTheme: () => ({ theme }) } : {},
    window: { devicePixelRatio: 2 }, document: { fonts: { ready: { then(fn) { fontsReady = fn; return { catch() {} } } } } },
    getComputedStyle: () => ({ fontFamily: 'monospace' }),
    requestAnimationFrame: fn => { fn(); return 1 }, cancelAnimationFrame() {},
    ResizeObserver: class { constructor(fn) { resize = fn } observe() {} disconnect() {} },
  })
  const colors = []
  for (const height of [220, 420, 340]) {
    theme = height === 420 ? 'dark' : 'light'
    exports.useCanvas((_ctx, _w, _h, _font, palette) => { draws++; colors.push(palette.accent) }, [], height)
    cleanup = effect()
    for (let i = 0; i < 20; i++) resize()
    fontsReady()
    assert.equal(canvas.height, height * 2)
    assert.equal(canvas.style.height, height + 'px')
    assert.equal(canvas.width, 1200)
    assert.equal(colors.at(-1), theme === 'dark' ? '#A9C4FF' : '#3159b8')
    cleanup()
    const before = draws
    fontsReady()
    assert.equal(draws, before)
  }
})
