'use client';

import { motion } from 'framer-motion';
import { useEffect, useRef, type RefObject } from 'react';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const STIFFNESS = 170;
const DAMPING = 15;
const STAGGER = 0.045;

type Word = { text: string; className?: string };

type Body = { el: HTMLSpanElement; cx: number; cy: number; x: number; y: number; s: number; vx: number; vy: number; vs: number };

type Pointer = { x: number; y: number; active: boolean };

function step(value: number, velocity: number, target: number, dt: number): [number, number] {
	const next = velocity + ((target - value) * STIFFNESS - velocity * DAMPING) * dt;
	return [value + next * dt, next];
}

export default function InteractiveName({
	words,
	delay,
	area,
	interactive,
}: {
	words: readonly Word[];
	delay: number;
	area: RefObject<HTMLElement | null>;
	interactive: boolean;
}) {
	const rootRef = useRef<HTMLSpanElement>(null);

	useEffect(() => {
		const root = rootRef.current;
		const zone = area.current;
		if (!interactive || !root || !zone) return;

		const bodies: Body[] = Array.from(root.querySelectorAll<HTMLSpanElement>('[data-letter]'), (el) => ({
			el,
			cx: 0,
			cy: 0,
			x: 0,
			y: 0,
			s: 0,
			vx: 0,
			vy: 0,
			vs: 0,
		}));
		const pointer: Pointer = { x: 0, y: 0, active: false };
		const wave = { at: -Infinity, x: 0 };
		let fontSize = 100;

		const measure = () => {
			const base = root.getBoundingClientRect();
			fontSize = parseFloat(getComputedStyle(root).fontSize) || fontSize;
			for (const b of bodies) {
				const r = b.el.getBoundingClientRect();
				b.cx = r.left - base.left + r.width / 2 - b.x;
				b.cy = r.top - base.top + r.height / 2 - b.y;
			}
		};

		let frame = 0;
		let last = 0;
		const tick = (now: number) => {
			const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
			last = now;
			const radius = fontSize * 1.25;
			let moving = pointer.active;
			for (const b of bodies) {
				let tx = 0;
				let ty = 0;
				let ts = 0;
				if (pointer.active) {
					const dx = b.cx - pointer.x;
					const dy = b.cy - pointer.y;
					const d = Math.hypot(dx, dy) || 1;
					const f = Math.max(0, 1 - d / radius);
					const e = f * f * (3 - 2 * f);
					tx = (dx / d) * e * fontSize * 0.13;
					ty = (dy / d) * e * fontSize * 0.11;
					ts = (-dx / d) * e * 12;
				}
				const phase = (now - wave.at - (Math.abs(b.cx - wave.x) / fontSize) * 80) / 520;
				if (phase > 0 && phase < 1) {
					ty -= Math.sin(phase * Math.PI) * fontSize * 0.1;
					moving = true;
				}
				[b.x, b.vx] = step(b.x, b.vx, tx, dt);
				[b.y, b.vy] = step(b.y, b.vy, ty, dt);
				[b.s, b.vs] = step(b.s, b.vs, ts, dt);
				if (Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vs) > 0.05 || Math.abs(b.x) + Math.abs(b.y) + Math.abs(b.s) > 0.05) moving = true;
				b.el.style.transform = `translate3d(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px, 0) skewX(${b.s.toFixed(2)}deg)`;
			}
			frame = moving ? requestAnimationFrame(tick) : 0;
		};
		const kick = () => {
			if (frame) return;
			last = performance.now();
			frame = requestAnimationFrame(tick);
		};

		const toLocal = (e: PointerEvent) => {
			const base = root.getBoundingClientRect();
			return { x: e.clientX - base.left, y: e.clientY - base.top };
		};
		const onMove = (e: PointerEvent) => {
			if (e.pointerType === 'touch') return;
			Object.assign(pointer, toLocal(e), { active: true });
			kick();
		};
		const onLeave = () => {
			pointer.active = false;
			kick();
		};
		const onDown = (e: PointerEvent) => {
			wave.at = performance.now();
			wave.x = toLocal(e).x;
			kick();
		};

		measure();
		const resize = new ResizeObserver(measure);
		resize.observe(root);
		document.fonts?.ready.then(measure);
		zone.addEventListener('pointermove', onMove, { passive: true });
		zone.addEventListener('pointerleave', onLeave);
		zone.addEventListener('pointerdown', onDown);
		return () => {
			cancelAnimationFrame(frame);
			resize.disconnect();
			zone.removeEventListener('pointermove', onMove);
			zone.removeEventListener('pointerleave', onLeave);
			zone.removeEventListener('pointerdown', onDown);
			for (const b of bodies) b.el.style.transform = '';
		};
	}, [area, interactive]);

	let index = 0;
	return (
		<span ref={rootRef} aria-hidden className="block">
			{words.map((word, w) => (
				<span key={word.text}>
					{w > 0 && ' '}
					<span className={`inline-block whitespace-nowrap ${word.className ?? ''}`}>
						{Array.from(word.text).map((char, i) => {
							const order = index++;
							return (
								<span key={i} data-letter className="inline-block origin-bottom will-change-transform">
									<motion.span
										className="inline-block"
										initial={{ opacity: 0, y: '0.32em', filter: 'blur(14px)' }}
										animate={{ opacity: 1, y: '0em', filter: 'blur(0px)' }}
										transition={{ duration: 1.1, delay: delay + order * STAGGER, ease: EASE_OUT }}
									>
										{char}
									</motion.span>
								</span>
							);
						})}
					</span>
				</span>
			))}
		</span>
	);
}
