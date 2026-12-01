'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ShaderMaterial, Vector3 } from 'three';
import type { GradientOrbProps } from './gradient-orb';

type CanvasProps = Omit<GradientOrbProps, 'className'> & {
  running: boolean;
  reduced: boolean;
  onReady: () => void;
  onFailure: () => void;
};

// Shader artwork from the user's GradientOrb component. The existing
// ElevenLabs conversation supplies its meter; this component never opens a mic.
const vertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * GLSL fragment shader: renders a glowing orb with three noise-mixed colors,
 * hue rotation, breathing pulse, and constant rotation.
 */
const fragmentShader = /* glsl */ `
  precision highp float;

  uniform float iTime;
  uniform vec3 iResolution;
  uniform float hue;
  uniform float rot;
  uniform float noiseScale;
  uniform float innerRadius;
  uniform float voiceLevel;

  varying vec2 vUv;

  // --- YIQ color space hue rotation ---

  vec3 rgb2yiq(vec3 c) {
    return vec3(
      dot(c, vec3(0.299, 0.587, 0.114)),
      dot(c, vec3(0.596, -0.274, -0.322)),
      dot(c, vec3(0.211, -0.523, 0.312))
    );
  }

  vec3 yiq2rgb(vec3 c) {
    return vec3(
      c.x + 0.956 * c.y + 0.621 * c.z,
      c.x - 0.272 * c.y - 0.647 * c.z,
      c.x - 1.106 * c.y + 1.703 * c.z
    );
  }

  vec3 adjustHue(vec3 color, float hueDeg) {
    float hueRad = radians(hueDeg);
    vec3 yiq = rgb2yiq(color);
    float cosA = cos(hueRad);
    float sinA = sin(hueRad);
    yiq.yz = vec2(yiq.y * cosA - yiq.z * sinA, yiq.y * sinA + yiq.z * cosA);
    return yiq2rgb(yiq);
  }

  // --- 3D simplex noise (hash-based) ---

  vec3 hash33(vec3 p3) {
    p3 = fract(p3 * vec3(0.1031, 0.11369, 0.13787));
    p3 += dot(p3, p3.yxz + 19.19);
    return -1.0 + 2.0 * fract(vec3(p3.x + p3.y, p3.x + p3.z, p3.y + p3.z) * p3.zyx);
  }

  float snoise3(vec3 p) {
    const float K1 = 0.333333333;
    const float K2 = 0.166666667;
    vec3 i = floor(p + (p.x + p.y + p.z) * K1);
    vec3 d0 = p - (i - (i.x + i.y + i.z) * K2);
    vec3 e = step(vec3(0.0), d0 - d0.yzx);
    vec3 i1 = e * (1.0 - e.zxy);
    vec3 i2 = 1.0 - e.zxy * (1.0 - e);
    vec3 d1 = d0 - (i1 - K2);
    vec3 d2 = d0 - (i2 - K1);
    vec3 d3 = d0 - 0.5;
    vec4 h = max(0.6 - vec4(dot(d0, d0), dot(d1, d1), dot(d2, d2), dot(d3, d3)), 0.0);
    vec4 n = h * h * h * h * vec4(
      dot(d0, hash33(i)),
      dot(d1, hash33(i + i1)),
      dot(d2, hash33(i + i2)),
      dot(d3, hash33(i + 1.0))
    );
    return dot(vec4(31.316), n);
  }

  // --- Orb rendering ---

  vec4 extractAlpha(vec3 colorIn) {
    float a = max(max(colorIn.r, colorIn.g), colorIn.b);
    return vec4(colorIn.rgb / (a + 1e-5), a);
  }

  const vec3 baseColor0 = vec3(0.239, 0.353, 1.0);   // blue
  const vec3 baseColor1 = vec3(0.616, 0.0, 1.0);     // purple
  const vec3 baseColor2 = vec3(1.0, 0.373, 0.122);   // orange
  const vec3 baseColor3 = vec3(0.0, 0.0, 0.0);       // black

  float light1(float intensity, float attenuation, float dist) {
    return intensity / (1.0 + dist * attenuation);
  }

  float light2(float intensity, float attenuation, float dist) {
    return intensity / (1.0 + dist * dist * attenuation);
  }

  vec4 draw(vec2 uv) {
    vec3 color0 = adjustHue(baseColor0, hue);
    vec3 color1 = adjustHue(baseColor1, hue);
    vec3 color2 = adjustHue(baseColor2, hue);
    vec3 color3 = adjustHue(baseColor3, hue);

    float len = length(uv);
    float invLen = len > 0.0 ? 1.0 / len : 0.0;

    float pulse = sin(iTime * 1.5) * 0.02 + voiceLevel * 0.07;

    float n0 = snoise3(vec3(uv * noiseScale, iTime * 0.5)) * 0.5 + 0.5;

    float r0 = mix(mix(innerRadius + pulse, 1.0, 0.4), mix(innerRadius + pulse, 1.0, 0.6), n0);

    float d0 = distance(uv, (r0 * invLen) * uv);
    float v0 = light1(1.0, 10.0, d0);
    v0 *= (1.0 - smoothstep(r0, r0 * 1.05, len));
    float cl = cos(atan(uv.y, uv.x) + iTime * 2.0) * 0.5 + 0.5;

    float a = iTime * -1.0;
    vec2 pos = vec2(cos(a), sin(a)) * r0;
    float d = distance(uv, pos);
    float v1 = light2(1.5, 5.0, d);
    v1 *= light1(1.0, 50.0, d0);

    float v2 = (1.0 - smoothstep(mix(innerRadius, 1.0, n0 * 0.5), 1.0, len));
    float v3 = smoothstep(innerRadius, mix(innerRadius, 1.0, 0.5), len);

    vec3 col = mix(color1, color2, cl);
    col = mix(col, color0, n0);
    col = mix(color3, col, v0);
    col = (col + v1) * v2 * v3;
    col = clamp(col, 0.0, 1.0);

    return extractAlpha(col);
  }

  void main() {
    vec2 center = iResolution.xy * 0.5;
    float size = min(iResolution.x, iResolution.y);
    vec2 uv = (vUv * iResolution.xy - center) / size * 2.0;

    float s = sin(rot);
    float c = cos(rot);
    uv = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y);

    vec4 col = draw(uv);
    gl_FragColor = vec4(col.rgb * col.a, col.a);
  }
`;


const positions = new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]);
const uvs = new Float32Array([0, 0, 2, 0, 0, 2]);

function GradientScene({ config, active, getLevel, running, reduced, onReady, onFailure }: CanvasProps) {
  const material = useRef<ShaderMaterial>(null);
  const elapsed = useRef(3);
  const rotation = useRef(0);
  const level = useRef(0);
  const { gl, invalidate } = useThree();
  const uniforms = useMemo(() => ({
    iTime: { value: 3 },
    iResolution: { value: new Vector3(1, 1, 1) },
    hue: { value: 0 },
    rot: { value: 0 },
    noiseScale: { value: .65 },
    innerRadius: { value: .1 },
    voiceLevel: { value: 0 },
  }), []);

  useEffect(() => {
    const canvas = gl.domElement;
    // Show the fallback if the GPU context is lost, while Alex remains usable.
    const lost = (event: Event) => { event.preventDefault(); onFailure(); };
    canvas.addEventListener('webglcontextlost', lost);
    onReady();
    return () => canvas.removeEventListener('webglcontextlost', lost);
  }, [gl, onReady, onFailure]);

  useEffect(() => { invalidate(); }, [invalidate, config, running, reduced, active]);

  useFrame((state, delta) => {
    if (!material.current) return;
    const dt = running ? Math.min(delta, .05) : 0;
    const sampled = active && !reduced ? getLevel?.() ?? 0 : 0;
    const target = Number.isFinite(sampled) ? Math.max(0, Math.min(1, sampled)) : 0;
    level.current += (target - level.current) * (1 - Math.exp(-dt * 10));
    elapsed.current += dt;
    rotation.current += dt * ((config?.rotationSpeed ?? .3) + level.current * .6);
    const u = material.current.uniforms;
    u.iTime.value = reduced ? 3 : elapsed.current;
    u.rot.value = reduced ? 0 : rotation.current;
    u.voiceLevel.value = reduced ? 0 : level.current;
    u.hue.value = config?.hue ?? 0;
    u.noiseScale.value = config?.noiseScale ?? .65;
    u.innerRadius.value = Math.max(.01, Math.min(.9, config?.innerRadius ?? .1));
    u.iResolution.value.set(state.size.width * state.viewport.dpr, state.size.height * state.viewport.dpr, 1);
  });

  return (
    <mesh frustumCulled={false}>
      {/* Declarative geometry and material are disposed by R3F on unmount. */}
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-uv" args={[uvs, 2]} />
      </bufferGeometry>
      <shaderMaterial ref={material} vertexShader={vertexShader} fragmentShader={fragmentShader}
        uniforms={uniforms} transparent premultipliedAlpha depthWrite={false} depthTest={false} />
    </mesh>
  );
}

export default function GradientOrbCanvas(props: CanvasProps) {
  return (
    <Canvas dpr={[1, 1.5]} frameloop={props.running ? 'always' : 'demand'}
      gl={{ antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' }}
      fallback={<span className="gradient-orb-fallback" />} flat>
      <GradientScene {...props} />
    </Canvas>
  );
}
