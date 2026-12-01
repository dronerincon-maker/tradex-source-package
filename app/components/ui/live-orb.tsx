"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import "./live-orb.css";

export type LiveOrbVariant = "white" | "black" | "webgl" | "custom" | "oracle";
export type LiveOrbState = "idle" | "connecting" | "listening" | "thinking" | "speaking" | "error";
export type LiveOrbOptions = {
  variant?: LiveOrbVariant;
  color?: string;
  eyeColor?: string;
  colors?: string[];
  interactive?: boolean;
  blink?: boolean;
  state?: LiveOrbState;
  /** Samples the existing conversation meter. Never opens a microphone. */
  getLevel?: () => number;
  onHasGl?: (ready: boolean) => void;
};
export type LiveOrbInstance = {
  setOptions: (options: Partial<LiveOrbOptions>) => void;
  destroy: () => void;
};
export const WHITE = { color: "#F4F4F5", eyeColor: "#09090B" } as const;
export const BLACK = { color: "#18181B", eyeColor: "#F4F4F5" } as const;
export const CUSTOM_DEFAULT = { color: "#7C5CFF", eyeColor: "#FAFAFA" } as const;
export const WEBGL_COLORS = ["#7C6AF7", "#7DD3C7", "#E8B4D4"];
export const ORACLE_COLORS = ["#5932B8", "#64CCD8", "#AD8DEB"];

const VERT = `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_speed;
uniform vec2 u_look;
uniform float u_blink;
uniform float u_mode;
uniform vec3 u_body;
uniform vec3 u_eye;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;
uniform float u_level;
uniform float u_depth;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = m * p;
    a *= 0.5;
  }
  return v;
}

vec3 orient(vec3 p, vec2 look) {
  float yaw = look.x * 0.92;
  float pitch = -look.y * 0.78;
  float cy = cos(yaw);
  float sy = sin(yaw);
  float cp = cos(pitch);
  float sp = sin(pitch);
  vec3 q = vec3(p.x, p.y * cp - p.z * sp, p.y * sp + p.z * cp);
  return vec3(q.x * cy + q.z * sy, q.y, -q.x * sy + q.z * cy);
}

float eyeMask(vec3 n, vec3 e, vec3 right, vec3 up, float halfH, float rad) {
  float facing = dot(n, e);
  float x = dot(n, right) - dot(e, right);
  float y = dot(n, up) - dot(e, up);
  y -= clamp(y, -halfH, halfH);
  float d = length(vec2(x, y)) - rad;
  float fill = 1.0 - smoothstep(-0.01, 0.01, d);
  return fill * smoothstep(0.12, 0.32, facing);
}

vec3 wash(vec3 n, float t) {
  vec2 q = n.xy * 2.2 + n.z * 0.85;
  vec2 w1 = vec2(
    fbm(q * 1.4 + vec2(t * 0.22, t * 0.18)),
    fbm(q * 1.4 + vec2(-t * 0.16, t * 0.24) + 4.1)
  );
  q += (w1 - 0.5) * 0.72;
  float f = fbm(q * 2.1 + vec2(0.0, t * 0.12));
  float g = fbm(q * 4.6 - vec2(t * 0.2, 0.0));
  vec3 col = mix(u_c1, u_c2, smoothstep(0.28, 0.72, f));
  return mix(col, u_c3, pow(smoothstep(0.42, 0.9, g), 1.4));
}

void main() {
  vec2 uv = (gl_FragCoord.xy / u_resolution.xy) * 2.0 - 1.0;
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  uv.x *= aspect;

  float radius = 0.88 + u_level * 0.025;
  vec2 p = uv / radius;
  float r2 = dot(p, p);
  float edge = 1.0 - smoothstep(0.985, 1.012, sqrt(max(r2, 0.0)));
  if (edge <= 0.001) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float z = sqrt(max(1.0 - r2, 0.0));
  vec3 n = normalize(vec3(p, z));

  vec2 look = u_look;
  float lm = length(look);
  if (lm > 1.0) look /= lm;

  vec3 right = orient(vec3(1.0, 0.0, 0.0), look);
  vec3 up = orient(vec3(0.0, 1.0, 0.0), look);
  vec3 eL = orient(normalize(vec3(-0.32, 0.08, 1.0)), look);
  vec3 eR = orient(normalize(vec3(0.32, 0.08, 1.0)), look);

  float halfH = mix(0.128 + u_level * 0.018, 0.012, u_blink);
  float rad = mix(0.054, 0.062, u_blink);
  float eyes = max(
    eyeMask(n, eL, right, up, halfH, rad),
    eyeMask(n, eR, right, up, halfH, rad)
  );

  vec3 body = u_mode > 0.5 ? wash(n, u_time * u_speed) : u_body;
  // Oracle keeps the supplied face, with a lit mineral surface and a fine rim.
  float light = 0.62 + 0.38 * max(dot(n, normalize(vec3(-0.5, 0.7, 1.2))), 0.0);
  float rim = pow(1.0 - max(n.z, 0.0), 3.0);
  float sheen = pow(max(dot(n, normalize(vec3(-0.45, 0.65, 1.6))), 0.0), 28.0);
  vec3 mineral = body * light + u_c2 * rim * 0.55 + vec3(0.75, 0.88, 1.0) * sheen * 0.20;
  body = mix(body, mineral, u_depth);
  vec3 col = mix(body, u_eye, clamp(eyes, 0.0, 1.0));

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), edge);
}
`;

function hexToRgb(hex: string): [number, number, number] {
  const raw = hex.replace(/^#/, "").trim();
  const full = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
  const n = /^[\da-f]{6}$/i.test(full) ? Number.parseInt(full, 16) : 0xf4f4f5;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function resolveVariant(variant: LiveOrbVariant, color?: string, eyeColor?: string, colors?: string[]) {
  const defaults = variant === "oracle" ? ORACLE_COLORS : WEBGL_COLORS;
  const palette = colors?.length ? colors : defaults;
  const wash = variant === "webgl" || variant === "oracle";
  const material = variant === "black" ? BLACK : variant === "custom" ? CUSTOM_DEFAULT : WHITE;
  return {
    body: wash ? palette[0] : variant === "custom" ? color ?? material.color : material.color,
    eye: eyeColor ?? (variant === "oracle" ? "#EEF8FF" : variant === "webgl" ? "#0C0C10" : material.eyeColor),
    mode: wash ? 1 : 0,
    palette,
  };
}

export function fallbackFaceStyle(resolved: ReturnType<typeof resolveVariant>): CSSProperties {
  const [a, b = a, c = a] = resolved.palette;
  return resolved.mode ? { backgroundImage: `linear-gradient(135deg, ${a}, ${b}, ${c})` } : { backgroundColor: resolved.body };
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  if (process.env.NODE_ENV !== "production") console.warn("LiveOrb: shader compilation failed", gl.getShaderInfoLog(shader));
  gl.deleteShader(shader);
  return null;
}

/** The supplied pointer-following face, with visibility-aware rendering and an Oracle material. */
export function createLiveOrb(canvas: HTMLCanvasElement, initial: LiveOrbOptions = {}): LiveOrbInstance | null {
  let options = { variant: "white" as LiveOrbVariant, interactive: true, blink: true, state: "idle" as LiveOrbState, ...initial };
  let gl: WebGLRenderingContext | null;
  try {
    gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: "low-power" });
  } catch { return null; }
  if (!gl) return null;
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const release = () => {
    if (buffer) gl.deleteBuffer(buffer);
    if (program) gl.deleteProgram(program);
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
  };
  if (!vs || !fs || !program || !buffer) { release(); return null; }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { release(); return null; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  // The fragment already carries edge alpha. Avoid multiplying it twice.
  gl.disable(gl.BLEND);
  const uniforms = Object.fromEntries(["resolution", "time", "speed", "look", "blink", "mode", "body", "eye", "c1", "c2", "c3", "level", "depth"].map((name) => [name, gl.getUniformLocation(program, `u_${name}`)]));
  let resolved = resolveVariant(options.variant, options.color, options.eyeColor, options.colors);
  let body = hexToRgb(resolved.body), eye = hexToRgb(resolved.eye);
  let palette = [0, 1, 2].map((i) => hexToRgb(resolved.palette[i % resolved.palette.length]));
  const look = { x: 0, y: 0.08 }, target = { x: 0, y: 0.08 };
  let frame = 0, disposed = false, visible = false, lost = false, ready = false, last = 0, time = 0, level = 0;
  let nextBlink = 2.5, blinkAt = -10;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hasSize = () => canvas.width > 0 && canvas.height > 0;
  const draw = (now: number) => {
    frame = 0;
    if (disposed || lost || !visible || document.hidden || !hasSize()) return;
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    const speed = options.state === "thinking" || options.state === "connecting" ? 0.8 : options.state === "speaking" ? 0.65 : 0.3;
    if (!reduce.matches) time += dt * speed;
    let sample = 0;
    if (!reduce.matches && (options.state === "speaking" || options.state === "listening")) {
      try { sample = options.getLevel?.() ?? 0; } catch { sample = 0; }
    }
    sample = Number.isFinite(sample) ? Math.min(1, Math.max(0, sample)) : 0;
    level = reduce.matches ? 0 : level + (sample - level) * (1 - Math.exp(-dt * 12));
    const follow = options.interactive && !reduce.matches;
    const easing = 1 - Math.exp(-dt * 10);
    look.x = reduce.matches ? 0 : look.x + ((follow ? target.x : 0) - look.x) * easing;
    look.y = reduce.matches ? 0.08 : look.y + ((follow ? target.y : 0.08) - look.y) * easing;
    if (options.blink && !reduce.matches && time >= nextBlink) {
      blinkAt = time;
      nextBlink = time + 1.3 + Math.random() * 1.8;
    }
    const bt = (time - blinkAt) / speed;
    const blink = !options.blink || reduce.matches ? 0 : bt < 0.055 ? bt / 0.055 : bt < 0.1 ? 1 : bt < 0.18 ? 1 - (bt - 0.1) / 0.08 : 0;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
    gl.uniform1f(uniforms.time, reduce.matches ? 4 : time);
    gl.uniform1f(uniforms.speed, 1);
    gl.uniform2f(uniforms.look, look.x, look.y);
    gl.uniform1f(uniforms.blink, blink);
    gl.uniform1f(uniforms.mode, resolved.mode);
    gl.uniform1f(uniforms.depth, options.variant === "oracle" ? 1 : 0);
    gl.uniform1f(uniforms.level, level);
    gl.uniform3f(uniforms.body, ...body);
    gl.uniform3f(uniforms.eye, ...eye);
    palette.forEach((rgb, i) => gl.uniform3f(uniforms[`c${i + 1}`], ...rgb));
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    if (!ready) { ready = true; options.onHasGl?.(true); }
    if (!reduce.matches) frame = requestAnimationFrame(draw);
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    if (!disposed && !lost && visible && !document.hidden) frame = requestAnimationFrame(draw);
  };
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(0, Math.round(rect.width * dpr));
    canvas.height = Math.max(0, Math.round(rect.height * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    sync();
  };
  const onMove = (event: PointerEvent) => {
    if (!visible || !options.interactive || reduce.matches || event.pointerType === "touch") return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    target.x = Math.max(-1, Math.min(1, (event.clientX - rect.left - rect.width / 2) / rect.width));
    target.y = Math.max(-1, Math.min(1, (rect.top + rect.height / 2 - event.clientY) / rect.height));
  };
  const resetLook = () => { target.x = 0; target.y = 0.08; };
  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    ready = false;
    cancelAnimationFrame(frame);
    options.onHasGl?.(false);
  };
  const sizing = new ResizeObserver(resize);
  sizing.observe(canvas);
  const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
  visibility.observe(canvas);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("blur", resetLook);
  document.documentElement.addEventListener("pointerleave", resetLook);
  document.addEventListener("visibilitychange", sync);
  reduce.addEventListener("change", sync);
  canvas.addEventListener("webglcontextlost", onLost);
  resize();
  return {
    setOptions(next) {
      options = { ...options, ...next };
      resolved = resolveVariant(options.variant, options.color, options.eyeColor, options.colors);
      body = hexToRgb(resolved.body); eye = hexToRgb(resolved.eye);
      palette = [0, 1, 2].map((i) => hexToRgb(resolved.palette[i % resolved.palette.length]));
      sync();
    },
    destroy() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame);
      sizing.disconnect(); visibility.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("blur", resetLook);
      document.documentElement.removeEventListener("pointerleave", resetLook);
      document.removeEventListener("visibilitychange", sync);
      reduce.removeEventListener("change", sync);
      canvas.removeEventListener("webglcontextlost", onLost);
      options.onHasGl?.(false);
      release();
    },
  };
}

export type LiveOrbProps = Omit<LiveOrbOptions, "onHasGl"> & {
  className?: string;
  size?: number;
  /** Omit to keep the orb decorative beside the assistant's visible label. */
  label?: string;
};

export function LiveOrb({ className, size = 280, label, variant = "white", color, eyeColor, colors, interactive = true, blink = true, state = "idle", getLevel }: LiveOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engine = useRef<LiveOrbInstance | null>(null);
  const [hasGl, setHasGl] = useState(false);
  const latest = useRef<LiveOrbOptions>({});
  latest.current = { variant, color, eyeColor, colors, interactive, blink, state, getLevel };
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const start = () => {
      engine.current?.destroy();
      engine.current = createLiveOrb(canvas, { ...latest.current, onHasGl: setHasGl });
    };
    start();
    canvas.addEventListener("webglcontextrestored", start);
    return () => {
      canvas.removeEventListener("webglcontextrestored", start);
      engine.current?.destroy();
      engine.current = null;
    };
  }, []);
  useEffect(() => { engine.current?.setOptions(latest.current); }, [variant, color, eyeColor, colors, interactive, blink, state, getLevel]);
  const resolved = resolveVariant(variant, color, eyeColor, colors);
  return (
    <div data-slot="live-orb" data-variant={variant} data-state={state} data-renderer={hasGl ? "webgl" : "fallback"} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={cn("live-orb", className)} style={{ "--live-orb-size": `${size}px` } as CSSProperties}>
      {!hasGl && <div className="live-orb-fallback" style={fallbackFaceStyle(resolved)}><span className="live-orb-eye" style={{ backgroundColor: resolved.eye }} /><span className="live-orb-eye" style={{ backgroundColor: resolved.eye }} /></div>}
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}

export default LiveOrb;
