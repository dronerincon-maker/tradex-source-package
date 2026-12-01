const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')

const code = ts.transpileModule(readFileSync(__dirname + '/woven-sphere.tsx', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
}).outputText

function target(extra = {}) {
  const listeners = new Map()
  return Object.assign({
    listeners,
    addEventListener(name, callback) { listeners.set(name, callback) },
    removeEventListener(name) { listeners.delete(name) },
    emit(name, event = {}) { listeners.get(name)?.(event) },
  }, extra)
}

// Exercise the actual effect against a deterministic browser/GL boundary.
// Shader rendering is checked in the running browser; these checks cover scheduling and disposal.
function mount({ reduced = false, webgl = true } = {}) {
  const calls = {}, frames = new Map(), effects = [], states = [], observers = []
  let frameId = 0, time = 0, refs = 0
  const gl = new Proxy({}, { get(_object, name) {
    if (name === 'createShader' || name === 'createBuffer' || name === 'createProgram') return () => ({})
    if (name === 'getShaderParameter' || name === 'getProgramParameter') return () => true
    if (name === 'getUniformLocation' || name === 'getAttribLocation') return () => 0
    if (String(name).toUpperCase() === name) return 1
    return () => { calls[name] = (calls[name] || 0) + 1 }
  } })
  const host = target({ clientWidth: 540, clientHeight: 260 })
  const canvas = target({ clientWidth: 540, clientHeight: 260, width: 300, height: 150, style: {}, getContext: () => webgl ? gl : null, setPointerCapture() {} })
  const document = target({ hidden: false }), media = target({ matches: reduced })
  const exports = {}
  const observer = class {
    constructor(callback) { this.callback = callback; this.disconnected = false; observers.push(this) }
    observe() {}
    disconnect() { this.disconnected = true }
  }
  vm.runInNewContext(code, {
    exports, require(name) {
      if (name === 'react') return {
        useRef: value => ({ current: value === null ? (++refs === 1 ? host : canvas) : value }),
        useState: value => { const state = { value }; states.push(state); return [value, next => { state.value = typeof next === 'function' ? next(state.value) : next }] },
        useEffect: effect => effects.push(effect),
      }
      if (name === 'react/jsx-runtime') return { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) }
      return {}
    },
    document, matchMedia: () => media, devicePixelRatio: 2,
    performance: { now: () => time },
    requestAnimationFrame: fn => { frames.set(++frameId, fn); return frameId },
    cancelAnimationFrame: id => frames.delete(id),
    ResizeObserver: observer, IntersectionObserver: observer,
  })
  const tree = exports.default({ density: 10, dotSize: 75, scale: 85 })
  const cleanups = effects.map(effect => effect())
  return {
    calls, frames, states, canvas, document, media, observers, tree,
    tick() { time += 16; const queued = [...frames.values()]; frames.clear(); queued.forEach(fn => fn(time)) },
    cleanup() { cleanups.forEach(cleanup => cleanup?.()) },
  }
}

test('sphere stays within its CSS frame on Retina and releases animation resources', () => {
  const app = mount()
  app.tick()
  assert.equal(app.canvas.width, 1080)
  assert.equal(app.canvas.height, 520)
  assert.equal(app.calls.drawArrays, 1)
  assert.equal(app.frames.size, 1)
  app.document.hidden = true
  app.document.emit('visibilitychange')
  assert.equal(app.frames.size, 0)
  app.document.hidden = false
  app.document.emit('visibilitychange')
  app.tick()
  assert.equal(app.calls.drawArrays, 2)
  app.observers[1].callback([{ isIntersecting: false }])
  assert.equal(app.frames.size, 0)
  app.observers[1].callback([{ isIntersecting: true }])
  app.tick()
  assert.equal(app.calls.drawArrays, 3)
  app.cleanup()
  assert.equal(app.frames.size, 0)
  assert.equal(app.calls.deleteShader, 2)
  assert.equal(app.calls.deleteProgram, 1)
  assert.equal(app.calls.deleteBuffer, 1)
  assert.equal(app.canvas.listeners.size, 0)
  assert.equal(app.document.listeners.size, 0)
  assert.equal(app.media.listeners.size, 0)
  assert.ok(app.observers.every(observer => observer.disconnected))
})

test('reduced motion renders a still sphere, permits deliberate rotation, and responds to preference changes', () => {
  const app = mount({ reduced: true })
  app.tick()
  assert.equal(app.calls.drawArrays, 1)
  assert.equal(app.frames.size, 0)
  let prevented = false
  app.canvas.emit('keydown', { key: 'ArrowRight', preventDefault() { prevented = true } })
  app.tick()
  assert.ok(prevented)
  assert.equal(app.calls.drawArrays, 2)
  assert.equal(app.frames.size, 0)
  app.media.matches = false
  app.media.emit('change')
  app.tick()
  assert.equal(app.frames.size, 1)
  app.media.matches = true
  app.media.emit('change')
  app.tick()
  assert.equal(app.frames.size, 0)
  app.cleanup()
})

test('unavailable or lost WebGL leaves a static fallback without a render loop', () => {
  const unavailable = mount({ webgl: false })
  assert.equal(unavailable.tree.props['data-renderer'], 'fallback')
  assert.equal(unavailable.states[0].value, false)
  assert.equal(unavailable.frames.size, 0)
  unavailable.cleanup()
  const lost = mount()
  lost.tick()
  lost.canvas.emit('webglcontextlost', { preventDefault() {} })
  assert.equal(lost.states[0].value, false)
  assert.equal(lost.frames.size, 0)
  lost.cleanup()
})
