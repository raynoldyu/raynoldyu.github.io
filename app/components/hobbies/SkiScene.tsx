'use client';

import { useInView } from 'framer-motion';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useMediaQuery } from '../hooks';
import type { SceneProps } from './types';
import { useCanvas, type CanvasSize } from './useCanvas';

// A black diamond mogul run seen from the top. The run is a ground plane in (u, v): u runs across it from -1 to 1
// between the boundary ropes, v runs down the fall line from 0 at your skis to 1 where it drops out of sight.
type Slope = { vpX: number; cxNear: number; halfNear: number; yNear: number; yH: number; depth: number };
type Layout = { w: number; h: number; align: string; slope: Slope; sign: { x: number; y: number; scale: number }; ridge: string; farRidge: string };

const LAYOUT: Record<'wide' | 'narrow', Layout> = {
	wide: {
		w: 1440,
		h: 900,
		align: 'xMidYMid slice',
		slope: { vpX: 900, cxNear: 980, halfNear: 460, yNear: 980, yH: 240, depth: 6 },
		sign: { x: 650, y: 812, scale: 1.1 },
		ridge: 'M 0 262 L 70 226 L 130 246 L 210 186 L 262 214 L 320 198 L 400 246 L 470 220 L 560 254 L 640 212 L 700 232 L 790 176 L 850 210 L 930 190 L 1010 236 L 1090 204 L 1170 240 L 1250 196 L 1330 226 L 1440 210 L 1440 380 L 0 380 Z',
		farRidge: 'M 0 230 L 110 196 L 190 214 L 300 160 L 380 192 L 520 150 L 610 186 L 720 140 L 830 178 L 960 132 L 1060 172 L 1180 146 L 1300 184 L 1440 158 L 1440 380 L 0 380 Z',
	},
	narrow: {
		w: 400,
		h: 760,
		align: 'xMidYMax slice',
		slope: { vpX: 200, cxNear: 215, halfNear: 170, yNear: 820, yH: 300, depth: 5 },
		sign: { x: 62, y: 738, scale: 0.72 },
		ridge: 'M 0 306 L 46 270 L 92 288 L 150 236 L 200 262 L 252 240 L 304 278 L 352 252 L 400 270 L 400 420 L 0 420 Z',
		farRidge: 'M 0 270 L 70 236 L 130 252 L 200 204 L 270 232 L 330 210 L 400 236 L 400 420 L 0 420 Z',
	},
};

/** The run doglegs left, then back right, as it falls away; straight edges read as a road, not a ski run. */
const bend = (v: number) => 0.55 * Math.sin(v * Math.PI * 1.1) - 0.25 * v;

// Math.sin and ** can differ in the last bit between Node and the browser, which breaks hydration, so geometry is rounded.
const round = (n: number) => Math.round(n * 100) / 100;

const project = ({ vpX, cxNear, halfNear, yNear, yH, depth }: Slope, u: number, v: number) => {
	const d = 1 + v * depth;
	return { x: round(vpX + (cxNear - vpX + (u + bend(v)) * halfNear) / d), y: round(yH + (yNear - yH) / d), d };
};

/** Small seeded generator so the server and client draw the same forest. */
function seeded(seed: number) {
	let s = seed;
	return () => {
		s = (s * 1664525 + 1013904223) % 4294967296;
		return s / 4294967296;
	};
}

type Mogul = { x: number; y: number; rx: number; ry: number; tilt: number };

/** Bumps in staggered rows like a skied-in zipper line, uneven in size, spacing and lean the way real moguls are. */
function moguls(slope: Slope): Mogul[] {
	const rand = seeded(5);
	const list: Mogul[] = [];
	for (let row = 0; row < 28; row++) {
		const v = 0.03 + row * 0.034 + (rand() - 0.5) * 0.02;
		for (let col = 0; col < 8; col++) {
			const u = -0.82 + col * 0.235 + (row % 2) * 0.118 + (rand() - 0.5) * 0.11;
			const gap = rand() < 0.07;
			const size = rand();
			const squash = rand();
			const tilt = round((rand() - 0.5) * 28);
			if (u > 0.86 || gap) continue;
			const p = project(slope, u, v);
			const rx = ((0.095 + size * 0.06) * slope.halfNear) / p.d;
			list.push({ x: p.x, y: p.y, rx, ry: rx * Math.max(0.3, 0.52 + squash * 0.16 - 0.04 * p.d), tilt });
		}
	}
	return list;
}

type Tree = { x: number; y: number; h: number; d: number };

function forest(slope: Slope, seed: number): Tree[] {
	const rand = seeded(seed);
	const trees: Tree[] = [];
	for (const side of [-1, 1]) {
		for (let row = 0; row < 5; row++) {
			for (let v = -0.02 + rand() * 0.03; v < 1.05; v += 0.035 + rand() * 0.03) {
				const p = project(slope, side * (1.08 + row * 0.2 + rand() * 0.1), v);
				trees.push({ x: p.x, y: p.y, h: ((150 + rand() * 70) * (1 + row * 0.12)) / p.d, d: p.d });
			}
		}
	}
	// the tree line where the run rolls over and drops out of sight
	for (let u = -1.5; u <= 1.5; u += 0.11) {
		const p = project(slope, u, 1.04 + rand() * 0.04);
		trees.push({ x: p.x, y: p.y, h: (140 + rand() * 60) / p.d, d: p.d });
	}
	return trees.sort((a, b) => b.d - a.d);
}

/** Snow-laden spruce: four drooping tiers, each with snow along the top of its branches. */
function spruce({ x, y, h }: Tree) {
	const tiers = 4;
	const hw = h * 0.23;
	const right: string[] = [];
	const left: string[] = [];
	let snow = '';
	for (let i = 0; i < tiers; i++) {
		const tip = y - h + (h * 0.92 * (i + 1)) / tiers;
		const notch = tip - h * 0.07;
		const w = (hw * (i + 1.3)) / (tiers + 0.3);
		const inner = w * 0.45;
		right.push(`${x + w} ${tip}`, `${x + inner} ${notch}`);
		left.unshift(`${x - inner} ${notch}`, `${x - w} ${tip}`);
		const prevNotch = i === 0 ? y - h : tip - (h * 0.92) / tiers - h * 0.07;
		const prevInner = i === 0 ? 0 : (hw * (i + 0.3) * 0.45) / (tiers + 0.3);
		const t = Math.max(0.6, h * 0.018);
		snow += `M ${x + prevInner} ${prevNotch} L ${x + w * 0.92} ${tip - t * 0.4} L ${x + w * 0.7} ${tip - t * 2.2} Z `;
		snow += `M ${x - prevInner} ${prevNotch} L ${x - w * 0.92} ${tip - t * 0.4} L ${x - w * 0.7} ${tip - t * 2.2} Z `;
	}
	const trunk = Math.max(0.8, h * 0.03);
	const body = `M ${x} ${y - h} L ${right.join(' L ')} L ${x + trunk} ${y - h * 0.08} L ${x + trunk} ${y} L ${x - trunk} ${y} L ${x - trunk} ${y - h * 0.08} L ${left.join(' L ')} Z`;
	return { body, snow };
}

function runEdge(slope: Slope, u: number, bottom: number) {
	const points = Array.from({ length: 21 }, (_, i) => project(slope, u, i / 20));
	return { points, bottom: { x: points[0].x + (points[0].x - points[1].x) * 2, y: bottom } };
}

/** The forest beside the run: its top is a ragged treeline that drops from the screen edge to the run's far end. */
function hillside(slope: Slope, edge: readonly { x: number; y: number }[], side: -1 | 1, w: number, h: number) {
	const far = edge[edge.length - 1];
	const outer = side < 0 ? -400 : w + 400;
	const startX = side < 0 ? 0 : w;
	const startY = slope.yH - (slope.yNear - slope.yH) * 0.16;
	const rand = seeded(side < 0 ? 11 : 23);
	const tips: string[] = [];
	const steps = 26;
	for (let i = 0; i <= steps; i++) {
		const t = i / steps;
		const x = startX + (far.x - startX) * t;
		const y = round(startY + (far.y - 6 - startY) * t ** 1.2);
		const spike = ((14 + rand() * 12) * (1 - t * 0.7) * h) / 900;
		tips.push(`${x.toFixed(1)} ${(y - spike).toFixed(1)}`, `${(x + ((far.x - startX) / steps) * 0.5).toFixed(1)} ${y.toFixed(1)}`);
	}
	const down = [...edge].reverse().map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
	return `M ${outer} ${h + 400} L ${outer} ${startY} L ${tips.join(' L ')} L ${down.join(' L ')} L ${edge[0].x - side * 4} ${h + 400} Z`;
}

function Ropes({ slope }: { slope: Slope }) {
	const vs = Array.from({ length: 13 }, (_, i) => i * 0.08);
	return (
		<g>
			{[-0.95, 0.95].map((u) => {
				const poles = vs.map((v) => {
					const p = project(slope, u, v);
					return { ...p, top: p.y - 46 / p.d };
				});
				return (
					<g key={u}>
						{poles.slice(1).map((p, i) => {
							const a = poles[i];
							const ay = a.top + 10 / a.d;
							const by = p.top + 10 / p.d;
							return (
								<path
									key={p.y}
									d={`M ${a.x} ${ay} Q ${(a.x + p.x) / 2} ${(ay + by) / 2 + 7 / p.d} ${p.x} ${by}`}
									stroke="#ff6a1f"
									strokeWidth={Math.max(0.7, 3 / a.d)}
									fill="none"
								/>
							);
						})}
						{poles.map((p) => (
							<path key={p.y} d={`M ${p.x} ${p.y} L ${p.x} ${p.top}`} stroke="#d8c07a" strokeWidth={Math.max(0.8, 4.2 / p.d)} strokeLinecap="round" />
						))}
					</g>
				);
			})}
		</g>
	);
}

/** A plain aluminium trail sign on a timber post: black diamond over EXPERT ONLY, snow on the top edge. */
function TrailSign({ x, y, scale }: Layout['sign']) {
	return (
		<g transform={`translate(${x} ${y}) scale(${scale})`}>
			<ellipse cx="2" cy="2" rx="34" ry="7" fill="#c7d4e4" />
			<rect x="-6" y="-104" width="12" height="104" fill="#6a4a30" />
			<rect x="-6" y="-104" width="4" height="104" fill="#8a6644" />
			<rect x="-60" y="-226" width="120" height="124" rx="7" fill="#f6f6f1" />
			<rect x="-60" y="-226" width="120" height="124" rx="7" fill="none" stroke="#c9c9c0" strokeWidth="1.4" />
			<rect x="-54" y="-220" width="108" height="112" rx="4" fill="none" stroke="#141414" strokeWidth="2.4" />
			<path d="M 0 -208 L 27 -181 L 0 -154 L -27 -181 Z" fill="#111" />
			<text x="0" y="-131" textAnchor="middle" fontFamily="'Arial Narrow', 'Helvetica Neue', Arial, sans-serif" fontWeight="700" fontSize="21" letterSpacing="0.5" fill="#111">
				EXPERT
			</text>
			<text x="0" y="-113" textAnchor="middle" fontFamily="'Arial Narrow', 'Helvetica Neue', Arial, sans-serif" fontWeight="700" fontSize="17" letterSpacing="1.5" fill="#111">
				ONLY
			</text>
			{[-214, -114].map((by) => (
				<circle key={by} cx="0" cy={by} r="2" fill="#9a9a92" />
			))}
			<path d="M -63 -224 C -60 -234, -40 -233, -24 -231 C -6 -236, 18 -233, 34 -232 C 48 -235, 62 -232, 63 -224 C 52 -222, 40 -226, 24 -223 C 6 -225, -20 -222, -40 -225 C -52 -222, -60 -221, -63 -224 Z" fill="#fff" />
			<path d="M -58 -224 C -40 -222, 20 -222, 58 -224" stroke="#d5e0ec" strokeWidth="1.2" fill="none" />
		</g>
	);
}

function Slopeside({ layout }: { layout: Layout }) {
	const { slope, w, h } = layout;
	const left = runEdge(slope, -1.02, h + 40);
	const right = runEdge(slope, 1.02, h + 40);
	const run = [left.bottom, ...left.points, ...[...right.points].reverse(), right.bottom].map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L ');
	const far = project(slope, 0, 1);
	const trees = forest(slope, w);
	const bumps = moguls(slope);
	return (
		<>
			<defs>
				<linearGradient id="ski-sky" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#141d2c" />
					<stop offset="0.6" stopColor="#33455e" />
					<stop offset="1" stopColor="#71849e" />
				</linearGradient>
				<linearGradient id="ski-ridge" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#aebdd0" />
					<stop offset="0.35" stopColor="#71839c" />
					<stop offset="1" stopColor="#2f3e52" />
				</linearGradient>
				<linearGradient id="ski-snow" x1="0" y1={far.y} x2="0" y2={h} gradientUnits="userSpaceOnUse">
					<stop offset="0" stopColor="#a8b9ce" />
					<stop offset="0.35" stopColor="#c3d0e0" />
					<stop offset="1" stopColor="#d5dfeb" />
				</linearGradient>
				{/* bumps are soft: a lit crown that fades into the snow, and a shadow that fades the same way */}
				<radialGradient id="ski-mogul" cx="0.4" cy="0.36" r="0.62">
					<stop offset="0" stopColor="#ffffff" />
					<stop offset="0.55" stopColor="#f7fafd" stopOpacity="0.9" />
					<stop offset="1" stopColor="#eef3f9" stopOpacity="0" />
				</radialGradient>
				<radialGradient id="ski-mogul-shadow" cx="0.5" cy="0.5" r="0.5">
					<stop offset="0" stopColor="#5f7aa0" stopOpacity="0.85" />
					<stop offset="0.6" stopColor="#7891b4" stopOpacity="0.5" />
					<stop offset="1" stopColor="#9fb3cc" stopOpacity="0" />
				</radialGradient>
				<linearGradient id="ski-haze" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#8b9bb1" stopOpacity="0" />
					<stop offset="1" stopColor="#8b9bb1" stopOpacity="0.85" />
				</linearGradient>
			</defs>
			<rect x="-400" y="-400" width={w + 800} height={h + 800} fill="url(#ski-sky)" />
			<path d={layout.farRidge} fill="#5b6d86" opacity="0.8" />
			<path d={layout.ridge} fill="url(#ski-ridge)" />
			<rect x="-400" y={far.y - 70} width={w + 800} height="70" fill="url(#ski-haze)" />
			{/* the valley floor far below the bottom of the run */}
			<path d={`M -400 ${far.y + 30} L -400 ${far.y - 54} L ${w + 400} ${far.y - 54} L ${w + 400} ${far.y + 30} Z`} fill="#4b5f70" />
			{/* forested hillsides on both sides, falling toward the run's far end */}
			<path d={hillside(slope, left.points, -1, w, h)} fill="#13221f" />
			<path d={hillside(slope, right.points, 1, w, h)} fill="#13221f" />
			<path d={`M ${run} Z`} fill="url(#ski-snow)" />
			{/* each bump: a blue shadow on its downhill right side, then the lit face */}
			{bumps.map((m) => (
				<ellipse
					key={`s${m.x.toFixed(1)}-${m.y.toFixed(1)}`}
					cx={m.x + m.rx * 0.34}
					cy={m.y + m.ry * 0.58}
					rx={m.rx * 1.08}
					ry={m.ry * 0.95}
					transform={`rotate(${m.tilt} ${m.x} ${m.y})`}
					fill="url(#ski-mogul-shadow)"
				/>
			))}
			{bumps.map((m) => (
				<ellipse key={`b${m.x.toFixed(1)}-${m.y.toFixed(1)}`} cx={m.x} cy={m.y} rx={m.rx} ry={m.ry} transform={`rotate(${m.tilt} ${m.x} ${m.y})`} fill="url(#ski-mogul)" />
			))}
			<Ropes slope={slope} />
			<g>
				{trees.map((t) => {
					const { body, snow } = spruce(t);
					return (
						<g key={`${t.x.toFixed(1)}-${t.y.toFixed(1)}`}>
							<path d={body} fill={t.d > 4 ? '#22352f' : '#173029'} />
							<path d={snow} fill="#dfe8f1" opacity={t.d > 4 ? 0.7 : 0.92} />
						</g>
					);
				})}
			</g>
			<TrailSign {...layout.sign} />
		</>
	);
}

type Flake = { x: number; y: number; r: number; speed: number; sway: number; phase: number };
type Mark = { x: number; y: number; t: number; start: boolean };
type Spray = { x: number; y: number; vx: number; vy: number; t: number };
type Screen = { s: number; ox: number; oy: number; moguls: Mogul[]; run: Path2D; layout: Layout };

const TRAIL_LIFE = 7000;
const TRAIL_FADE = 1800;
const SPRAY_LIFE = 700;
const AUTO_DUR = 2600;

/** Maps the SVG's viewBox onto the canvas the same way preserveAspectRatio slice does. */
function toScreen(layout: Layout, { width, height }: CanvasSize): Screen {
	const s = Math.max(width / layout.w, height / layout.h);
	const ox = (width - layout.w * s) / 2;
	const oy = layout.align.includes('YMax') ? height - layout.h * s : (height - layout.h * s) / 2;
	const map = (p: { x: number; y: number }) => ({ x: ox + p.x * s, y: oy + p.y * s });
	const run = new Path2D();
	const left = runEdge(layout.slope, -0.98, layout.h + 40);
	const right = runEdge(layout.slope, 0.98, layout.h + 40);
	[left.bottom, ...left.points, ...[...right.points].reverse(), right.bottom].map(map).forEach((p, i) => (i ? run.lineTo(p.x, p.y) : run.moveTo(p.x, p.y)));
	run.closePath();
	return { s, ox, oy, layout, run, moguls: moguls(layout.slope).map((m) => ({ ...m, ...map(m), rx: m.rx * s, ry: m.ry * s })) };
}

/** Depth of a screen point on the run, so ski tracks narrow as they head down the hill. */
function depthAt(screen: Screen, y: number) {
	const { yNear, yH } = screen.layout.slope;
	const vy = (y - screen.oy) / screen.s;
	return vy <= yH + 4 ? 99 : Math.max(1, (yNear - yH) / (vy - yH));
}

/** Whether a screen point is on the groomed width of the run, between the ropes. */
function onRun(screen: Screen, x: number, y: number) {
	const { vpX, cxNear, halfNear, depth } = screen.layout.slope;
	const d = depthAt(screen, y);
	const u = (((x - screen.ox) / screen.s - vpX) * d - (cxNear - vpX)) / halfNear - bend((d - 1) / depth);
	return d <= 1 + depth && Math.abs(u) < 0.95;
}

/** A line down the fall line that zig-zags between bumps. */
function autoLine(screen: Screen, s: number) {
	const p = project(screen.layout.slope, Math.sin(s * Math.PI * 7.5) * 0.5, 0.03 + s * 0.85);
	return { x: screen.ox + p.x * screen.s, y: screen.oy + p.y * screen.s };
}

/** Skis go around moguls: a point inside one is pushed out to its rim. */
function aroundMoguls(screen: Screen, x: number, y: number) {
	for (const m of screen.moguls) {
		const nx = (x - m.x) / (m.rx * 1.2);
		const ny = (y - m.y) / (m.ry * 1.2);
		const r = Math.hypot(nx, ny);
		if (r >= 1) continue;
		const k = r < 0.01 ? 1 : 1 / r;
		return { x: m.x + nx * k * m.rx * 1.2 + (r < 0.01 ? m.rx * 1.2 : 0), y: m.y + ny * k * m.ry * 1.2 };
	}
	return { x, y };
}

function drawTrail(ctx: CanvasRenderingContext2D, screen: Screen, marks: readonly Mark[], now: number) {
	ctx.save();
	ctx.clip(screen.run);
	ctx.lineCap = 'round';
	// Each piece runs from the midpoint before a mark to the midpoint after it, bent through the mark,
	// so the line turns in arcs instead of corners. Each ski is the same curve shifted along the normal.
	for (let i = 1; i < marks.length; i++) {
		const a = marks[i - 1];
		const b = marks[i];
		if (b.start) continue;
		const alpha = Math.min(1, (TRAIL_LIFE - (now - b.t)) / TRAIL_FADE);
		if (alpha <= 0) continue;
		const next = marks[i + 1];
		const c = next && !next.start ? next : b;
		const from = a.start ? a : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
		const to = { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 };
		const dx = c.x - a.x;
		const dy = c.y - a.y;
		const len = Math.hypot(dx, dy) || 1;
		const half = Math.min(4.5, Math.max(0.8, (5.5 * screen.s) / depthAt(screen, b.y))) * 0.5;
		const nx = (-dy / len) * half;
		const ny = (dx / len) * half;
		const piece = (k: number) => {
			ctx.beginPath();
			ctx.moveTo(from.x + nx * k, from.y + ny * k);
			ctx.quadraticCurveTo(b.x + nx * k, b.y + ny * k, to.x + nx * k, to.y + ny * k);
			ctx.stroke();
		};
		ctx.strokeStyle = `rgba(120, 146, 184, ${0.16 * alpha})`;
		ctx.lineWidth = half * 3.2;
		piece(0);
		ctx.strokeStyle = `rgba(74, 100, 142, ${0.7 * alpha})`;
		ctx.lineWidth = Math.max(0.8, half * 0.5);
		piece(-1);
		piece(1);
	}
	ctx.restore();
}

function drawFlakes(ctx: CanvasRenderingContext2D, flakes: readonly Flake[]) {
	ctx.fillStyle = '#f3f8ff';
	for (const f of flakes) {
		ctx.globalAlpha = 0.35 + f.r * 0.22;
		ctx.beginPath();
		ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.globalAlpha = 1;
}

export default function SkiScene({ hobby, still }: SceneProps) {
	const narrow = useMediaQuery('(max-width: 767px)');
	const layout = narrow ? LAYOUT.narrow : LAYOUT.wide;
	const rootRef = useRef<HTMLDivElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const screen = useRef<Screen | null>(null);
	const flakes = useRef<Flake[]>([]);
	const marks = useRef<Mark[]>([]);
	const spray = useRef<Spray[]>([]);
	const pointer = useRef<{ x: number; y: number } | null>(null);
	const auto = useRef<number | null>(null);
	const last = useRef(0);
	const [shown, setShown] = useState(false);
	const inView = useInView(rootRef);

	const add = (rawX: number, rawY: number, now: number) => {
		const sc = screen.current;
		if (!sc) return;
		const { x, y } = aroundMoguls(sc, rawX, rawY);
		const list = marks.current;
		const prev = list[list.length - 1];
		const start = !prev || now - prev.t > 160;
		if (prev && !start && Math.hypot(x - prev.x, y - prev.y) < 4) return;
		list.push({ x, y, t: now, start });
		if (list.length > 700) list.splice(0, list.length - 700);
		const before = list[list.length - 3];
		if (start || !prev || !before || prev.start) return;
		// spray off the outside of a tight turn
		const a1 = Math.atan2(prev.y - before.y, prev.x - before.x);
		const a2 = Math.atan2(y - prev.y, x - prev.x);
		const turn = Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1));
		const speed = Math.hypot(x - prev.x, y - prev.y) / Math.max(8, now - prev.t);
		if (Math.abs(turn) < 0.32 || speed < 0.35 || !onRun(sc, x, y)) return;
		const out = -Math.sign(turn);
		const nx = -Math.sin(a2) * out;
		const ny = Math.cos(a2) * out;
		const count = Math.min(14, Math.round(Math.abs(turn) * 10 + speed * 4));
		for (let i = 0; i < count; i++) {
			const push = 70 + Math.random() * 120;
			spray.current.push({ x, y, vx: nx * push + Math.cos(a2) * 30 + (Math.random() - 0.5) * 40, vy: ny * push - 60 - Math.random() * 90, t: now });
		}
	};

	const paint = useCanvas(canvasRef, inView && !still, {
		resize: (size) => {
			screen.current = toScreen(layout, size);
			const count = Math.round(Math.min(220, Math.max(70, (size.width * size.height) / 8000)));
			const rand = seeded(7);
			flakes.current = Array.from({ length: count }, () => ({
				x: rand() * size.width,
				y: rand() * size.height,
				r: 0.6 + rand() ** 2 * 2.2,
				speed: 18 + rand() * 48,
				sway: 0.4 + rand() * 1.2,
				phase: rand() * Math.PI * 2,
			}));
			marks.current = [];
		},
		frame: (ctx, size, now) => {
			const { width, height } = size;
			const sc = screen.current;
			ctx.clearRect(0, 0, width, height);
			if (!sc) return;
			if (still) {
				if (shown) {
					const line = Array.from({ length: 160 }, (_, i) => ({ ...aroundMoguls(sc, autoLine(sc, i / 159).x, autoLine(sc, i / 159).y), t: now, start: i === 0 }));
					drawTrail(ctx, sc, line, now);
				}
				return drawFlakes(ctx, flakes.current);
			}
			const dt = Math.min(50, now - (last.current || now)) / 1000;
			last.current = now;

			if (auto.current !== null) {
				const s = (now - auto.current) / AUTO_DUR;
				if (s >= 1) auto.current = null;
				else {
					const p = autoLine(sc, s);
					add(p.x, p.y, now);
				}
			}
			drawTrail(ctx, sc, marks.current, now);

			spray.current = spray.current.filter((p) => now - p.t < SPRAY_LIFE);
			for (const p of spray.current) {
				p.vy += 300 * dt;
				p.x += p.vx * dt;
				p.y += p.vy * dt;
				const life = 1 - (now - p.t) / SPRAY_LIFE;
				ctx.globalAlpha = 0.5 * life;
				ctx.fillStyle = '#6f88aa';
				ctx.fillRect(p.x + 0.8, p.y + 0.8, 2.2, 2.2);
				ctx.globalAlpha = 0.95 * life;
				ctx.fillStyle = '#ffffff';
				ctx.fillRect(p.x, p.y, 2.2, 2.2);
			}
			ctx.globalAlpha = 1;

			const near = pointer.current;
			for (const f of flakes.current) {
				f.y += f.speed * dt;
				f.x += (8 + Math.sin(f.phase + (now / 1000) * f.sway) * 14) * dt;
				if (near) {
					const dx = f.x - near.x;
					const dy = f.y - near.y;
					const d = Math.hypot(dx, dy);
					if (d < 80 && d > 0.1) {
						const push = ((80 - d) / 80) * 90 * dt;
						f.x += (dx / d) * push;
						f.y += (dy / d) * push;
					}
				}
				if (f.y > height + 4) {
					f.y = -4;
					f.x = Math.random() * width;
				}
				if (f.x > width + 4) f.x = -4;
			}
			drawFlakes(ctx, flakes.current);
			if (marks.current.length && now - marks.current[marks.current.length - 1].t > TRAIL_LIFE) marks.current = [];
		},
	});

	useEffect(() => {
		const canvas = canvasRef.current;
		if (canvas && canvas.clientWidth) screen.current = toScreen(layout, { width: canvas.clientWidth, height: canvas.clientHeight, dpr: 1 });
		marks.current = [];
		paint.current();
	}, [layout, still, shown, paint]);

	const onMove = (e: PointerEvent<HTMLDivElement>) => {
		if (still) return;
		const rect = e.currentTarget.getBoundingClientRect();
		const x = e.clientX - rect.left;
		const y = e.clientY - rect.top;
		const prev = pointer.current;
		pointer.current = { x, y };
		if (!(e.pointerType === 'mouse' || e.buttons > 0 || e.pointerType === 'touch')) return;
		const now = performance.now();
		// Fill long jumps between pointer events so the line still bends around every bump it crosses.
		const t0 = marks.current[marks.current.length - 1]?.t;
		if (prev && t0 !== undefined && now - t0 < 160) {
			const steps = Math.min(12, Math.floor(Math.hypot(x - prev.x, y - prev.y) / 10));
			for (let i = 1; i < steps; i++) add(prev.x + ((x - prev.x) * i) / steps, prev.y + ((y - prev.y) * i) / steps, t0 + ((now - t0) * i) / steps);
		}
		add(x, y, now);
	};

	return (
		<div
			ref={rootRef}
			className="absolute inset-0 touch-pan-y"
			data-cursor={hobby.cursor}
			onPointerMove={onMove}
			onPointerLeave={() => (pointer.current = null)}
			style={{ background: '#141d2c' }}
		>
			<svg
				viewBox={`0 0 ${layout.w} ${layout.h}`}
				preserveAspectRatio={layout.align}
				role="img"
				aria-label="A steep black diamond mogul run seen from the top, between tree lines and orange boundary ropes, with an EXPERT ONLY trail sign"
				className="absolute inset-0 h-full w-full"
			>
				<Slopeside layout={layout} />
			</svg>
			<canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
			<button
				type="button"
				data-cursor={hobby.cursor}
				aria-pressed={still ? shown : undefined}
				onClick={() => (still ? setShown((s) => !s) : (auto.current = performance.now()))}
				className="absolute bottom-6 left-1/2 z-20 -translate-x-1/2 rounded-full border border-white/20 bg-[#141d2c]/75 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-100 backdrop-blur transition-colors hover:border-white/40 md:bottom-auto md:left-[max(2rem,calc((100%-72rem)/2+2rem))] md:top-[calc(50%+7.5rem)] md:translate-x-0"
			>
				{still ? (shown ? 'Smooth it over' : 'Carve a line') : 'Carve one for me'}
			</button>
		</div>
	);
}
