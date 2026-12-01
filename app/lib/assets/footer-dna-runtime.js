/** Adapted from the user-supplied candlestick DNA asset. No global runtime or external requests. */
export function mountFooterDNA(root) {
const VERT = `
precision highp float;
attribute vec4 aInfo; // y coordinate, strand side, random seed, particle type
attribute vec3 aScatter;
uniform vec2 uResolution;
uniform float uDpr;
uniform float uTime;
uniform float uSpin;
uniform vec2 uPointer;
uniform float uHover;
uniform vec3 uCyan;
uniform vec3 uMagenta;
uniform vec3 uX;
uniform vec3 uViolet;
varying vec3 vColor;
varying float vAlpha;
varying float vType;
varying float vSeed;
const float PI = 3.14159265359;
void main() {
  float axis = mod(aInfo.x - uTime * 40.0 + 600.0, 2400.0) - 600.0;
  float side = aInfo.y;
  float seed = aInfo.z;
  float type = aInfo.w;
  // Evaluate the shape in its unmoving material coordinates, then translate.
  float cell = floor(aInfo.x / 300.0);
  float local = aInfo.x - (150.0 + cell * 300.0);
  float distanceToX = abs(local);
  float parity = mod(cell, 2.0) < 0.5 ? 1.0 : -1.0;
  float tangent = local < 0.0 ? -1.0 : 1.0;
  float curveT = clamp((distanceToX - 13.0) / 137.0, 0.0, 1.0);
  float radius = distanceToX < 13.0 ? distanceToX * 15.0 / 13.0
    : 15.0 + 65.0 * sin(curveT * PI * .5);
  float unlocked = smoothstep(15.0, 60.0, distanceToX);
  float breathing = 1.0 + .075 * sin(uTime * 1.6 - aInfo.x * .007) * unlocked;
  float crossAxis = side * parity * tangent * radius * breathing;
  float depth = side * cos((aInfo.x - 150.0) / 300.0 * PI + uSpin) * 45.0 * unlocked;
  float angle = uSpin + seed * PI * 2.0;
  float width = type < .5 ? 0.0 : mix(.85, 8.4, smoothstep(13.0, 40.0, distanceToX));
  vec2 scatter = vec2(aScatter.x * cos(angle) - aScatter.z * sin(angle), aScatter.y);
  crossAxis += scatter.x * width;
  axis += scatter.y * width;
  if (type > .5 && type < 1.5) { crossAxis *= aScatter.z; depth *= aScatter.z; }
  if (type > 1.5) { crossAxis += aScatter.x * 44.0; axis += aScatter.y * 17.0; depth += aScatter.z * 65.0; }
  vec2 pos = vec2(axis, 200.0 + crossAxis);
  float dist = length(pos - uPointer);
  float influence = pow(max(0.0, 1.0 - dist / 100.0), 2.0) * uHover * unlocked;
  pos += normalize(pos - uPointer + vec2(.001)) * influence * 26.0;
  // Match the horizontal SVG overlay and its translation clock.
  float scale = min(uResolution.x / 1200.0, uResolution.y / 400.0);
  vec2 screen = (pos - vec2(600.0, 200.0)) * scale;
  gl_Position = vec4(screen.x * 2.0 / uResolution.x, -screen.y * 2.0 / uResolution.y, 0.0, 1.0);
  gl_PointSize = type < .5 ? clamp(32.0 * scale, 16.0 * uDpr, 64.0 * uDpr)
    : clamp((1.0 + seed) * scale, .7 * uDpr, 2.0 * uDpr);
  vType = type;
  vSeed = seed;
  float blend = .18 + .28 * (0.5 + 0.5 * sin(aInfo.x * PI / 300.0));
  vec3 strandColor = mix(side > 0.0 ? uCyan : uMagenta, uViolet, blend);
  float crossing = 1.0 - smoothstep(12.5, 14.0, distanceToX);
  vColor = mix(strandColor, uX, crossing);
  float depthFade = mix(.3, 1.0, clamp(depth / 100.0 + .5, 0.0, 1.0));
  float endFade = 1.0;
  float alpha = type < .5 ? mix(.62, 1.0, depthFade) : .18 * depthFade;
  if (type < .5) alpha *= smoothstep(20.0, 26.0, distanceToX);
  // Leave crossings clear: rungs and mist belong to the open helix windows.
  if (type > .5 && type < 1.5) alpha *= .30 * unlocked;
  if (type > 1.5) alpha *= .28 * unlocked;
  vAlpha = alpha * endFade;
}
`;
const FRAG = `
precision highp float;
varying vec3 vColor;
varying float vAlpha;
varying float vType;
varying float vSeed;
void main() {
  vec2 p = gl_PointCoord - .5;
  float a;
  if (vType < .5) {
    // Upright market candles: narrow wick, varied body, occasional hollow body.
    float bodyTop = -.07 - vSeed * .19;
    float bodyBottom = .08 + fract(vSeed * 7.3) * .16;
    float wickTop = bodyTop - .09 - fract(vSeed * 13.7) * .10;
    float wickBottom = bodyBottom + .08 + fract(vSeed * 5.9) * .10;
    float body = (1.0 - smoothstep(.085, .11, abs(p.x)))
      * smoothstep(bodyTop - .015, bodyTop, p.y)
      * (1.0 - smoothstep(bodyBottom, bodyBottom + .015, p.y));
    float wick = (1.0 - smoothstep(.012, .03, abs(p.x)))
      * smoothstep(wickTop - .015, wickTop, p.y)
      * (1.0 - smoothstep(wickBottom, wickBottom + .015, p.y));
    if (vSeed > .68 && abs(p.x) < .055 && p.y > bodyTop + .035 && p.y < bodyBottom - .035) {
      body = .08; wick = 0.0;
    }
    a = max(body, wick * .85) * vAlpha;
  } else {
    float r = dot(p, p);
    if (r > .25) discard;
    a = exp(-r * 8.0) * vAlpha;
  }
  if (a < .008) discard;
  gl_FragColor = vec4(vColor * a, a);
}
`;
const dispose = (() => {
    const canvas = root.querySelector(".txl-identity__particles");
    const host = canvas.parentElement;
    const track = host.querySelector(".txl-identity__track");
    const gl = canvas.getContext("webgl", { alpha: true, depth: false, antialias: false, premultipliedAlpha: true });
    if (!gl)
        return;
    let disposeGL = () => { };
    let renderGL = (_time, _spin, _hover) => { };
    let frame = 0, time = 0, spin = 0, targetSpin = 0, velocity = 0, hover = 0;
    let last = 0, dragging = false, lastX = 0, over = false, visible = true, lost = false, disposed = false;
    let pointer = [-1000, -1000], dpr = 1;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const random = (() => { let n = 42; return () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; }; })();
    const candleCount = 400;
    const count = candleCount + 1800;
    const info = new Float32Array(count * 4), scatter = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        const type = i < candleCount ? 0 : 2;
        const axis = type === 0 ? Math.floor(i / 2) * 12 : random() * 2400;
        info.set([axis, i % 2 ? 1 : -1, random(), type], i * 4);
        let x, y, z;
        do {
            x = random() * 2 - 1;
            y = random() * 2 - 1;
            z = random() * 2 - 1;
        } while (x * x + y * y + z * z > 1);
        scatter.set([x, y, z], i * 3);
    }
    const color = (name, fallback) => {
        const hex = getComputedStyle(host).getPropertyValue(name).trim() || fallback;
        return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    };
    const setup = () => {
        const compile = (type, source) => {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
                gl.deleteShader(shader);
                return null;
            }
            return shader;
        };
        const vert = compile(gl.VERTEX_SHADER, VERT), frag = compile(gl.FRAGMENT_SHADER, FRAG);
        if (!vert || !frag) {
            if (vert)
                gl.deleteShader(vert);
            if (frag)
                gl.deleteShader(frag);
            return;
        }
        const program = gl.createProgram();
        if (!program) { gl.deleteShader(vert); gl.deleteShader(frag); return; }
        gl.attachShader(program, vert);
        gl.attachShader(program, frag);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            gl.deleteShader(vert);
            gl.deleteShader(frag);
            gl.deleteProgram(program);
            return;
        }
        gl.useProgram(program);
        const buffers = [];
        for (const [name, data, size] of [["aInfo", info, 4], ["aScatter", scatter, 3]]) {
            const buffer = gl.createBuffer();
            buffers.push(buffer);
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
            const loc = gl.getAttribLocation(program, name);
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
        }
        const u = Object.fromEntries(["uResolution", "uDpr", "uTime", "uSpin", "uPointer", "uHover", "uCyan", "uMagenta", "uX", "uViolet"].map(n => [n, gl.getUniformLocation(program, n)]));
        for (const [name, token, fallback] of [["uCyan", "--txl-helix-blue", "#4C9EEB"], ["uMagenta", "--txl-helix-pink", "#D64DCF"], ["uX", "--txl-helix-x", "#B7A4F2"], ["uViolet", "--txl-helix-violet", "#886BE8"]])
            gl.uniform3fv(u[name], color(token, fallback));
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        host.dataset.particles = "ready";
        renderGL = (t, s, h) => {
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.uniform2f(u.uResolution, canvas.width, canvas.height);
            gl.uniform1f(u.uDpr, dpr);
            gl.uniform1f(u.uTime, t);
            gl.uniform1f(u.uSpin, s);
            gl.uniform1f(u.uHover, h);
            gl.uniform2f(u.uPointer, pointer[0], pointer[1]);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.drawArrays(gl.POINTS, 0, count);
        };
        disposeGL = () => { buffers.forEach(b => gl.deleteBuffer(b)); gl.deleteProgram(program); gl.deleteShader(vert); gl.deleteShader(frag); };
    };
    const draw = (now) => {
        frame = 0;
        if (disposed || lost || document.hidden || !visible) {
            last = 0;
            return;
        }
        const dt = last ? Math.min((now - last) / 1000, .05) : 0;
        last = now;
        if (!media.matches && root.dataset.motion !== "paused") {
            time += dt;
            targetSpin += .7 * dt;
            if (!dragging) {
                targetSpin += velocity * dt * 60;
                velocity *= Math.pow(.92, dt * 60);
            }
            spin += (targetSpin - spin) * (1 - Math.exp(-dt / .158));
            hover += ((over ? 1 : 0) - hover) * Math.min(1, dt * 8);
        }
        else {
            hover = 0;
        }
        track?.setAttribute("transform", `translate(${-((time * 40) % 600)} 0)`);
        renderGL(time, spin, hover);
        if (!media.matches && root.dataset.motion !== "paused")
            frame = requestAnimationFrame(draw);
    };
    const schedule = () => { if (!frame && !disposed && !lost && !document.hidden && visible) {
        last = 0;
        frame = requestAnimationFrame(draw);
    } };
    const resize = () => {
        const rect = host.getBoundingClientRect();
        dpr = Math.min(devicePixelRatio || 1, 1.5);
        canvas.width = Math.max(1, Math.round(rect.width * dpr));
        canvas.height = Math.max(1, Math.round(rect.height * dpr));
        schedule();
    };
    const move = (event) => {
        const rect = host.getBoundingClientRect(), scale = Math.min(rect.width / 1200, rect.height / 400);
        pointer = [(event.clientX - rect.left - rect.width / 2) / scale + 600, (event.clientY - rect.top - rect.height / 2) / scale + 200];
        if (dragging && !media.matches) {
            const dx = event.clientX - lastX;
            targetSpin += dx * .008;
            velocity = dx * .008;
            lastX = event.clientX;
        }
    };
    const enter = () => { over = true; };
    const leave = () => { over = false; };
    const down = (event) => { if (media.matches || root.dataset.motion === "paused" || event.pointerType !== "mouse")
        return; dragging = true; lastX = event.clientX; velocity = 0; canvas.setPointerCapture(event.pointerId); };
    const up = () => { dragging = false; };
    const motionChange = () => { velocity = 0; cancelAnimationFrame(frame); frame = 0; schedule(); };
    const onLost = (event) => { event.preventDefault(); lost = true; cancelAnimationFrame(frame); frame = 0; delete host.dataset.particles; };
    const onRestore = () => { lost = false; setup(); resize(); };
    setup();
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; host.dataset.paused = String(!visible); schedule(); });
    io.observe(host);
    const visibilityChange = () => { host.dataset.paused = String(document.hidden || !visible); schedule(); };
    document.addEventListener("visibilitychange", visibilityChange);
    media.addEventListener("change", motionChange);
    root.addEventListener("txl-motion-change", motionChange);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerenter", enter);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestore);
    return () => {
        disposed = true;
        cancelAnimationFrame(frame);
        ro.disconnect();
        io.disconnect();
        disposeGL();
        delete host.dataset.particles;
        document.removeEventListener("visibilitychange", visibilityChange);
        media.removeEventListener("change", motionChange);
        root.removeEventListener("txl-motion-change", motionChange);
        canvas.removeEventListener("pointermove", move);
        canvas.removeEventListener("pointerenter", enter);
        canvas.removeEventListener("pointerleave", leave);
        canvas.removeEventListener("pointerdown", down);
        canvas.removeEventListener("pointerup", up);
        canvas.removeEventListener("pointercancel", up);
        canvas.removeEventListener("webglcontextlost", onLost);
        canvas.removeEventListener("webglcontextrestored", onRestore);
    };
})();

return dispose;
}
