'use client';

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { useMediaQuery } from '../../hooks';
import { useCanvas } from '../useCanvas';
import styles from './doomsday.module.css';
import type { ChapterArtProps } from './types';

const SERIF = "Georgia, 'Times New Roman', serif";
const FLARE_MS = 2200;

// Elder Futhark-style glyphs in a 12 x 18 box, etched into the steel and the cloak hem.
const GLYPHS = [
	'M 2 0 L 2 18 M 2 4 L 10 0 M 2 9 L 10 5',
	'M 2 0 L 2 18 M 2 0 L 9 4 L 2 9 L 10 18',
	'M 6 0 L 6 18 M 6 6 L 0 0 M 6 6 L 12 0',
	'M 6 0 L 0 6 L 6 12 L 12 6 Z M 0 18 L 6 12 L 12 18',
	'M 0 0 L 0 18 M 12 0 L 12 18 M 0 0 L 12 18 M 12 0 L 0 18',
	'M 2 0 L 2 18 M 2 5 L 10 9 L 2 13',
	'M 6 0 L 6 18 M 0 6 L 12 12',
	'M 0 0 L 6 9 L 0 18 M 12 0 L 6 9 L 12 18',
];

type Rune = { x: number; y: number; s: number; r: number; g: number };
type Cluster = { id: string; cx: number; cy: number; runes: Rune[] };

const column = (x0: number, y0: number, x1: number, y1: number, n: number, offset: number): Rune[] =>
	Array.from({ length: n }, (_, i) => {
		const f = i / (n - 1);
		return { x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f, s: 0.95, r: Math.atan2(x1 - x0, y1 - y0) * (-180 / Math.PI) * 0.6, g: (i + offset) % GLYPHS.length };
	});

// Positions in the bust's local coordinates (0..400 x 0..610).
const CLUSTERS: readonly Cluster[] = [
	{ id: 'pl', cx: 78, cy: 392, runes: [0, 1, 2].map((i) => ({ x: 52 + i * 20, y: 382 + i * 4, s: 0.85, r: 10, g: i })) },
	{ id: 'pr', cx: 322, cy: 392, runes: [0, 1, 2].map((i) => ({ x: 290 + i * 20, y: 390 - i * 4, s: 0.85, r: -10, g: i + 3 })) },
	{ id: 'hl', cx: 128, cy: 500, runes: column(146, 420, 120, 556, 5, 1) },
	{ id: 'hr', cx: 272, cy: 500, runes: column(254, 420, 280, 556, 5, 4) },
];
const EYES = { cx: 200, cy: 168 };

const MASK = 'M 144 120 Q 200 100 256 120 L 264 176 Q 266 206 254 228 L 244 262 Q 236 290 200 302 Q 164 290 156 262 L 146 228 Q 134 206 136 176 Z';
const HOOD = 'M 200 6 C 292 6, 344 80, 348 172 C 352 244, 336 300, 324 344 C 290 334, 250 328, 200 328 C 150 328, 110 334, 76 344 C 64 300, 48 244, 52 172 C 56 80, 108 6, 200 6 Z';
const OPENING = 'M 200 60 C 264 60, 298 120, 300 190 C 302 252, 284 302, 264 334 L 136 334 C 116 302, 98 252, 100 190 C 102 120, 136 60, 200 60 Z';
const CLOAK = 'M 112 312 C 56 330, 8 392, -14 612 L 414 612 C 392 392, 344 330, 288 312 Z';
const CHEST = 'M 150 326 L 250 326 C 262 420, 276 520, 288 612 L 112 612 C 124 520, 138 420, 150 326 Z';
const EYE_L = 'M 151 166 L 190 170 L 189 176 L 156 175 Z';
const EYE_R = 'M 249 166 L 210 170 L 211 176 L 244 175 Z';

const RIVETS: readonly [number, number][] = [
	[150, 124],
	[176, 114],
	[224, 114],
	[250, 124],
	[143, 160],
	[257, 160],
	[144, 200],
	[256, 200],
	[154, 238],
	[246, 238],
	[166, 272],
	[234, 272],
	[186, 292],
	[214, 292],
	[160, 196],
	[240, 196],
];

/** Etched runes in the base art, or their glow in the overlay (`glow`). */
function Runes({ cluster, glow, flare }: { cluster: Cluster; glow?: boolean; flare?: boolean }) {
	return (
		<g data-cluster={cluster.id} className={glow ? styles.runeGlow : undefined}>
			{cluster.runes.map((rune, i) => {
				const t = `translate(${rune.x} ${rune.y}) rotate(${rune.r}) scale(${rune.s}) translate(-6 -9)`;
				if (!glow)
					return (
						<g key={i} transform={t}>
							<path d={GLYPHS[rune.g]} fill="none" stroke="#0b0d0b" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
							<path d={GLYPHS[rune.g]} fill="none" stroke="#c8d0c4" strokeOpacity="0.28" strokeWidth="0.8" transform="translate(0.7 0.7)" />
						</g>
					);
				const delay = `${(Math.abs(rune.x - 200) / 200) * 0.5 + (rune.y - 380) / 900}s`;
				return (
					<g key={i} transform={t}>
						<path
							d={GLYPHS[rune.g]}
							className={styles.flare}
							data-on={flare || undefined}
							style={{ animationDelay: delay } as CSSProperties}
							fill="none"
							stroke="#b8ff9a"
							strokeWidth="1.9"
							strokeLinecap="round"
							strokeLinejoin="round"
							filter="url(#dd-glow)"
						/>
					</g>
				);
			})}
		</g>
	);
}

/** Everything that glows, drawn in a second SVG over the art so cursor-driven glow never repaints the weathered steel. */
function Glows({ flare }: { flare: boolean }) {
	return (
		<g>
			{CLUSTERS.map((c) => (
				<Runes key={c.id} cluster={c} glow flare={flare} />
			))}
			<g className={styles.eyeGlow}>
				<g className={styles.flare} data-on={flare || undefined}>
					<path d={EYE_L} fill="#b8ff9a" filter="url(#dd-glow)" />
					<path d={EYE_R} fill="#b8ff9a" filter="url(#dd-glow)" />
				</g>
			</g>
		</g>
	);
}

function Plate({ x, y, flip }: { x: number; y: number; flip?: boolean }) {
	return (
		<g transform={`translate(${x} ${y})${flip ? ' scale(-1 1)' : ''}`}>
			<path d="M -64 -4 C -40 -34, 10 -40, 44 -22 L 50 30 C 14 22, -30 26, -66 44 Z" fill="url(#dd-steel)" stroke="#121412" strokeWidth="1.4" />
			<path d="M -64 -4 C -40 -34, 10 -40, 44 -22 L 50 30 C 14 22, -30 26, -66 44 Z" fill="#000" filter="url(#dd-grime)" opacity="0.3" />
			<path d="M -70 30 C -34 10, 14 8, 52 18 L 56 52 C 18 46, -28 50, -70 68 Z" fill="url(#dd-steel)" stroke="#121412" strokeWidth="1.4" />
			<path d="M -70 30 C -34 10, 14 8, 52 18 L 56 52 C 18 46, -28 50, -70 68 Z" fill="#000" filter="url(#dd-grime)" opacity="0.32" />
			<path d="M -58 -2 C -36 -26, 8 -32, 38 -18" stroke="#e8ece6" strokeOpacity="0.4" strokeWidth="1.6" fill="none" />
			{[
				[-50, 4],
				[30, -10],
				[-54, 42],
				[40, 26],
			].map(([cx, cy]) => (
				<circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.6" fill="#9aa19a" stroke="#1b1e1b" />
			))}
		</g>
	);
}

function Bust() {
	return (
		<g>
			{/* cloak and chest */}
			<g mask="url(#dd-fade)">
				<path d={CLOAK} fill="url(#dd-cloak)" />
				<path d="M 60 420 C 70 480, 64 540, 50 612 M 96 430 C 100 500, 96 560, 90 612 M 340 420 C 330 480, 336 540, 350 612 M 304 430 C 300 500, 304 560, 310 612" stroke="#060a07" strokeOpacity="0.7" strokeWidth="6" fill="none" />
				<path d="M 72 420 C 80 480, 76 540, 64 612 M 318 430 C 312 500, 316 560, 326 612" stroke="#3f5a44" strokeOpacity="0.35" strokeWidth="3" fill="none" />
				<path d={CHEST} fill="#161a17" />
				<path d={CHEST} fill="url(#dd-mail)" opacity="0.7" />
				<path d={CHEST} fill="url(#dd-chest-shade)" />
				<path d="M 150 326 C 138 420, 124 520, 112 612" stroke="#2b4430" strokeWidth="7" fill="none" />
				<path d="M 250 326 C 262 420, 276 520, 288 612" stroke="#2b4430" strokeWidth="7" fill="none" />
				<Runes cluster={CLUSTERS[2]} />
				<Runes cluster={CLUSTERS[3]} />
			</g>
			{/* shoulder plates */}
			<Plate x={92} y={372} />
			<Plate x={308} y={372} flip />
			<Runes cluster={CLUSTERS[0]} />
			<Runes cluster={CLUSTERS[1]} />

			{/* hood */}
			<path d={HOOD} fill="url(#dd-hood)" />
			<path d="M 120 40 C 80 90, 66 170, 74 250 M 280 40 C 320 90, 334 170, 326 250 M 160 16 C 130 40, 112 80, 108 120" stroke="#050806" strokeOpacity="0.65" strokeWidth="5" fill="none" strokeLinecap="round" />
			<path d="M 132 30 C 96 76, 82 150, 86 230 M 264 24 C 300 70, 316 140, 316 210" stroke="#4d6b52" strokeOpacity="0.28" strokeWidth="3" fill="none" strokeLinecap="round" />
			<path d={OPENING} fill="#030504" />
			<path d={OPENING} fill="none" stroke="#2a3f2d" strokeWidth="3" />
			{/* chainmail at the throat */}
			<path d="M 160 286 C 180 300, 220 300, 240 286 L 262 334 L 138 334 Z" fill="#1c201d" />
			<path d="M 160 286 C 180 300, 220 300, 240 286 L 262 334 L 138 334 Z" fill="url(#dd-mail)" />

			{/* the mask */}
			<path d={MASK} fill="url(#dd-steel)" stroke="#101210" strokeWidth="1.6" />
			<path d={MASK} fill="#000" filter="url(#dd-grime)" opacity="0.32" />
			<path d={MASK} fill="url(#dd-fire)" />
			<path d={MASK} fill="url(#dd-hood-shadow)" />
			{/* brow ridge, nose plate, cheek seams */}
			<path d="M 152 184 L 188 190 L 182 236 L 162 244 L 154 224 Z" fill="#f1f4ef" opacity="0.18" />
			<path d="M 248 184 L 212 190 L 218 236 L 238 244 L 246 224 Z" fill="#000" opacity="0.22" />
			<path d="M 138 148 Q 200 134 262 148 L 262 160 Q 200 149 138 160 Z" fill="url(#dd-nose)" opacity="0.55" />
			<path d="M 140 146 Q 200 133 260 146" stroke="#eef1ec" strokeOpacity="0.55" strokeWidth="1.6" fill="none" />
			<path d="M 138 160 Q 200 148 262 160" stroke="#0e100e" strokeWidth="3" fill="none" />
			<path d="M 195 156 L 205 156 L 213 228 Q 200 234 187 228 Z" fill="url(#dd-nose)" stroke="#141614" strokeWidth="1" strokeOpacity="0.7" />
			<path d="M 150 178 L 164 262 M 250 178 L 236 262" stroke="#141614" strokeWidth="1.8" />
			<path d="M 152 178 L 166 262" stroke="#e9ede7" strokeOpacity="0.3" strokeWidth="1" />
			<path d="M 168 262 Q 200 272 232 262" stroke="#141614" strokeWidth="1.4" fill="none" />
			<path d="M 160 204 l 9 14 M 236 196 l -6 18 M 172 132 l 14 -3 M 224 280 l 8 -6 M 150 226 l 4 9" stroke="#e8ece6" strokeOpacity="0.35" strokeWidth="0.9" strokeLinecap="round" />
			{/* eye slits */}
			<path d={EYE_L} fill="#020302" />
			<path d={EYE_R} fill="#020302" />
			{/* mouth: a narrow slit over a slotted grille */}
			<path d="M 170 254 Q 200 247 230 254 L 231 259 Q 200 253 169 259 Z" fill="#030403" />
			{[0, 1, 2, 3, 4, 5].map((i) => (
				<rect key={i} x={182 + i * 7} y={264} width="2.6" height="9" rx="1" fill="#050605" />
			))}
			{RIVETS.map(([cx, cy]) => (
				<g key={`${cx}-${cy}`}>
					<circle cx={cx} cy={cy} r="2.6" fill="#b4bab3" stroke="#191c19" strokeWidth="0.8" />
					<circle cx={cx - 0.7} cy={cy - 0.8} r="0.9" fill="#fff" opacity="0.6" />
				</g>
			))}

			{/* chained clasps */}
			<path d="M 152 352 C 172 392, 228 392, 248 352" stroke="#0a0b0a" strokeWidth="6" fill="none" />
			<path d="M 152 352 C 172 392, 228 392, 248 352" stroke="#8e8a7c" strokeWidth="3.4" strokeDasharray="5 3" fill="none" />
			{[
				[146, 350],
				[254, 350],
			].map(([cx, cy]) => (
				<g key={cx}>
					<circle cx={cx} cy={cy} r="17" fill="url(#dd-clasp)" stroke="#141312" strokeWidth="1.5" />
					<circle cx={cx} cy={cy} r="10" fill="none" stroke="#2d2a22" strokeWidth="2" />
					<circle cx={cx} cy={cy} r="3.4" fill="#2d2a22" />
					<path d={`M ${cx - 9} ${cy - 9} A 13 13 0 0 1 ${cx + 6} ${cy - 12}`} stroke="#fff" strokeOpacity="0.4" strokeWidth="1.4" fill="none" />
				</g>
			))}
			<rect className={styles.ring} x="40" y="0" width="320" height="560" rx="16" fill="none" stroke="#7fae6a" strokeWidth="2" strokeDasharray="5 7" opacity="0" />
		</g>
	);
}

function Defs() {
	return (
		<defs>
			<linearGradient id="dd-steel" x1="0" y1="0" x2="1" y2="0.3">
				<stop offset="0" stopColor="#d6dbd4" />
				<stop offset="0.35" stopColor="#9ea59d" />
				<stop offset="0.7" stopColor="#5f665e" />
				<stop offset="1" stopColor="#2f342f" />
			</linearGradient>
			<linearGradient id="dd-nose" x1="0" y1="0" x2="1" y2="0">
				<stop offset="0" stopColor="#e2e6e0" />
				<stop offset="0.5" stopColor="#8f968e" />
				<stop offset="1" stopColor="#474d46" />
			</linearGradient>
			<filter id="dd-grime" x="-10%" y="-10%" width="120%" height="120%">
				<feTurbulence type="fractalNoise" baseFrequency="0.09 0.16" numOctaves="4" seed="4" result="noise" />
				<feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.35" result="spots" />
				<feComposite in="spots" in2="SourceAlpha" operator="in" />
			</filter>
			<filter id="dd-glow" x="-80%" y="-80%" width="260%" height="260%">
				<feGaussianBlur stdDeviation="2.4" result="blur" />
				<feMerge>
					<feMergeNode in="blur" />
					<feMergeNode in="SourceGraphic" />
				</feMerge>
			</filter>
			<linearGradient id="dd-firelight" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stopColor="#ff7a2a" stopOpacity="0" />
				<stop offset="0.7" stopColor="#ff7a2a" stopOpacity="0.2" />
				<stop offset="1" stopColor="#ff7a2a" stopOpacity="0" />
			</linearGradient>
			<linearGradient id="dd-edges" x1="0" y1="0" x2="1" y2="0">
				<stop offset="0" stopColor="#000" />
				<stop offset="0.3" stopColor="#fff" />
				<stop offset="0.7" stopColor="#fff" />
				<stop offset="1" stopColor="#000" />
			</linearGradient>
			<mask id="dd-firelight-edges" maskContentUnits="objectBoundingBox">
				<rect width="1" height="1" fill="url(#dd-edges)" />
			</mask>
			<linearGradient id="dd-fire" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0.55" stopColor="#ff7a2a" stopOpacity="0" />
				<stop offset="1" stopColor="#ff7a2a" stopOpacity="0.14" />
			</linearGradient>
			<linearGradient id="dd-hood-shadow" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stopColor="#000" stopOpacity="0.62" />
				<stop offset="0.32" stopColor="#000" stopOpacity="0.18" />
				<stop offset="0.5" stopColor="#000" stopOpacity="0" />
			</linearGradient>
			<radialGradient id="dd-hood" cx="0.38" cy="0.3" r="0.8">
				<stop offset="0" stopColor="#2c4431" />
				<stop offset="0.6" stopColor="#16251a" />
				<stop offset="1" stopColor="#080e09" />
			</radialGradient>
			<linearGradient id="dd-cloak" x1="0" y1="0" x2="1" y2="0">
				<stop offset="0" stopColor="#0b130d" />
				<stop offset="0.3" stopColor="#21382a" />
				<stop offset="0.5" stopColor="#152419" />
				<stop offset="0.72" stopColor="#1d3123" />
				<stop offset="1" stopColor="#09100b" />
			</linearGradient>
			<pattern id="dd-mail" width="8" height="6" patternUnits="userSpaceOnUse">
				<path d="M 0 3 A 4 3 0 0 1 8 3 M -4 6 A 4 3 0 0 1 4 6 M 4 6 A 4 3 0 0 1 12 6" fill="none" stroke="#5c625c" strokeWidth="0.9" />
			</pattern>
			<linearGradient id="dd-chest-shade" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stopColor="#000" stopOpacity="0.6" />
				<stop offset="0.5" stopColor="#000" stopOpacity="0.1" />
				<stop offset="1" stopColor="#ff7a2a" stopOpacity="0.12" />
			</linearGradient>
			<radialGradient id="dd-clasp" cx="0.38" cy="0.34" r="0.75">
				<stop offset="0" stopColor="#e9d9a8" />
				<stop offset="0.5" stopColor="#9c8550" />
				<stop offset="1" stopColor="#3d3220" />
			</radialGradient>
			<linearGradient id="dd-fade-g" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0.62" stopColor="#fff" />
				<stop offset="1" stopColor="#000" />
			</linearGradient>
			<mask id="dd-fade" maskUnits="userSpaceOnUse" x="-20" y="300" width="440" height="320">
				<rect x="-20" y="300" width="440" height="320" fill="url(#dd-fade-g)" />
			</mask>
		</defs>
	);
}

type Mote = { x: number; speed: number; sway: number; size: number; phase: number; hot: boolean };
const MOTES: readonly Mote[] = Array.from({ length: 130 }, (_, i) => {
	const r = (k: number) => {
		const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
		return v - Math.floor(v);
	};
	const hot = i % 3 !== 0;
	return { x: r(1), speed: hot ? 0.05 + r(2) * 0.09 : -(0.015 + r(2) * 0.03), sway: 8 + r(3) * 26, size: hot ? 0.8 + r(4) * 1.8 : 1.6 + r(4) * 2.6, phase: r(5) * 100, hot };
});

function drawMotes(ctx: CanvasRenderingContext2D, width: number, height: number, now: number) {
	const t = now / 1000;
	for (const m of MOTES) {
		const travel = (m.phase + t * Math.abs(m.speed) * 10) % 1;
		const y = m.hot ? height * (1.05 - travel * 1.1) : height * (-0.05 + travel * 1.1);
		const x = m.x * width + Math.sin(t * 0.9 + m.phase) * m.sway;
		if (m.hot) {
			const fade = Math.sin(travel * Math.PI);
			const flicker = 0.55 + 0.45 * Math.sin(t * 9 + m.phase * 7);
			ctx.globalCompositeOperation = 'lighter';
			ctx.globalAlpha = fade * flicker;
			ctx.fillStyle = m.size > 1.8 ? '#ffb35a' : '#ff7a2a';
			ctx.fillRect(x, y, m.size, m.size);
		} else {
			ctx.globalCompositeOperation = 'source-over';
			ctx.globalAlpha = 0.55 * Math.sin(travel * Math.PI);
			ctx.fillStyle = '#2a2622';
			const tumble = Math.abs(Math.cos(t * 2 + m.phase)) * 0.8 + 0.2;
			ctx.fillRect(x, y, m.size * tumble, m.size);
		}
	}
	ctx.globalAlpha = 1;
	ctx.globalCompositeOperation = 'source-over';
}

const LAYOUT = {
	wide: { viewBox: '0 0 900 680', bust: 'translate(250 14)', origin: [250, 14, 1], caption: { x: 450, y: 664, size: 25 } },
	narrow: { viewBox: '0 0 400 560', bust: 'translate(18 0) scale(0.91)', origin: [18, 0, 0.91], caption: { x: 200, y: 545, size: 18 } },
} as const;

export default function Doomsday({ chapter, still, live }: ChapterArtProps) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const svgRef = useRef<SVGSVGElement>(null);
	const glowRef = useRef<SVGSVGElement>(null);
	const rect = useRef<DOMRect | null>(null);
	const [flaring, setFlaring] = useState(false);
	const [lit, setLit] = useState(false);
	const narrow = useMediaQuery('(max-width: 767px)');
	const layout = narrow ? LAYOUT.narrow : LAYOUT.wide;

	useCanvas(canvasRef, live && !still, {
		frame: (ctx, size, now) => {
			ctx.clearRect(0, 0, size.width, size.height);
			if (live && !still) drawMotes(ctx, size.width, size.height, now);
		},
	});

	useEffect(() => {
		if (!flaring) return;
		const id = window.setTimeout(() => setFlaring(false), FLARE_MS);
		return () => window.clearTimeout(id);
	}, [flaring]);

	const setGlow = (x: number | null, y: number | null) => {
		const svg = glowRef.current;
		if (!svg) return;
		const [ox, oy, s] = layout.origin;
		const near = (cx: number, cy: number, reach: number) => (x === null || y === null ? 0 : Math.max(0, 1 - Math.hypot(x - (ox + cx * s), y - (oy + cy * s)) / reach));
		svg.style.setProperty('--eyes', near(EYES.cx, EYES.cy, 260).toFixed(3));
		for (const c of CLUSTERS) svg.style.setProperty(`--${c.id}`, near(c.cx, c.cy, 200).toFixed(3));
	};

	const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
		const svg = svgRef.current;
		if (!svg) return;
		rect.current ??= svg.getBoundingClientRect();
		const r = rect.current;
		const [, , vw, vh] = layout.viewBox.split(' ').map(Number);
		const scale = Math.min(r.width / vw, r.height / vh);
		const x = (e.clientX - r.left - (r.width - vw * scale) / 2) / scale;
		const y = (e.clientY - r.top - (r.height - vh * scale) / 2) / scale;
		setGlow(x, y);
	};

	const flare = () => {
		if (still) return setLit((v) => !v);
		setFlaring(false);
		requestAnimationFrame(() => setFlaring(true));
	};

	const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
		if (e.key !== 'Enter' && e.key !== ' ') return;
		e.preventDefault();
		flare();
	};

	return (
		<div className="absolute inset-0">
			<svg
				ref={svgRef}
				viewBox={layout.viewBox}
				preserveAspectRatio="xMidYMid meet"
				className={`${styles.art} absolute inset-0 h-full w-full overflow-visible`}
				data-live={(live && !still) || undefined}
				data-lit={(still && lit) || undefined}
				onPointerEnter={() => {
					rect.current = null;
				}}
				onPointerMove={onPointerMove}
				onPointerLeave={() => setGlow(null, null)}
			>
				<Defs />
				<rect className={styles.firelight} x="0" y={narrow ? 300 : 380} width={narrow ? 400 : 900} height="300" fill="url(#dd-firelight)" mask="url(#dd-firelight-edges)" />
				<g transform={layout.bust}>
					<g role="button" tabIndex={0} aria-label="Flare the runes on Doom's cloak" aria-pressed={still ? lit : undefined} data-cursor="Flare" className={styles.doom} onClick={flare} onKeyDown={onKeyDown}>
						<Bust />
					</g>
				</g>
				<text x={layout.caption.x} y={layout.caption.y} textAnchor="middle" fill="#e6ead9" fontSize={layout.caption.size} fontStyle="italic" fontFamily={SERIF}>
					{`\u201C${chapter.caption}\u201D`}
				</text>
			</svg>
			<svg
				ref={glowRef}
				aria-hidden
				viewBox={layout.viewBox}
				preserveAspectRatio="xMidYMid meet"
				className={`${styles.glows} pointer-events-none absolute inset-0 h-full w-full overflow-visible`}
				data-lit={(still && lit) || undefined}
			>
				<g transform={layout.bust}>
					<Glows flare={flaring} />
				</g>
			</svg>
			<canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute -left-[8%] -top-[6%] h-[112%] w-[116%]" />
		</div>
	);
}
