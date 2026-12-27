'use client';

import { cancelFrame, frame } from 'framer-motion';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { scenes, type ScenePalette } from '../../scenes';
import { prefersReducedMotion } from '../hooks';
import { createShader, PALETTE_SIZE } from '../ShaderBackground';
import { MAX_RIPPLES, ripples } from './ripples';
import { trackScenes } from './trackScenes';

const PALETTE_TAU_MS = 800 / 3;
const MOUSE_TAU_MS = 470;

function pack({ base, accent, glow, blend, intensity }: ScenePalette): Float32Array {
	const out = new Float32Array(PALETTE_SIZE);
	out.set([...base, ...accent, ...glow].map((c) => c / 255));
	out[9] = blend;
	out[10] = intensity;
	return out;
}

function fallbackVars({ base, accent, intensity }: ScenePalette): Record<string, string> {
	const light = (alpha: number) => `rgb(${accent.join(' ')} / ${(alpha * intensity).toFixed(3)})`;
	return { '--amb-base': `rgb(${base.join(' ')})`, '--amb-hi': light(0.26), '--amb-mid': light(0.12), '--amb-low': light(0.05) };
}

const HERO_VARS = fallbackVars(scenes.hero) as CSSProperties;

export default function AmbientLayer() {
	const fallbackRef = useRef<HTMLDivElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const [running, setRunning] = useState(false);

	useEffect(() => {
		const fallback = fallbackRef.current;
		const canvas = canvasRef.current;
		if (!fallback || !canvas) return;
		const root = document.documentElement;
		const shader = prefersReducedMotion() ? null : createShader(canvas);
		const palette = pack(scenes.hero);
		let target = pack(scenes.hero);
		let settled = false;

		const stopTracking = trackScenes((id) => {
			root.dataset.activeScene = id;
			for (const [name, value] of Object.entries(fallbackVars(scenes[id]))) fallback.style.setProperty(name, value);
			target = pack(scenes[id]);
			if (settled) return;
			settled = true;
			palette.set(target);
			getComputedStyle(fallback).getPropertyValue('--amb-base');
			fallback.dataset.fade = '';
		});

		if (!shader) {
			return () => {
				stopTracking();
				delete root.dataset.activeScene;
			};
		}

		const renderScale = window.matchMedia('(pointer: coarse)').matches ? 0.35 : 0.5;
		const size = { width: 1, height: 1 };
		const resize = () => {
			size.width = canvas.clientWidth || 1;
			size.height = canvas.clientHeight || 1;
			const scale = Math.min(window.devicePixelRatio, 2) * renderScale;
			shader.resize(size.width * scale, size.height * scale);
		};
		resize();
		const resizeObserver = new ResizeObserver(resize);
		resizeObserver.observe(canvas);

		const mouse = { x: 0.72, y: 0.7, tx: 0.72, ty: 0.7 };
		const onPointerMove = (e: PointerEvent) => {
			mouse.tx = e.clientX / size.width;
			mouse.ty = 1 - e.clientY / size.height;
		};
		window.addEventListener('pointermove', onPointerMove, { passive: true });

		const rippleData = new Float32Array(MAX_RIPPLES * 3);
		const start = performance.now() - 40_000;
		let shown = false;
		let lost = false;

		const draw = ({ delta, timestamp }: { delta: number; timestamp: number }) => {
			const k = 1 - Math.exp(-delta / PALETTE_TAU_MS);
			for (let i = 0; i < PALETTE_SIZE; i++) palette[i] += (target[i] - palette[i]) * k;
			const follow = 1 - Math.exp(-delta / MOUSE_TAU_MS);
			mouse.x += (mouse.tx - mouse.x) * follow;
			mouse.y += (mouse.ty - mouse.y) * follow;
			for (let i = 0; i < MAX_RIPPLES; i++) {
				const ripple = ripples[ripples.length - 1 - i];
				rippleData[i * 3] = ripple ? ripple.x / size.width : 0;
				rippleData[i * 3 + 1] = ripple ? 1 - ripple.y / size.height : 0;
				rippleData[i * 3 + 2] = ripple ? (ripple.at - start) / 1000 : -100;
			}
			shader.render({ time: (timestamp - start) / 1000, mouse, scroll: window.scrollY / size.height, palette, ripples: rippleData });
			if (shown) return;
			shown = true;
			setRunning(true);
		};

		const wake = () => {
			if (lost || document.hidden) cancelFrame(draw);
			else frame.render(draw, true);
		};
		const onLost = (e: Event) => {
			e.preventDefault();
			lost = true;
			cancelFrame(draw);
			setRunning(false);
		};
		wake();
		document.addEventListener('visibilitychange', wake);
		canvas.addEventListener('webglcontextlost', onLost);

		return () => {
			cancelFrame(draw);
			stopTracking();
			resizeObserver.disconnect();
			document.removeEventListener('visibilitychange', wake);
			window.removeEventListener('pointermove', onPointerMove);
			canvas.removeEventListener('webglcontextlost', onLost);
			delete root.dataset.activeScene;
		};
	}, []);

	return (
		<div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[100lvh]">
			<div ref={fallbackRef} className="ambient-fallback absolute inset-0" style={HERO_VARS} />
			<canvas
				ref={canvasRef}
				data-shader={running ? 'running' : 'fallback'}
				className={`absolute inset-0 h-full w-full transition-opacity duration-[1600ms] ease-out ${running ? 'opacity-100' : 'opacity-0'}`}
			/>
		</div>
	);
}
