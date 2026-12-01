'use client'

// Woven Sphere — Originkit. Supplied artwork adapted for a responsive React app.
import * as React from 'react'
import { Pause, Play } from 'lucide-react'

const TAU = Math.PI * 2
const DPR_CAP = 2
const MAX_POINTS = 260000
const RELIEF = 0.5
const POLE_SIN = Math.sin(35 * Math.PI / 180)
const POLE_CAP = 0.02
const NORMAL_EPS = 0.008
const FLING_DECAY = 2.2
const FLING_MAX = 6
const FLING_REST = FLING_DECAY * Math.PI / 180 / 100
const ribbonWidth = (bands: number) => Math.PI * Math.SQRT2 / bands
const cameraDist = (scale: number, radius: number) => Math.max(radius * 1.05, Math.sqrt(radius * radius + Math.max(3.8 ** 2 - radius ** 2, 0.01) / scale ** 2))

const VERT = `
precision highp float;
attribute vec2 aAB;
attribute float aRnd;
uniform vec2 uRes;
uniform float uN, uM, uD, uT, uW, uSpin, uTilt, uRoll, uDist, uFocal, uDot, uAccent;
varying float vAcc;
const float PI = 3.14159265359;
const float TAU = 6.28318530718;
float crown(float s){ float t = 2.0 * s - 1.0; return 1.0 - t * t * t * (t > 0.0 ? 1.0 : -1.0); }
float ride(float c){ float m = 1.0 - abs(c); return (c >= 0.0 ? 1.0 : -1.0) * (1.0 - m * m * m); }
float hA(float a, float b){
  return 1.0 + uD * ride(cos(PI * (a - 0.5 + floor(b))))
    + uT * crown((fract(b) - (0.5 - uW * 0.5)) / uW);
}
float hB(float a, float b){
  return 1.0 - uD * ride(cos(PI * (b - 0.5 + floor(a))))
    + uT * crown((fract(a) - (0.5 - uW * 0.5)) / uW);
}
vec3 dirOf(float a, float b){
  float u = (a + b) * 0.5;
  float v = (a - b) * 0.5;
  float phi = u / uN * TAU;
  float th = clamp(v / uM, 0.0, 1.0) * PI;
  float st = sin(th);
  return vec3(st * cos(phi), cos(th), st * sin(phi));
}
vec3 posA(float a, float b){ return dirOf(a, b) * hA(a, b); }
vec3 posB(float a, float b){ return dirOf(a, b) * hB(a, b); }
mat3 rotY(float t){ float c = cos(t), s = sin(t); return mat3(c,0.0,-s, 0.0,1.0,0.0, s,0.0,c); }
mat3 rotX(float t){ float c = cos(t), s = sin(t); return mat3(1.0,0.0,0.0, 0.0,c,s, 0.0,-s,c); }
mat3 rotZ(float t){ float c = cos(t), s = sin(t); return mat3(c,s,0.0, -s,c,0.0, 0.0,0.0,1.0); }
void main(){
  float a = aAB.x, b = aAB.y, hw = uW * 0.5;
  bool inA = abs(fract(b) - 0.5) <= hw;
  bool inB = abs(fract(a) - 0.5) <= hw;
  if (!inA && !inB) { gl_Position = vec4(2.0,2.0,2.0,1.0); gl_PointSize = 0.0; return; }
  vec3 p, pa, pb;
  if (inA && (!inB || hA(a,b) >= hB(a,b))) {
    p = posA(a,b); pa = posA(a + ${NORMAL_EPS},b); pb = posA(a,b + ${NORMAL_EPS});
  } else {
    p = posB(a,b); pa = posB(a + ${NORMAL_EPS},b); pb = posB(a,b + ${NORMAL_EPS});
  }
  vec3 cr = cross(pa-p,pb-p);
  vec3 n = length(cr) > 1e-9 ? normalize(cr) : normalize(p);
  if (dot(n,p) < 0.0) n = -n;
  mat3 R = rotZ(uRoll) * rotX(uTilt) * rotY(uSpin);
  vec3 pe = R*p, ne = R*n;
  float facing = dot(ne,normalize(vec3(0.0,0.0,uDist)-pe));
  if (facing <= 0.0) { gl_Position = vec4(2.0,2.0,2.0,1.0); gl_PointSize = 0.0; return; }
  float d = max(uDist-pe.z,0.05);
  vec2 ndc = vec2(pe.x,pe.y)*uFocal/d;
  ndc.x *= uRes.y/uRes.x;
  float near = max(0.05,uDist-2.0), far = uDist+2.0;
  gl_Position = vec4(ndc,((d-near)/(far-near))*2.0-1.0,1.0);
  float pxPerUnit = uRes.y*0.5*uFocal/d;
  gl_PointSize = clamp(2.0*uDot*max(facing,0.1)*pxPerUnit,0.0,64.0);
  vAcc = step(1.0-uAccent,aRnd);
}
`
const FRAG = `
precision mediump float;
uniform vec3 uBase, uAccentCol;
varying float vAcc;
void main(){
  float r = length(gl_PointCoord-0.5)*2.0;
  float a = 1.0-smoothstep(0.72,1.0,r);
  if (a <= 0.004) discard;
  vec3 c = mix(uBase,uAccentCol,vAcc);
  gl_FragColor = vec4(c*a,a);
}
`

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('Shader unavailable')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { gl.deleteShader(shader); throw new Error('Shader compilation failed') }
  return shader
}
function parseColor(input: string): [number, number, number] {
  if (input.startsWith('#')) {
    let hex = input.slice(1)
    if (hex.length === 3 || hex.length === 4) hex = hex.split('').map(c => c + c).join('')
    const value = parseInt(hex.slice(0, 6), 16)
    return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255]
  }
  const parts = input.match(/rgba?\(([^)]+)\)/i)?.[1].split(',').map(Number)
  return parts ? [parts[0] / 255, parts[1] / 255, parts[2] / 255] : [1, 1, 1]
}
function hash2(i: number, j: number) {
  let h = (i * 374761393 + j * 668265263) | 0
  h = Math.imul((h ^ (h >>> 13)) | 0, 1274126177) | 0
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

type WeaveGroup = { bands: number; depth: number; thickness: number; width: number }
export type WovenSphereProps = {
  ariaLabel?: string;
  background?: string; baseColor?: string; accentColor?: string; accentMix?: number
  density?: number; dotSize?: number; speed?: number; direction?: 'cw' | 'ccw'
  scale?: number; drag?: number; weave?: Partial<WeaveGroup>
  width?: number; height?: number; style?: React.CSSProperties; className?: string
}

export default function WovenSphere({ ariaLabel = 'Prop Oracle woven sphere', background = '#000000', baseColor = '#6400FF', accentColor = '#A000B4', accentMix = 28, density = 3, dotSize = 30, speed = 100, direction = 'cw', scale = 67, drag = 200, weave, width, height, style, className = '' }: WovenSphereProps) {
  const hostRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const renderRef = React.useRef<() => void>(() => {})
  const [ready, setReady] = React.useState(false)
  const [paused, setPaused] = React.useState(false)
  const [reduced, setReduced] = React.useState(false)
  const [generation, setGeneration] = React.useState(0)
  const bands = Math.min(128, Math.max(4, Math.round(weave?.bands ?? 18)))
  const live = React.useRef({ bands, latBands: Math.round(bands / 2), K: 3, depth: 80, thickness: 95, width: 92, dotSize, speed, spinDir: -1, scale: .67, drag, accentMix, base: parseColor(baseColor), accent: parseColor(accentColor), paused })
  live.current = { bands, latBands: Math.max(2, Math.round(bands / 2)), K: Math.min(100, Math.max(2, Math.round(density))), depth: weave?.depth ?? 80, thickness: weave?.thickness ?? 95, width: weave?.width ?? 92, dotSize, speed: Math.max(0, speed), spinDir: direction === 'ccw' ? 1 : -1, scale: Math.max(1, scale) / 100, drag, accentMix, base: parseColor(baseColor), accent: parseColor(accentColor), paused }

  React.useEffect(() => {
    const host = hostRef.current, canvas = canvasRef.current
    if (!host || !canvas) return
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, depth: true })
    if (!gl) return
    const shaders: WebGLShader[] = []
    const program = gl.createProgram(), buffer = gl.createBuffer()
    const release = () => { shaders.forEach(s => gl.deleteShader(s)); if (program) gl.deleteProgram(program); if (buffer) gl.deleteBuffer(buffer) }
    if (!program || !buffer) { release(); return }
    try {
      shaders.push(compile(gl, gl.VERTEX_SHADER, VERT))
      shaders.push(compile(gl, gl.FRAGMENT_SHADER, FRAG))
      shaders.forEach(s => gl.attachShader(program, s)); gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Program link failed')
    } catch { release(); return }
    const aAB = gl.getAttribLocation(program, 'aAB'), aRnd = gl.getAttribLocation(program, 'aRnd')
    const names = ['uRes', 'uN', 'uM', 'uD', 'uT', 'uW', 'uSpin', 'uTilt', 'uRoll', 'uDist', 'uFocal', 'uDot', 'uAccent', 'uBase', 'uAccentCol']
    const u = Object.fromEntries(names.map(n => [n, gl.getUniformLocation(program, n)]))
    let builtKey = '', count = 0, refRadius = .02
    const build = (N: number, M: number, K: number) => {
      let k = K
      while (2 * N * M * k * k > MAX_POINTS && k > 2) k--
      const data: number[] = []
      for (let ia = 0; ia <= Math.ceil((N + M) * k); ia++) {
        for (let ib = -Math.ceil(M * k); ib <= Math.ceil(N * k); ib++) {
          const a = ia / k, b = ib / k, uu = (a + b) * .5, vv = (a - b) * .5
          if (uu < 0 || uu >= N || vv < POLE_CAP || vv > M - POLE_CAP) continue
          const keep = Math.min(1, Math.sin(vv / M * Math.PI) / POLE_SIN)
          if (keep < 1 && hash2(ia, ib) > keep) continue
          data.push(a, b, hash2(ib, ia))
        }
      }
      count = data.length / 3; gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
      refRadius = .5 * Math.PI * Math.SQRT2 / (k * N); builtKey = `${N}|${M}|${K}`
    }
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0)
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let reduce = media.matches, visible = true, lost = false, disposed = false
    let raf = 0, last = 0, spin = 0, dragYaw = 0, fling = 0, pointer: number | null = null, lastX = 0, lastMove = 0
    setReduced(reduce); setReady(true)
    function requestRender() { if (!disposed && !lost && !raf && visible && !document.hidden) raf = requestAnimationFrame(frame) }
    function frame(now: number) {
      raf = 0
      if (disposed || lost || !visible || document.hidden) { last = 0; return }
      const L = live.current, dt = last ? Math.min(.05, (now - last) / 1000) : 0
      last = now
      if (`${L.bands}|${L.latBands}|${L.K}` !== builtKey) build(L.bands, L.latBands, L.K)
      const auto = !reduce && !L.paused
      if (auto) spin = (spin + dt * L.speed / 50 * .22 * L.spinDir) % TAU
      if (auto && pointer === null && fling) { dragYaw += fling * dt; fling *= Math.exp(-FLING_DECAY * dt); if (Math.abs(fling) < FLING_REST) fling = 0 }
      dragYaw %= TAU
      const dpr = Math.min(devicePixelRatio || 1, DPR_CAP), w = Math.max(1, Math.round(canvas!.clientWidth * dpr)), h = Math.max(1, Math.round(canvas!.clientHeight * dpr))
      if (canvas!.width !== w || canvas!.height !== h) { canvas!.width = w; canvas!.height = h }
      gl!.viewport(0, 0, w, h); gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT); gl!.useProgram(program)
      gl!.bindBuffer(gl!.ARRAY_BUFFER, buffer); gl!.enableVertexAttribArray(aAB); gl!.vertexAttribPointer(aAB, 2, gl!.FLOAT, false, 12, 0); gl!.enableVertexAttribArray(aRnd); gl!.vertexAttribPointer(aRnd, 1, gl!.FLOAT, false, 12, 8)
      const rw = ribbonWidth(L.bands), relD = L.depth / 100 * RELIEF * rw, relT = L.thickness / 100 * RELIEF * rw
      gl!.uniform2f(u.uRes, w, h); gl!.uniform1f(u.uN, L.bands); gl!.uniform1f(u.uM, L.latBands)
      gl!.uniform1f(u.uD, relD); gl!.uniform1f(u.uT, relT); gl!.uniform1f(u.uW, Math.max(.05, L.width / 100))
      gl!.uniform1f(u.uSpin, spin + dragYaw); gl!.uniform1f(u.uTilt, 15 * Math.PI / 180); gl!.uniform1f(u.uRoll, 0)
      gl!.uniform1f(u.uDist, cameraDist(L.scale, 1 + relD + relT)); gl!.uniform1f(u.uFocal, 1 / Math.tan(40 * Math.PI / 360))
      gl!.uniform1f(u.uDot, refRadius * L.dotSize / 100); gl!.uniform1f(u.uAccent, L.accentMix / 100)
      gl!.uniform3fv(u.uBase, L.base); gl!.uniform3fv(u.uAccentCol, L.accent); gl!.drawArrays(gl!.POINTS, 0, count)
      if (auto && (L.speed > 0 || Math.abs(fling) > FLING_REST)) requestRender()
    }
    const onDown = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0 || live.current.drag <= 0) return
      pointer = e.pointerId; fling = 0; lastX = e.clientX; lastMove = performance.now()
      canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'
    }
    const onMove = (e: PointerEvent) => {
      if (pointer !== e.pointerId) return
      const now = performance.now(), dt = (now - lastMove) / 1000
      const turn = (e.clientX - lastX) / Math.max(1, canvas.clientWidth) * TAU * Math.max(0, live.current.drag) / 100
      dragYaw += turn; lastX = e.clientX; lastMove = now
      if (dt > .001) fling = Math.max(-FLING_MAX, Math.min(FLING_MAX, fling * .25 + turn / dt * .75))
      requestRender()
    }
    const onUp = () => { pointer = null; canvas.style.cursor = 'grab'; if (reduce || live.current.paused) fling = 0; requestRender() }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); dragYaw += e.key === 'ArrowLeft' ? -.12 : .12; fling = 0; requestRender() } }
    const stop = () => { cancelAnimationFrame(raf); raf = 0; last = 0 }
    const onVisibility = () => { if (document.hidden) stop(); else requestRender() }
    const onMotion = () => { reduce = media.matches; setReduced(reduce); fling = 0; stop(); requestRender() }
    const onLost = (e: Event) => { e.preventDefault(); lost = true; stop(); setReady(false) }
    const onRestored = () => setGeneration(g => g + 1)
    const resize = new ResizeObserver(requestRender); resize.observe(host)
    const intersection = new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting ?? true; if (!visible) stop(); else requestRender() }); intersection.observe(host)
    canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp); canvas.addEventListener('lostpointercapture', onUp); canvas.addEventListener('keydown', onKey)
    canvas.addEventListener('webglcontextlost', onLost); canvas.addEventListener('webglcontextrestored', onRestored)
    document.addEventListener('visibilitychange', onVisibility); media.addEventListener('change', onMotion)
    renderRef.current = requestRender; requestRender()
    return () => {
      disposed = true; stop(); resize.disconnect(); intersection.disconnect(); renderRef.current = () => {}
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointercancel', onUp); canvas.removeEventListener('lostpointercapture', onUp); canvas.removeEventListener('keydown', onKey)
      canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onRestored)
      document.removeEventListener('visibilitychange', onVisibility); media.removeEventListener('change', onMotion); release()
    }
  }, [generation])
  React.useEffect(() => { renderRef.current() }, [paused, baseColor, accentColor, bands, density, dotSize, speed, direction, scale, drag, accentMix, weave?.depth, weave?.thickness, weave?.width])

  return <div ref={hostRef} className={`tx-woven-sphere ${className}`} data-renderer={ready ? 'webgl' : 'fallback'} data-motion={reduced ? 'reduced' : paused ? 'paused' : 'playing'} style={{ minWidth: 0, minHeight: 0, width: width ?? '100%', height: height ?? '100%', position: 'relative', overflow: 'hidden', background, ...style }}>
    {!ready && <div className="tx-woven-fallback" role="img" aria-label={ariaLabel}><svg viewBox="0 0 240 240" aria-hidden="true"><circle cx="120" cy="120" r="92"/>{[-60,-30,0,30,60].map(v => <React.Fragment key={v}><ellipse cx="120" cy="120" rx={Math.sqrt(92*92-v*v)} ry="28" transform={`rotate(${v} 120 120)`}/><ellipse cx="120" cy="120" rx="28" ry={Math.sqrt(92*92-v*v)} transform={`rotate(${v} 120 120)`}/></React.Fragment>)}</svg></div>}
    <canvas ref={canvasRef} tabIndex={ready ? 0 : -1} role="img" aria-label={`${ariaLabel}. Drag horizontally or use left and right arrow keys to rotate.`} aria-hidden={!ready} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'pan-y', cursor: 'grab', opacity: ready ? 1 : 0 }} />
    {ready && !reduced && <button className="tx-sphere-motion" type="button" aria-label={paused ? 'Resume sphere animation' : 'Pause sphere animation'} onClick={() => setPaused(value => !value)}>{paused ? <Play size={13}/> : <Pause size={13}/>}</button>}
  </div>
}
