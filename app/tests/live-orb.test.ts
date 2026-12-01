import { afterEach, describe, expect, it, vi } from 'vitest'
import { createLiveOrb } from '../components/ui/live-orb'
import { oracleOrbState } from '../components/ui/oracle-orb'

function harness({ reduced = false, shaderOk = true } = {}) {
  const events = () => new EventTarget()
  const media = Object.assign(events(), { matches: reduced })
  const document = Object.assign(events(), { hidden: false, documentElement: events() })
  const window = Object.assign(events(), { devicePixelRatio: 2, matchMedia: () => media })
  const frames = new Map<number, FrameRequestCallback>()
  let frameId = 0
  let intersection: IntersectionObserverCallback
  let resize: ResizeObserverCallback
  const disconnect = vi.fn()
  const gl = {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4,
    ARRAY_BUFFER: 5, STATIC_DRAW: 6, FLOAT: 7, BLEND: 8, COLOR_BUFFER_BIT: 9, TRIANGLES: 10,
    createShader: vi.fn(() => ({})), shaderSource: vi.fn(), compileShader: vi.fn(),
    getShaderParameter: vi.fn(() => shaderOk), getShaderInfoLog: () => 'test compiler error',
    createProgram: vi.fn(() => ({})), createBuffer: vi.fn(() => ({})),
    attachShader: vi.fn(), linkProgram: vi.fn(), getProgramParameter: () => true,
    useProgram: vi.fn(), bindBuffer: vi.fn(), bufferData: vi.fn(), getAttribLocation: () => 0,
    enableVertexAttribArray: vi.fn(), vertexAttribPointer: vi.fn(), disable: vi.fn(),
    getUniformLocation: (name: unknown, uniform: string) => uniform,
    clearColor: vi.fn(), clear: vi.fn(), uniform2f: vi.fn(), uniform1f: vi.fn(), uniform3f: vi.fn(),
    drawArrays: vi.fn(), viewport: vi.fn(), deleteShader: vi.fn(), deleteProgram: vi.fn(), deleteBuffer: vi.fn(),
  }
  const canvas = Object.assign(events(), {
    width: 0, height: 0, getContext: vi.fn(() => gl),
    getBoundingClientRect: () => ({ width: 240, height: 240, top: 0, left: 0 }),
  }) as unknown as HTMLCanvasElement
  vi.stubGlobal('window', window)
  vi.stubGlobal('document', document)
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { frames.set(++frameId, cb); return frameId })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
  vi.stubGlobal('ResizeObserver', class { constructor(cb: ResizeObserverCallback) { resize = cb } observe() {} disconnect = disconnect })
  vi.stubGlobal('IntersectionObserver', class { constructor(cb: IntersectionObserverCallback) { intersection = cb } observe() {} disconnect = disconnect })
  return {
    canvas, gl, frames, document, media, disconnect,
    visible(value: boolean) { intersection([{ isIntersecting: value } as IntersectionObserverEntry], {} as IntersectionObserver) },
    resize() { resize([], {} as ResizeObserver) },
    step(now: number) { const pending = [...frames.values()]; frames.clear(); pending.forEach((cb) => cb(now)) },
  }
}

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

describe('Oracle orb rendering lifecycle', () => {
  it('only renders while visible and releases its resources once', () => {
    const h = harness()
    const ready = vi.fn()
    const orb = createLiveOrb(h.canvas, { onHasGl: ready })!
    expect(h.frames.size).toBe(0)
    h.visible(true); h.step(100)
    expect(h.gl.drawArrays).toHaveBeenCalledTimes(1)
    expect(ready).toHaveBeenCalledWith(true)
    expect(h.canvas.width).toBe(360)
    h.visible(false)
    expect(h.frames.size).toBe(0)
    h.visible(true); h.document.hidden = true; h.document.dispatchEvent(new Event('visibilitychange'))
    expect(h.frames.size).toBe(0)
    h.document.hidden = false; h.document.dispatchEvent(new Event('visibilitychange')); h.step(200)
    expect(h.gl.drawArrays).toHaveBeenCalledTimes(2)
    orb.destroy(); orb.destroy()
    expect(h.frames.size).toBe(0)
    expect(h.disconnect).toHaveBeenCalledTimes(2)
    expect(h.gl.deleteProgram).toHaveBeenCalledTimes(1)
    expect(h.gl.deleteShader).toHaveBeenCalledTimes(2)
    expect(ready).toHaveBeenLastCalledWith(false)
  })

  it('draws a static frame for reduced motion, including after a state update', () => {
    const h = harness({ reduced: true })
    const sample = vi.fn(() => 1)
    const orb = createLiveOrb(h.canvas, { state: 'speaking', getLevel: sample })!
    h.visible(true); h.step(100)
    expect(h.frames.size).toBe(0)
    expect(sample).not.toHaveBeenCalled()
    expect(h.gl.uniform1f).toHaveBeenCalledWith('u_level', 0)
    orb.setOptions({ state: 'error' }); h.step(200)
    expect(h.gl.drawArrays).toHaveBeenCalledTimes(2)
    expect(h.frames.size).toBe(0)
    h.media.matches = false; h.media.dispatchEvent(new Event('change')); h.step(300)
    expect(h.frames.size).toBe(1)
    orb.destroy()
  })

  it('uses the existing audio meter only in voice states and tolerates invalid readings', () => {
    const h = harness()
    const sample = vi.fn(() => Number.NaN)
    const orb = createLiveOrb(h.canvas, { state: 'idle', getLevel: sample })!
    h.visible(true); h.step(100)
    expect(sample).not.toHaveBeenCalled()
    orb.setOptions({ state: 'listening' }); h.step(200); h.step(250)
    expect(sample).toHaveBeenCalled()
    expect(h.gl.uniform1f.mock.calls.every(([, value]) => Number.isFinite(value))).toBe(true)
    sample.mockReturnValue(1); h.step(300)
    const levels = h.gl.uniform1f.mock.calls.filter(([name]) => name === 'u_level')
    expect(levels.at(-1)?.[1]).toBeGreaterThan(0)
    orb.destroy()
  })

  it('stops rendering and shows the fallback after context loss', () => {
    const h = harness()
    const ready = vi.fn()
    const orb = createLiveOrb(h.canvas, { onHasGl: ready })!
    h.visible(true); h.step(100)
    const event = new Event('webglcontextlost', { cancelable: true })
    h.canvas.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(ready).toHaveBeenLastCalledWith(false)
    expect(h.frames.size).toBe(0)
    h.resize(); expect(h.frames.size).toBe(0)
    orb.destroy()
  })

  it('returns the CSS fallback when WebGL is unavailable or shader compilation fails', () => {
    const h = harness({ shaderOk: false })
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(createLiveOrb(h.canvas)).toBeNull()
    expect(h.gl.deleteShader).toHaveBeenCalledTimes(2)
    expect(h.gl.deleteBuffer).toHaveBeenCalledTimes(1)
    expect(h.gl.deleteProgram).toHaveBeenCalledTimes(1)
    vi.mocked(h.canvas.getContext).mockReturnValue(null)
    expect(createLiveOrb(h.canvas)).toBeNull()
  })

  it('never presents a text session or ended connection as listening', () => {
    expect(oracleOrbState('listening', true)).toBe('idle')
    expect(oracleOrbState('speaking', false)).toBe('speaking')
    expect(oracleOrbState('speaking', false, true)).toBe('speaking')
    expect(oracleOrbState('listening', false, true)).toBe('idle')
    expect(oracleOrbState('permission')).toBe('connecting')
    expect(oracleOrbState('ended')).toBe('idle')
    expect(oracleOrbState('error', true)).toBe('error')
  })
})
