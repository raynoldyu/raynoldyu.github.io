'use client';

import { motion, useMotionValueEvent, useSpring, useTransform, useVelocity } from 'framer-motion';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import styles from './hobbies.module.css';
import type { SceneProps } from './types';

const MAX_LIFT = 190;
const ANCHORS = [166, 181, 196, 211, 226, 240];
const BROTH_Y = 306;
const TIP = { x: 214, y: 300 };
const WISPS = [
	{ d: 'M 160 268 C 140 230, 182 204, 162 162 S 150 104, 170 72', delay: '0s' },
	{ d: 'M 205 262 C 188 222, 226 196, 206 150 S 196 92, 214 58', delay: '-1.2s' },
	{ d: 'M 250 268 C 234 230, 270 206, 252 166 S 242 110, 258 80', delay: '-2.4s' },
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function strand(i: number, lift: number, velocity: number) {
	const ax = ANCHORS[i];
	const tx = TIP.x - 4 + i * 1.6;
	const ty = TIP.y - lift;
	const h = BROTH_Y - ty;
	const slack = Math.max(0, 1 - lift / 120);
	const side = i % 2 === 0 ? -1 : 1;
	const wobble = clamp(-velocity * 0.045 * (0.6 + i * 0.14), -34, 34);
	const c1x = ax + side * 14 * slack + wobble * 0.5;
	const c2x = tx + side * (6 + 18 * slack) + wobble;
	return `M ${ax} ${BROTH_Y} C ${c1x.toFixed(1)} ${(BROTH_Y - h * 0.35).toFixed(1)}, ${c2x.toFixed(1)} ${(ty + h * 0.42).toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}`;
}

export default function NoodleScene({ hobby, still }: SceneProps) {
	const svgRef = useRef<SVGSVGElement>(null);
	const sticksRef = useRef<SVGGElement>(null);
	const shadows = useRef<(SVGPathElement | null)[]>([]);
	const lights = useRef<(SVGPathElement | null)[]>([]);
	const drag = useRef<{ y: number; from: number; scale: number } | null>(null);
	const release = useRef<ReturnType<typeof setTimeout>>(undefined);
	const [lifted, setLifted] = useState(false);

	const lift = useSpring(0, { stiffness: 240, damping: 9, mass: 1 });
	const velocity = useVelocity(lift);
	const sticksY = useTransform(lift, (v) => -v);
	const lean = useSpring(0, { stiffness: 60, damping: 14 });
	const steamOpacity = useTransform(lift, [0, MAX_LIFT], [0.7, 1]);

	const draw = (v: number) => {
		const width = 5 - Math.min(1, v / MAX_LIFT) * 2.2;
		const shown = v > 3 ? '1' : '0';
		for (let i = 0; i < ANCHORS.length; i++) {
			const d = strand(i, v, velocity.get());
			for (const [list, extra] of [
				[shadows, 1.6],
				[lights, 0],
			] as const) {
				const path = list.current[i];
				if (!path) continue;
				path.setAttribute('d', d);
				path.setAttribute('stroke-width', (width + extra).toFixed(2));
				path.setAttribute('opacity', shown);
			}
		}
	};

	useMotionValueEvent(lift, 'change', draw);
	useEffect(() => () => clearTimeout(release.current), []);

	useEffect(() => {
		const sticks = sticksRef.current;
		if (still || !sticks) return;
		const hold = (e: TouchEvent) => e.preventDefault();
		sticks.addEventListener('touchstart', hold, { passive: false });
		return () => sticks.removeEventListener('touchstart', hold);
	}, [still]);

	useEffect(() => {
		if (still) lift.jump(lifted ? MAX_LIFT * 0.8 : 0);
	}, [still, lifted, lift]);

	const settle = (target: number) => {
		clearTimeout(release.current);
		lift.set(clamp(target, 0, MAX_LIFT));
	};

	const onDown = (e: PointerEvent<SVGGElement>) => {
		if (still) return;
		const svg = svgRef.current;
		if (!svg) return;
		e.currentTarget.setPointerCapture(e.pointerId);
		drag.current = { y: e.clientY, from: lift.get(), scale: 480 / svg.getBoundingClientRect().height };
	};

	const onMove = (e: PointerEvent<SVGGElement>) => {
		const d = drag.current;
		if (d) settle(d.from + (d.y - e.clientY) * d.scale);
	};

	const onUp = () => {
		if (!drag.current) return;
		drag.current = null;
		settle(0);
	};

	const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			if (still) return setLifted((l) => !l);
			settle(MAX_LIFT * 0.85);
			release.current = setTimeout(() => lift.set(0), 700);
		} else if (!still && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
			e.preventDefault();
			settle(lift.get() + (e.key === 'ArrowUp' ? 32 : -32));
		} else if (!still && e.key === 'Escape') {
			settle(0);
		}
	};

	const onSceneMove = (e: PointerEvent<HTMLDivElement>) => {
		const svg = svgRef.current;
		if (still || e.pointerType !== 'mouse' || !svg) return;
		const rect = svg.getBoundingClientRect();
		lean.set(clamp((e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2), -1, 1) * 18);
	};

	return (
		<div
			className="absolute inset-0"
			onPointerMove={onSceneMove}
			onPointerLeave={() => lean.set(0)}
			style={{
				background:
					'repeating-linear-gradient(90deg, rgb(255 255 255 / 0.018) 0 2px, transparent 2px 9px, rgb(0 0 0 / 0.06) 9px 11px, transparent 11px 23px), linear-gradient(180deg, #150b06 0 64%, #2a160c 64% 64.4%, #23130b 64.4%, #1a0e08)',
			}}
		>
			<div className="absolute inset-x-0 bottom-2 top-[32%] md:inset-y-[6%] md:left-[44%] md:right-[4%]">
				<svg ref={svgRef} viewBox="0 0 400 480" preserveAspectRatio="xMidYMid meet" className="h-full w-full overflow-visible">
					<defs>
						<radialGradient id="noodle-broth" cx="0.45" cy="0.4" r="0.7">
							<stop offset="0" stopColor="#f3ac58" />
							<stop offset="0.6" stopColor="#c9692b" />
							<stop offset="1" stopColor="#8a3c16" />
						</radialGradient>
						<linearGradient id="noodle-bowl" x1="0" y1="0" x2="0" y2="1">
							<stop offset="0" stopColor="#f6ead8" />
							<stop offset="1" stopColor="#c2aa8c" />
						</linearGradient>
						<linearGradient id="noodle-stick" x1="0" y1="1" x2="1" y2="0">
							<stop offset="0" stopColor="#e0a565" />
							<stop offset="1" stopColor="#8d5a2c" />
						</linearGradient>
						<clipPath id="noodle-broth-clip">
							<ellipse cx="200" cy="306" rx="146" ry="30" />
						</clipPath>
						<clipPath id="noodle-body-clip">
							<path d="M 40 300 A 160 38 0 0 0 360 300 C 352 392, 280 444, 200 444 C 120 444, 48 392, 40 300 Z" />
						</clipPath>
						<filter id="noodle-blur" x="-50%" y="-20%" width="200%" height="140%">
							<feGaussianBlur stdDeviation="6" />
						</filter>
					</defs>

					<ellipse cx="200" cy="452" rx="150" ry="16" fill="#000" opacity="0.45" />
					<ellipse cx="200" cy="300" rx="160" ry="38" fill="#2a1209" />
					<ellipse cx="200" cy="306" rx="146" ry="30" fill="url(#noodle-broth)" />
					<g clipPath="url(#noodle-broth-clip)" fill="none" stroke="#f4d9a2" strokeWidth="4" strokeLinecap="round" opacity="0.9">
						<path d="M 90 300 q 12 -10 24 0 t 24 0 t 24 0 t 24 0" />
						<path d="M 150 318 q 12 -9 24 0 t 24 0 t 24 0 t 24 0 t 24 0" />
						<path d="M 200 296 q 11 -9 22 0 t 22 0 t 22 0" />
						<path d="M 120 326 q 10 -8 20 0 t 20 0 t 20 0" />
					</g>
					<path d="M 282 296 L 292 238 L 326 246 L 316 302 Z" fill="#14231a" />
					<path d="M 288 280 L 320 286" stroke="#24402d" strokeWidth="2" />
					<ellipse cx="118" cy="300" rx="28" ry="15" fill="#fbf6ea" />
					<ellipse cx="118" cy="299" rx="12" ry="8" fill="#f2a12a" />
					<ellipse cx="115" cy="297" rx="4" ry="2.5" fill="#ffd27a" />
					{[
						[170, 324],
						[256, 318],
						[230, 330],
						[150, 312],
					].map(([x, y]) => (
						<ellipse key={`${x}-${y}`} cx={x} cy={y} rx="6" ry="3.5" fill="none" stroke="#7fc66d" strokeWidth="2.5" />
					))}

					{ANCHORS.map((x, i) => (
						<g key={x}>
							<path
								ref={(el) => {
									shadows.current[i] = el;
								}}
								fill="none"
								stroke="#b9803f"
								strokeLinecap="round"
								opacity="0"
							/>
							<path
								ref={(el) => {
									lights.current[i] = el;
								}}
								fill="none"
								stroke="#f7e2b4"
								strokeLinecap="round"
								opacity="0"
							/>
						</g>
					))}

					<path d="M 40 300 A 160 38 0 0 0 360 300 C 352 392, 280 444, 200 444 C 120 444, 48 392, 40 300 Z" fill="url(#noodle-bowl)" />
					<g clipPath="url(#noodle-body-clip)" fill="none" stroke="#c2412d" strokeWidth="3">
						<path d="M 30 372 q 15 -12 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0 t 30 0" />
						<path d="M 30 384 L 380 384" strokeWidth="1.5" opacity="0.6" />
					</g>
					<ellipse cx="200" cy="300" rx="160" ry="38" fill="none" stroke="#fff4e2" strokeWidth="3" />

					<motion.g style={{ skewX: lean, opacity: steamOpacity, originY: 1 }} filter="url(#noodle-blur)">
						{WISPS.map(({ d, delay }) => (
							<path key={d} d={d} className={styles.wisp} style={{ animationDelay: delay }} fill="none" stroke="#fff" strokeOpacity="0.3" strokeWidth="12" strokeLinecap="round" />
						))}
					</motion.g>

					<motion.g
						ref={sticksRef}
						role="button"
						tabIndex={0}
						aria-label="Chopsticks. Drag up, or press Enter, to lift the noodles"
						aria-pressed={still ? lifted : undefined}
						data-cursor={hobby.cursor}
						className={styles.chopsticks}
						style={{ y: sticksY }}
						onPointerDown={onDown}
						onPointerMove={onMove}
						onPointerUp={onUp}
						onPointerCancel={onUp}
						onClick={() => still && setLifted((l) => !l)}
						onKeyDown={onKeyDown}
						onBlur={() => !still && settle(0)}
					>
						<path d="M 196 300 L 360 70 L 410 92 L 240 312 Z" fill="transparent" />
						<path className={styles.focusRing} d="M 196 300 L 360 70 L 410 92 L 240 312 Z" fill="none" stroke="#ffb46b" strokeWidth="2" strokeDasharray="4 5" />
						<path d="M 209 294 L 366 92 L 374 98 L 213 297 Z" fill="url(#noodle-stick)" />
						<path d="M 219 300 L 384 104 L 391 111 L 222 303 Z" fill="url(#noodle-stick)" />
						<path d="M 343 122 L 364 96 L 372 102 L 351 128 Z M 360 134 L 382 108 L 389 115 L 367 140 Z" fill="#5b3418" />
					</motion.g>
				</svg>
			</div>
		</div>
	);
}
