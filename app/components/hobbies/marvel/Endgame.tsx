'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useMediaQuery } from '../../hooks';
import { useCanvas } from '../useCanvas';
import styles from './endgame.module.css';
import { Stone, StoneDefs, type StoneName } from './stones';
import type { ChapterArtProps } from './types';

const SERIF = "Georgia, 'Times New Roman', serif";
const KNUCKLE = 240;
const SURGE_MS = 2600;

const RED = { hi: '#ff6a5c', mid: '#c8141f', deep: '#64050b', edge: '#2a0204' };
const TRIM = '#e3b552';

// Back of Tony's right hand: thumb on the left, pinky on the right. Same stone sockets as Thanos's gauntlet.
const FINGERS: readonly { cx: number; w: number; top: number; angle: number; stone: StoneName }[] = [
	{ cx: 90, w: 50, top: 68, angle: -7, stone: 'power' },
	{ cx: 141, w: 54, top: 38, angle: -1.5, stone: 'space' },
	{ cx: 191, w: 50, top: 64, angle: 3.5, stone: 'reality' },
	{ cx: 238, w: 44, top: 122, angle: 10, stone: 'soul' },
];

function NanoFinger({ cx, w, top, base, segments, stone }: { cx: number; w: number; top: number; base: number; segments: 2 | 3; stone?: StoneName }) {
	const length = base - top;
	const joints = (segments === 3 ? [0.4, 0.69] : [0.54]).map((f) => base - length * f);
	const bounds = [top, ...[...joints].reverse(), base];
	const widths = segments === 3 ? [0.8, 0.9, 1] : [0.86, 1];
	const plates = bounds.slice(0, -1).map((y0, i) => ({ y0, y1: bounds[i + 1], hw: (w * widths[i]) / 2 }));
	const proximal = plates[plates.length - 1];
	return (
		<g>
			{/* silver under-structure shows at the joints */}
			<rect x={cx - w * 0.36} y={top + 10} width={w * 0.72} height={base - top - 6} rx={6} fill="url(#eg-steel-cyl)" />
			{plates.map(({ y0, y1, hw }, i) => {
				const d =
					i === 0
						? `M ${cx - hw} ${y1 - 4} L ${cx - hw} ${y0 + hw * 0.8} Q ${cx - hw} ${y0} ${cx} ${y0 - 4} Q ${cx + hw} ${y0} ${cx + hw} ${y0 + hw * 0.8} L ${cx + hw} ${y1 - 4} Z`
						: `M ${cx - hw} ${y1 - 4} L ${cx - hw * 0.96} ${y0 + 8} L ${cx - hw * 0.5} ${y0 + 3} L ${cx + hw * 0.5} ${y0 + 3} L ${cx + hw * 0.96} ${y0 + 8} L ${cx + hw} ${y1 - 4} Z`;
				return (
					<g key={i}>
						<path d={d} fill="url(#eg-red-cyl)" stroke={RED.edge} strokeWidth="1.2" />
						<path d={`M ${cx - hw * 0.62} ${y0 + 12} L ${cx - hw * 0.62} ${y1 - 10}`} stroke={TRIM} strokeWidth="2" strokeLinecap="round" opacity="0.9" />
						<path d={`M ${cx + hw * 0.62} ${y0 + 12} L ${cx + hw * 0.62} ${y1 - 10}`} stroke="#3a0105" strokeWidth="1.4" strokeLinecap="round" />
					</g>
				);
			})}
			<path d={`M ${cx - w * 0.22} ${top + w * 0.45} L ${cx - w * 0.22} ${base - 14}`} stroke="#fff" strokeOpacity="0.4" strokeWidth="2.6" strokeLinecap="round" />
			{stone && <Stone cx={cx} cy={(proximal.y0 + proximal.y1) / 2 + 4} rx={w * 0.22} ry={w * 0.2} name={stone} prefix="eg" setting="url(#eg-steel)" flareClass={styles.flare} />}
		</g>
	);
}

// The thenar plate covers the thumb's base, so the Time Stone is painted after it in the thumb's rotated frame.
const THUMB = 'rotate(-38 58 398)';

const PLATE = 'M 48 236 Q 160 220 272 236 C 278 306, 266 390, 240 438 L 84 438 C 54 386, 42 300, 48 236 Z';
const ARM = 'M 84 446 L 240 446 C 248 510, 254 570, 258 646 L 66 646 C 70 570, 76 510, 84 446 Z';
const HEX = Array.from({ length: 6 }, (_, i) => {
	const a = (Math.PI / 3) * i + Math.PI / 6;
	return `${(160 + Math.cos(a) * 52).toFixed(1)} ${(338 + Math.sin(a) * 58).toFixed(1)}`;
}).join(' L ');

function NanoGauntlet() {
	return (
		<g>
			<g mask="url(#eg-arm-fade)">
				<path d={ARM} fill="url(#eg-red-plate)" stroke={RED.edge} strokeWidth="1.2" />
				<path d={ARM} fill="url(#eg-side)" />
				<path d="M 96 452 C 92 520, 88 580, 86 640" stroke={TRIM} strokeWidth="6" fill="none" />
				<path d="M 228 452 C 232 520, 236 580, 238 640" stroke={TRIM} strokeWidth="6" fill="none" />
				<path d="M 150 452 L 146 640 M 174 452 L 178 640" stroke="#b9bec6" strokeWidth="3" />
				<path d="M 110 500 L 212 500 M 106 560 L 218 560" stroke={RED.edge} strokeWidth="1.6" />
				<g className={styles.veins} fill="none" stroke="#fff3c8" strokeWidth="2.2" strokeLinecap="round" opacity="0">
					<path d="M 160 440 L 152 486 L 166 520 L 150 570 L 162 640" />
					<path d="M 120 446 L 116 500 L 128 540 L 110 600" />
					<path d="M 204 446 L 210 492 L 196 540 L 214 604" />
				</g>
				<g clipPath="url(#eg-arm-clip)">
					<rect className={styles.surge} x="30" y="-220" width="260" height="220" fill="url(#eg-surge)" opacity="0" />
				</g>
			</g>
			<rect x="70" y="428" width="184" height="24" rx="6" fill="url(#eg-steel)" stroke="#2b2f35" strokeWidth="1.2" />
			<rect x="74" y="438" width="176" height="4" fill={TRIM} />

			<g className={styles.thumb}>
				<g transform={THUMB}>
					<NanoFinger cx={58} w={56} top={238} base={398} segments={2} />
				</g>
			</g>
			<path d="M 70 292 C 36 300, 18 338, 22 374 C 26 404, 44 426, 72 436 Z" fill="url(#eg-red-plate)" stroke={RED.edge} strokeWidth="1.2" />
			<path d="M 52 320 C 34 336, 32 372, 48 402" stroke={TRIM} strokeWidth="2.4" fill="none" />
			<g className={styles.thumb}>
				<g transform={THUMB}>
					<Stone cx={58} cy={330} rx={12.5} ry={11.5} name="time" prefix="eg" setting="url(#eg-steel)" flareClass={styles.flare} />
				</g>
			</g>

			<path d={PLATE} fill="url(#eg-red-plate)" stroke={RED.edge} strokeWidth="1.4" />
			<path d={PLATE} fill="url(#eg-hex)" opacity="0.5" />
			<path d={PLATE} fill="url(#eg-side)" />
			<path d={PLATE} fill="url(#eg-sheen)" />
			<path d={PLATE} className={styles.charge} fill="#fff2c8" opacity="0" />
			<path d="M 62 262 C 58 316, 66 382, 92 428 M 258 262 C 262 316, 254 382, 228 428" stroke={TRIM} strokeWidth="3" fill="none" />
			{/* silver hex frame around the Mind Stone */}
			<path d={`M ${HEX} Z`} fill="url(#eg-steel)" stroke="#2b2f35" strokeWidth="1.6" />
			<path d={`M ${HEX} Z`} fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1" transform="translate(160 338) scale(0.86) translate(-160 -338)" />
			{FINGERS.map(({ cx }) => (
				<path key={cx} d={`M ${cx} 262 L ${160 + (cx - 160) * 0.5} 296`} stroke="#b9bec6" strokeWidth="5" strokeLinecap="round" />
			))}
			<Stone cx={160} cy={338} rx={25} ry={31} name="mind" prefix="eg" setting="url(#eg-steel)" flareClass={styles.flare} />

			{FINGERS.map(({ cx, w, top, angle, stone }) => (
				<g key={cx} transform={`rotate(${angle} ${cx} ${KNUCKLE})`}>
					<NanoFinger cx={cx} w={w} top={top} base={KNUCKLE + 10} segments={3} stone={stone} />
				</g>
			))}
			{FINGERS.map(({ cx, w }) => (
				<g key={cx}>
					<path d={`M ${cx - w * 0.55} ${KNUCKLE + 4} L ${cx - w * 0.4} ${KNUCKLE - 6} L ${cx + w * 0.4} ${KNUCKLE - 6} L ${cx + w * 0.55} ${KNUCKLE + 4} L ${cx + w * 0.4} ${KNUCKLE + 16} L ${cx - w * 0.4} ${KNUCKLE + 16} Z`} fill="url(#eg-steel)" stroke="#2b2f35" strokeWidth="1.2" />
					<path d={`M ${cx - w * 0.38} ${KNUCKLE - 3} L ${cx + w * 0.38} ${KNUCKLE - 3}`} stroke="#fff" strokeOpacity="0.7" strokeWidth="1.4" />
				</g>
			))}
			<rect className={styles.ring} x="10" y="20" width="290" height="610" rx="14" fill="none" stroke={TRIM} strokeWidth="2" strokeDasharray="5 7" opacity="0" />
		</g>
	);
}

/** Small deterministic generator so the scratches don't change between renders. */
function rng(seed: number) {
	let s = seed;
	return () => {
		s = (s * 1664525 + 1013904223) % 4294967296;
		return s / 4294967296;
	};
}

const SCRATCHES = (() => {
	const r = rng(7);
	return Array.from({ length: 46 }, () => {
		const a = r() * Math.PI * 2;
		const d = 20 + r() * 112;
		const x = 150 + Math.cos(a) * d;
		const y = 150 + Math.sin(a) * d;
		const len = 6 + r() * 26;
		const t = a + Math.PI / 2 + (r() - 0.5) * 1.2;
		return { d: `M ${x.toFixed(1)} ${y.toFixed(1)} l ${(Math.cos(t) * len).toFixed(1)} ${(Math.sin(t) * len).toFixed(1)}`, w: 0.6 + r() * 1.6, o: 0.35 + r() * 0.5 };
	});
})();

// Broken away top-right, as the shield ends up in the final battle.
const BREAK = 'M 156 2 L 162 22 L 176 30 L 172 52 L 194 64 L 198 86 L 220 96 L 228 118 L 250 124 L 262 146 L 300 150 L 320 0 Z';
const BREAK_EDGE = 'M 156 10 L 162 22 L 176 30 L 172 52 L 194 64 L 198 86 L 220 96 L 228 118 L 250 124 L 262 146 L 292 150';

function star(cx: number, cy: number, outer: number, inner: number) {
	return `M ${Array.from({ length: 10 }, (_, i) => {
		const a = -Math.PI / 2 + (i * Math.PI) / 5;
		const r = i % 2 ? inner : outer;
		return `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
	}).join(' L ')} Z`;
}

function Shield() {
	const c = { cx: 150, cy: 150 };
	return (
		<g>
			{/* the arm strap and hand grip on the back, showing through the break */}
			<path d="M 120 90 L 260 70 L 266 92 L 126 112 Z" fill="url(#eg-leather)" />
			<path d="M 150 140 L 286 118 L 290 134 L 154 156 Z" fill="url(#eg-leather)" />
			<path d="M 200 80 L 248 73 M 206 138 L 270 128" stroke="#c9a27a" strokeWidth="1" strokeDasharray="3 3" />
			<rect x="228" y="70" width="16" height="24" rx="2" fill="none" stroke="#b7b2a6" strokeWidth="3" transform="rotate(-8 236 82)" />
			<g mask="url(#eg-break)">
				<circle {...c} r={140} fill="url(#eg-cap-red)" />
				<circle {...c} r={112} fill="url(#eg-cap-white)" />
				<circle {...c} r={84} fill="url(#eg-cap-red)" />
				<circle {...c} r={56} fill="url(#eg-cap-blue)" />
				<path d={star(150, 150, 52, 20)} fill="url(#eg-cap-white)" />
				<path d={star(150, 150, 52, 20)} fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="1.2" />
				{[140, 112, 84, 56].map((r) => (
					<circle key={r} {...c} r={r - 0.7} fill="none" stroke="#000" strokeOpacity="0.38" strokeWidth="1.4" />
				))}
				<circle {...c} r={139} fill="none" stroke="#d9dde2" strokeOpacity="0.55" strokeWidth="3" />
				<circle {...c} r={140} fill="url(#eg-cap-wear)" />
				<circle {...c} r={140} fill="url(#eg-cap-light)" />
				{SCRATCHES.map((s, i) => (
					<path key={i} d={s.d} stroke={i % 5 ? '#e6e8ec' : '#1a0e0e'} strokeOpacity={s.o} strokeWidth={s.w} strokeLinecap="round" />
				))}
				<path d="M 34 96 l 14 4 l 6 -8 M 92 250 l 10 -6 l 4 10 M 236 220 l -8 10" stroke="#c6cbd2" strokeWidth="2.4" fill="none" strokeLinejoin="round" />
				<path d={BREAK_EDGE} stroke="#d7dbe0" strokeWidth="5" fill="none" strokeLinejoin="round" />
				<path d={BREAK_EDGE} stroke="#5d636b" strokeWidth="1.6" fill="none" strokeLinejoin="round" transform="translate(-3 3)" />
				<path d="M 150 150 L 136 176 L 140 206 L 128 240" stroke="#2a1818" strokeWidth="1.6" fill="none" strokeOpacity="0.7" />
			</g>
		</g>
	);
}

function Mjolnir() {
	// Standing on its head, handle up, as it lands.
	return (
		<g>
			<path d="M 60 18 C 40 2, 46 -30, 60 -30 C 74 -30, 80 2, 60 18" fill="none" stroke="#6b4426" strokeWidth="5" />
			<rect x="49" y="12" width="22" height="16" rx="4" fill="url(#eg-steel)" stroke="#2b2f35" />
			<rect x="51" y="28" width="18" height="140" fill="url(#eg-leather)" />
			{Array.from({ length: 14 }, (_, i) => (
				<path key={i} d={`M 51 ${36 + i * 9.5} L 69 ${30 + i * 9.5}`} stroke="#22130a" strokeWidth="1.5" />
			))}
			<rect x="45" y="166" width="30" height="12" rx="2" fill="url(#eg-steel)" stroke="#2b2f35" />
			<path d="M 2 186 L 118 186 L 124 194 L 124 262 L 118 270 L 2 270 L -4 262 L -4 194 Z" fill="url(#eg-steel-head)" stroke="#2b2f35" strokeWidth="1.4" />
			<path d="M 2 186 L 118 186 L 124 194 L -4 194 Z" fill="#fff" opacity="0.3" />
			<path d="M -4 262 L 124 262 L 118 270 L 2 270 Z" fill="#000" opacity="0.35" />
			<rect x="10" y="200" width="100" height="56" rx="2" fill="none" stroke="#4a5058" strokeWidth="2" />
			<rect x="11" y="201" width="100" height="56" rx="2" fill="none" stroke="#fff" strokeOpacity="0.25" />
			{/* knotwork: an interlaced square knot in the centre panel */}
			<g fill="none" strokeLinejoin="round">
				<path d="M 60 208 L 84 228 L 60 248 L 36 228 Z" stroke="#3b4048" strokeWidth="4" />
				<path d="M 44 214 L 76 214 L 76 242 L 44 242 Z" stroke="#3b4048" strokeWidth="4" />
				<path d="M 60 208 L 84 228 L 60 248 L 36 228 Z" stroke="#c5cad1" strokeWidth="1.2" />
				<path d="M 44 214 L 76 214 L 76 242 L 44 242 Z" stroke="#c5cad1" strokeWidth="1.2" />
				<circle cx="60" cy="228" r="9" stroke="#3b4048" strokeWidth="3.4" />
				<circle cx="60" cy="228" r="9" stroke="#c5cad1" strokeWidth="1" />
			</g>
			{[18, 102].map((x) => (
				<path key={x} d={`M ${x} 204 L ${x} 252 M ${x - 4} 210 L ${x + 4} 216 M ${x - 4} 226 L ${x + 4} 232 M ${x - 4} 242 L ${x + 4} 248`} stroke="#4a5058" strokeWidth="1.6" />
			))}
		</g>
	);
}

function Defs() {
	return (
		<defs>
			<StoneDefs prefix="eg" />
			<linearGradient id="eg-red-cyl" x1="0" y1="0" x2="1" y2="0">
				<stop offset="0" stopColor={RED.edge} />
				<stop offset="0.16" stopColor={RED.deep} />
				<stop offset="0.36" stopColor={RED.hi} />
				<stop offset="0.5" stopColor={RED.mid} />
				<stop offset="0.78" stopColor={RED.deep} />
				<stop offset="1" stopColor={RED.edge} />
			</linearGradient>
			<linearGradient id="eg-red-plate" x1="0" y1="0" x2="0.5" y2="1">
				<stop offset="0" stopColor="#f0463f" />
				<stop offset="0.45" stopColor={RED.mid} />
				<stop offset="1" stopColor="#4a0307" />
			</linearGradient>
			<linearGradient id="eg-steel-cyl" x1="0" y1="0" x2="1" y2="0">
				<stop offset="0" stopColor="#3a3f46" />
				<stop offset="0.4" stopColor="#d6dbe1" />
				<stop offset="1" stopColor="#3a3f46" />
			</linearGradient>
			<linearGradient id="eg-steel" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stopColor="#eef1f4" />
				<stop offset="0.5" stopColor="#9aa1ab" />
				<stop offset="1" stopColor="#4a5058" />
			</linearGradient>
			<linearGradient id="eg-steel-head" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stopColor="#d9dde2" />
				<stop offset="0.45" stopColor="#9aa0a8" />
				<stop offset="1" stopColor="#555b63" />
			</linearGradient>
			<linearGradient id="eg-side" x1="0" y1="0" x2="1" y2="0">
				<stop offset="0" stopColor="#000" stopOpacity="0.55" />
				<stop offset="0.24" stopColor="#000" stopOpacity="0" />
				<stop offset="0.7" stopColor="#fff" stopOpacity="0.06" />
				<stop offset="1" stopColor="#000" stopOpacity="0.55" />
			</linearGradient>
			<linearGradient id="eg-sheen" x1="0" y1="0" x2="1" y2="0.6">
				<stop offset="0.16" stopColor="#fff" stopOpacity="0" />
				<stop offset="0.28" stopColor="#fff" stopOpacity="0.28" />
				<stop offset="0.4" stopColor="#fff" stopOpacity="0" />
			</linearGradient>
			<pattern id="eg-hex" width="18" height="31.2" patternUnits="userSpaceOnUse">
				<path d="M 9 0 L 18 5.2 L 18 15.6 L 9 20.8 L 0 15.6 L 0 5.2 Z M 9 20.8 L 9 31.2" fill="none" stroke="#2a0204" strokeWidth="0.8" />
			</pattern>
			<linearGradient id="eg-surge" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stopColor="#fff4cf" stopOpacity="0" />
				<stop offset="0.55" stopColor="#fff4cf" stopOpacity="0.95" />
				<stop offset="0.7" stopColor="#ffd36a" stopOpacity="0.8" />
				<stop offset="1" stopColor="#ffb340" stopOpacity="0" />
			</linearGradient>
			<clipPath id="eg-arm-clip">
				<path d={ARM} />
			</clipPath>
			<linearGradient id="eg-fade" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0.5" stopColor="#fff" />
				<stop offset="1" stopColor="#000" />
			</linearGradient>
			<mask id="eg-arm-fade" maskUnits="userSpaceOnUse" x="0" y="440" width="320" height="210">
				<rect x="0" y="440" width="320" height="210" fill="url(#eg-fade)" />
			</mask>
			<linearGradient id="eg-cap-red" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stopColor="#c8323a" />
				<stop offset="1" stopColor="#6e1218" />
			</linearGradient>
			<linearGradient id="eg-cap-white" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stopColor="#f1efe9" />
				<stop offset="1" stopColor="#9c9a95" />
			</linearGradient>
			<linearGradient id="eg-cap-blue" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stopColor="#3a6fc9" />
				<stop offset="1" stopColor="#173069" />
			</linearGradient>
			<radialGradient id="eg-cap-wear" cx="0.5" cy="0.5" r="0.5">
				<stop offset="0.6" stopColor="#1a0d0b" stopOpacity="0" />
				<stop offset="0.92" stopColor="#1a0d0b" stopOpacity="0.28" />
				<stop offset="1" stopColor="#1a0d0b" stopOpacity="0.5" />
			</radialGradient>
			<linearGradient id="eg-cap-light" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stopColor="#fff" stopOpacity="0.28" />
				<stop offset="0.35" stopColor="#fff" stopOpacity="0" />
				<stop offset="0.75" stopColor="#000" stopOpacity="0" />
				<stop offset="1" stopColor="#000" stopOpacity="0.35" />
			</linearGradient>
			<mask id="eg-break" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="300">
				<rect width="300" height="300" fill="#fff" />
				<path d={BREAK} fill="#000" />
			</mask>
			<linearGradient id="eg-leather" x1="0" y1="0" x2="1" y2="0">
				<stop offset="0" stopColor="#3a2312" />
				<stop offset="0.5" stopColor="#7d5131" />
				<stop offset="1" stopColor="#3a2312" />
			</linearGradient>
		</defs>
	);
}

type Portal = { x: number; y: number; r: number; delay: number; dir: 1 | -1 };
// Positions as fractions of the canvas, sizes as fractions of its height.
const PORTALS: readonly Portal[] = [
	{ x: 0.16, y: 0.3, r: 0.16, delay: 0, dir: 1 },
	{ x: 0.86, y: 0.26, r: 0.13, delay: 160, dir: -1 },
	{ x: 0.74, y: 0.62, r: 0.1, delay: 300, dir: 1 },
	{ x: 0.36, y: 0.16, r: 0.07, delay: 420, dir: -1 },
	{ x: 0.06, y: 0.66, r: 0.09, delay: 520, dir: -1 },
	{ x: 0.95, y: 0.52, r: 0.06, delay: 620, dir: 1 },
];
const SPARK_COLORS = ['#fff1c4', '#ffd27a', '#ffae45', '#ff8a24'];
const OPEN_MS = 700;

function drawPortals(ctx: CanvasRenderingContext2D, width: number, height: number, t: number, open: number) {
	ctx.globalCompositeOperation = 'lighter';
	for (const [p, portal] of PORTALS.entries()) {
		const o = Math.max(0, Math.min(1, open > 0 ? (t - portal.delay) / OPEN_MS : 1 - t / 450));
		if (o <= 0) continue;
		const grow = 1 - (1 - o) ** 3;
		const cx = portal.x * width;
		const cy = portal.y * height;
		const R = portal.r * height * grow;
		ctx.fillStyle = 'rgba(255,150,70,0.05)';
		ctx.beginPath();
		ctx.arc(cx, cy, R, 0, Math.PI * 2);
		ctx.fill();
		const ring = Math.round(70 + portal.r * 900);
		ctx.lineCap = 'round';
		for (let i = 0; i < ring; i++) {
			const seed = Math.sin(i * 12.9898 + p * 78.233) * 43758.5453;
			const f = seed - Math.floor(seed);
			const a = (i / ring) * Math.PI * 2 + portal.dir * (t / 1000) * (2.4 + f * 1.4);
			const rr = R * (0.97 + f * 0.06);
			const tail = 0.05 + f * 0.09;
			ctx.strokeStyle = SPARK_COLORS[i % SPARK_COLORS.length];
			ctx.globalAlpha = 0.35 + f * 0.6;
			ctx.lineWidth = 0.8 + f * 1.6;
			ctx.beginPath();
			ctx.arc(cx, cy, rr, a - tail * portal.dir, a, portal.dir < 0);
			ctx.stroke();
		}
		// sparks thrown off tangentially
		const thrown = Math.round(ring * 0.45);
		for (let i = 0; i < thrown; i++) {
			const seed = Math.sin(i * 7.31 + p * 19.7) * 9137.5;
			const f = seed - Math.floor(seed);
			const life = 380 + f * 420;
			const clock = t + f * life * 7;
			const age = (clock % life) / life;
			const cycle = Math.floor(clock / life);
			const a = f * 40 + cycle * 2.39;
			const sx = cx + Math.cos(a) * R;
			const sy = cy + Math.sin(a) * R;
			const tx = -Math.sin(a) * portal.dir;
			const ty = Math.cos(a) * portal.dir;
			const dist = age * R * (0.35 + f * 0.5);
			const x = sx + tx * dist + Math.cos(a) * dist * 0.25;
			const y = sy + ty * dist + Math.sin(a) * dist * 0.25 + age * age * 14;
			ctx.strokeStyle = SPARK_COLORS[(i + 1) % SPARK_COLORS.length];
			ctx.globalAlpha = (1 - age) * 0.9 * grow;
			ctx.lineWidth = 1.2;
			ctx.beginPath();
			ctx.moveTo(x, y);
			ctx.lineTo(x - tx * 5, y - ty * 5);
			ctx.stroke();
		}
	}
	ctx.globalAlpha = 1;
	ctx.globalCompositeOperation = 'source-over';
}

type Group = 'gauntlet' | 'relics';

const LAYOUT = {
	wide: {
		viewBox: '0 0 900 680',
		hand: 'translate(296 0)',
		shield: 'translate(12 376) rotate(-9 150 150) scale(0.9 0.96)',
		hammer: 'translate(712 380)',
		caption: { x: 450, y: 664, size: 25 },
	},
	narrow: {
		viewBox: '0 0 400 560',
		hand: 'translate(68 0) scale(0.8)',
		shield: 'translate(14 150) rotate(-9 150 150) scale(0.82 0.9)',
		hammer: 'translate(270 236) scale(0.95)',
		caption: { x: 200, y: 542, size: 17 },
	},
} as const;

export default function Endgame({ chapter, still, live }: ChapterArtProps) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const [surging, setSurging] = useState(false);
	const [surged, setSurged] = useState(false);
	const [assembled, setAssembled] = useState(false);
	const [hovering, setHovering] = useState(false);
	const [pinned, setPinned] = useState(false);
	const [group, setGroup] = useState<Group>('gauntlet');
	const portalAt = useRef(0);
	const [portalsMoving, setPortalsMoving] = useState(false);
	const narrow = useMediaQuery('(max-width: 767px)');
	const layout = narrow ? LAYOUT.narrow : LAYOUT.wide;
	const showHand = !narrow || group === 'gauntlet';
	const showRelics = !narrow || group === 'relics';
	const called = pinned || hovering || (narrow && group === 'relics');

	useCanvas(canvasRef, live && portalsMoving && !still, {
		frame: (ctx, size, now) => {
			ctx.clearRect(0, 0, size.width, size.height);
			if (!portalsMoving || still) return;
			const t = now - portalAt.current;
			drawPortals(ctx, size.width, size.height, t, assembled ? 1 : 0);
			if (!assembled && t > 500) setPortalsMoving(false);
		},
	});

	useEffect(() => {
		if (!surging) return;
		const id = window.setTimeout(() => setSurging(false), SURGE_MS);
		return () => window.clearTimeout(id);
	}, [surging]);

	useEffect(() => {
		if (live) return;
		setSurging(false);
		setHovering(false);
	}, [live]);

	const surge = () => {
		if (still) return setSurged((v) => !v);
		setSurging(false);
		requestAnimationFrame(() => setSurging(true));
	};

	const assemble = () => {
		portalAt.current = performance.now();
		setAssembled((v) => !v);
		setPortalsMoving(true);
	};

	const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
		if (e.key !== 'Enter' && e.key !== ' ') return;
		e.preventDefault();
		surge();
	};

	const onPointer = (e: PointerEvent<HTMLDivElement>, inside: boolean) => {
		if (e.pointerType === 'mouse') setHovering(inside);
	};

	const lit = surging || (still && surged);

	return (
		<div className="absolute inset-0" onPointerEnter={(e) => onPointer(e, true)} onPointerLeave={(e) => onPointer(e, false)}>
			<canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute -left-[14%] -top-[6%] h-[112%] w-[128%]" />
			<svg viewBox={layout.viewBox} preserveAspectRatio="xMidYMid meet" className={`${styles.art} absolute inset-0 h-full w-full overflow-visible`} data-surge={surging || undefined} data-lit={lit || undefined} data-still={still || undefined}>
				<Defs />
				<g transform={layout.shield} className={styles.group} data-hidden={!showRelics || undefined}>
					<ellipse cx="150" cy="296" rx="128" ry="10" fill="#000" opacity="0.5" />
					<Shield />
				</g>
				<g transform={layout.hammer} className={styles.group} data-hidden={!showRelics || undefined}>
					<ellipse cx="60" cy="272" rx="72" ry="7" fill="#000" opacity={called ? 0.5 : 0} className={styles.shadow} />
					<g className={styles.hammer} data-called={called || undefined}>
						<Mjolnir />
					</g>
				</g>
				<g transform={layout.hand} className={styles.group} data-hidden={!showHand || undefined}>
					<g role="button" tabIndex={showHand ? 0 : -1} aria-label="Snap with the nano gauntlet" aria-pressed={still ? surged : undefined} data-cursor="Snap" className={styles.hand} onClick={surge} onKeyDown={onKeyDown}>
						<rect x="10" y="20" width="290" height="610" fill="transparent" />
						<NanoGauntlet />
					</g>
				</g>
				<text x={layout.caption.x} y={layout.caption.y} textAnchor="middle" fill="#efe4d0" fontSize={layout.caption.size} fontStyle="italic" fontFamily={SERIF} className={styles.caption}>
					{chapter.caption.split(' ').map((word, i, arr) => (
						<tspan key={i} className={styles.word} style={{ animationDelay: `${[0, 0.35, 0.95, 1.5, 1.85][i] ?? 0}s` }}>
							{`${i ? ' ' : '\u201C'}${word}${i === arr.length - 1 ? '\u201D' : ''}`}
						</tspan>
					))}
				</text>
			</svg>
			<div className="absolute inset-x-0 top-0 z-10 flex flex-wrap items-center justify-center gap-2 md:justify-end">
				{narrow && (
					<div role="group" aria-label="Endgame props" className="flex gap-1">
						{(['gauntlet', 'relics'] as const).map((g) => (
							<button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)} data-cursor="Show" className={styles.chip}>
								{g === 'gauntlet' ? 'Gauntlet' : 'Shield + Mjolnir'}
							</button>
						))}
					</div>
				)}
				{!narrow && (
					<button type="button" aria-pressed={pinned} onClick={() => setPinned((v) => !v)} data-cursor="Call" className={styles.chip}>
						Call Mjolnir
					</button>
				)}
				{!still && (
					<button type="button" aria-pressed={assembled} onClick={assemble} data-cursor="Assemble" className={styles.chip}>
						Avengers... assemble.
					</button>
				)}
			</div>
		</div>
	);
}
