'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

const VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform vec3 uAccent;
uniform vec3 uRipples[6];

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * snoise(p);
    p = rot * p * 1.9;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
  vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);
  float t = uTime * 0.03;

  vec2 warp = vec2(0.0);
  float ring = 0.0;
  float line = 0.0;
  for (int i = 0; i < 6; i++) {
    vec3 rp = uRipples[i];
    float age = uTime - rp.z;
    if (age < 0.0 || age > 3.5) continue;
    vec2 dv = p - (rp.xy - 0.5) * vec2(aspect, 1.0);
    float d = length(dv);
    float fade = 1.0 - age / 3.5;
    fade *= fade;
    float band = exp(-pow((d - age * 0.45) * 8.0, 2.0)) * fade;
    warp += dv / (d + 0.001) * band * 0.14;
    ring += band / (1.0 + d * 2.5);
    line += exp(-pow((d - age * 0.45) * 34.0, 2.0)) * fade / (1.0 + d * 1.5);
  }
  p += warp;

  vec2 drift = p * vec2(0.55, 0.8) + m * 0.05;
  vec2 q = vec2(fbm(drift + vec2(0.0, t)), fbm(drift + vec2(5.2, -t * 0.8)));
  vec2 r = vec2(
    fbm(drift + 1.1 * q + vec2(1.7, 9.2) + t * 1.3),
    fbm(drift + 1.1 * q + vec2(8.3, 2.8) - t)
  );
  float f = fbm(drift * 0.9 + 1.3 * r) * 0.5 + 0.5;
  float rays = 0.8 + 0.2 * snoise(vec2(p.x * 5.0 + r.x * 3.0, t * 2.0));

  float curtain = smoothstep(-0.2, 0.55, p.y + 0.22 * r.x);
  vec2 anchor = vec2(0.35 * aspect, 0.42);
  float pool = exp(-1.6 * length((p - anchor) * vec2(0.7, 1.0)));
  float field = smoothstep(0.42, 1.0, f) * curtain * (0.25 + 0.75 * pool) * rays;
  float glow = exp(-3.2 * length(p - m)) * 0.1;
  float intensity = field * (0.9 + ring * 1.2) + glow + ring * 0.16;

  vec3 ink = vec3(0.035, 0.035, 0.043);
  vec3 col = ink;
  col += uAccent * 0.35 * smoothstep(0.0, 0.55, intensity) * 0.55;
  col += uAccent * pow(intensity, 1.5) * 0.42;
  col += vec3(1.0, 0.88, 0.78) * pow(intensity, 3.5) * 0.18;

  col = mix(ink, col, smoothstep(0.0, 0.55, uv.y));
  float vig = smoothstep(1.35, 0.25, length(p * vec2(0.75, 1.0)));
  col = mix(ink, col, vig);
  col += (uAccent * 0.5 + vec3(0.1)) * line * 0.5;

  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  col += (n - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;

const RENDER_SCALE = 0.5;
export const MAX_RIPPLES = 6;

export type Ripple = { u: number; v: number; at: number };

function readAccent(): [number, number, number] {
	const raw = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().split(/\s+/).map(Number);
	const [r = 255, g = 128, b = 74] = raw.length === 3 && raw.every(Number.isFinite) ? raw : [];
	return [r / 255, g / 255, b / 255];
}

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
	const shader = gl.createShader(type);
	if (!shader) return null;
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
	gl.deleteShader(shader);
	return null;
}

function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
	const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
	const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
	if (!vs || !fs) return null;
	const program = gl.createProgram();
	if (!program) return null;
	gl.attachShader(program, vs);
	gl.attachShader(program, fs);
	gl.linkProgram(program);
	return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

export default function ShaderBackground({ className, ripples }: { className?: string; ripples: RefObject<Ripple[]> }) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const [running, setRunning] = useState(false);

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

		const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
		const program = gl && createProgram(gl);
		if (!gl || !program) return;

		gl.useProgram(program);
		const buffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		const aPos = gl.getAttribLocation(program, 'aPos');
		gl.enableVertexAttribArray(aPos);
		gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

		const uRes = gl.getUniformLocation(program, 'uRes');
		const uTime = gl.getUniformLocation(program, 'uTime');
		const uMouse = gl.getUniformLocation(program, 'uMouse');
		const uRipples = gl.getUniformLocation(program, 'uRipples');
		const rippleData = new Float32Array(MAX_RIPPLES * 3);
		gl.uniform3fv(gl.getUniformLocation(program, 'uAccent'), readAccent());

		const resize = () => {
			const scale = Math.min(window.devicePixelRatio, 2) * RENDER_SCALE;
			canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
			canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.uniform2f(uRes, canvas.width, canvas.height);
		};
		resize();
		const resizeObserver = new ResizeObserver(resize);
		resizeObserver.observe(canvas);

		const mouse = { x: 0.72, y: 0.7, tx: 0.72, ty: 0.7 };
		const onPointerMove = (e: PointerEvent) => {
			const rect = canvas.getBoundingClientRect();
			mouse.tx = (e.clientX - rect.left) / rect.width;
			mouse.ty = 1 - (e.clientY - rect.top) / rect.height;
		};
		window.addEventListener('pointermove', onPointerMove, { passive: true });

		let visible = true;
		let lost = false;
		let frame = 0;
		const wake = () => {
			if (!frame && !lost && visible && !document.hidden) frame = requestAnimationFrame(draw);
		};
		const intersection = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			wake();
		});
		intersection.observe(canvas);
		document.addEventListener('visibilitychange', wake);

		const start = performance.now() - 40_000;
		let shown = false;
		const draw = (now: number) => {
			frame = 0;
			if (!visible || document.hidden) return;
			frame = requestAnimationFrame(draw);
			mouse.x += (mouse.tx - mouse.x) * 0.035;
			mouse.y += (mouse.ty - mouse.y) * 0.035;
			gl.uniform1f(uTime, (now - start) / 1000);
			gl.uniform2f(uMouse, mouse.x, mouse.y);
			const list = ripples.current ?? [];
			for (let i = 0; i < MAX_RIPPLES; i++) {
				const ripple = list[list.length - 1 - i];
				rippleData[i * 3] = ripple?.u ?? 0;
				rippleData[i * 3 + 1] = ripple ? 1 - ripple.v : 0;
				rippleData[i * 3 + 2] = ripple ? (ripple.at - start) / 1000 : -100;
			}
			gl.uniform3fv(uRipples, rippleData);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			if (!shown) {
				shown = true;
				setRunning(true);
			}
		};
		wake();

		const onLost = (e: Event) => {
			e.preventDefault();
			lost = true;
			cancelAnimationFrame(frame);
			setRunning(false);
		};
		canvas.addEventListener('webglcontextlost', onLost);

		return () => {
			cancelAnimationFrame(frame);
			resizeObserver.disconnect();
			intersection.disconnect();
			document.removeEventListener('visibilitychange', wake);
			window.removeEventListener('pointermove', onPointerMove);
			canvas.removeEventListener('webglcontextlost', onLost);
		};
	}, [ripples]);

	return (
		<canvas
			ref={canvasRef}
			aria-hidden
			data-shader={running ? 'running' : 'fallback'}
			className={`${className ?? ''} h-full w-full transition-opacity duration-[1600ms] ease-out ${running ? 'opacity-100' : 'opacity-0'}`}
		/>
	);
}
