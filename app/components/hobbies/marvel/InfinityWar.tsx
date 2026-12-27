'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useMediaQuery } from '../../hooks';
import { useCanvas } from '../useCanvas';
import { drawDust, prepareDust, type Dust, type DustTiming } from './dust';
import styles from './infinity-war.module.css';
import { Stone, StoneDefs, type StoneName } from './stones';
import type { ChapterArtProps } from './types';

type Phase = 'rest' | 'flash' | 'dust' | 'settle';

/** The snap: flash, then the Iron Spider mask goes first, then the caption, then the gauntlet. */
const FLASH = 620;
const TIMING: DustTiming = {
	delays: { mask: 0, caption: 520, gauntlet: 900 },
	spread: 1250,
	drift: 1150,
	hold: 380,
	returnSpread: 800,
	returnDrift: 950,
};
const FADE_BACK = 360;

const SERIF = "Georgia, 'Times New Roman', serif";
const KNUCKLE = 240;

// Back of Thanos's left hand: pinky on the left, thumb on the right. Stones sit on the first plate of each finger.
const FINGERS: readonly { cx: number; w: number; top: number; angle: number; stone: StoneName }[] = [
	{ cx: 82, w: 48, top: 120, angle: -10, stone: 'soul' },
	{ cx: 130, w: 54, top: 60, angle: -3.5, stone: 'reality' },
	{ cx: 182, w: 56, top: 34, angle: 1.5, stone: 'space' },
	{ cx: 232, w: 52, top: 66, angle: 7, stone: 'power' },
];

const GOLD = {
	hi: '#f6dc92',
	light: '#dcb25a',
	mid: '#b98a35',
	deep: '#87591a',
	bronze: '#5e3c0e',
	relief: '#2f1d04',
	edge: '#211403',
};

function Relief({ d, width = 2 }: { d: string; width?: number }) {
	return (
		<g fill="none" strokeLinecap="round" strokeLinejoin="round">
			<path d={d} stroke={GOLD.relief} strokeOpacity="0.9" strokeWidth={width} />
			<path d={d} stroke={GOLD.hi} strokeOpacity="0.5" strokeWidth={width * 0.5} transform="translate(-1 -1.2)" />
		</g>
	);
}

type FingerProps = { cx: number; w: number; top: number; base: number; segments: 2 | 3; stone: StoneName };

/** One armoured finger drawn upright, knuckle at `base`. Plates overlap toward the hand like the film prop. */
function Finger({ cx, w, top, base, segments, stone }: FingerProps) {
	const length = base - top;
	const joints = (segments === 3 ? [0.4, 0.69] : [0.54]).map((f) => base - length * f);
	const bounds = [top, ...[...joints].reverse(), base];
	const widths = segments === 3 ? [0.8, 0.9, 1] : [0.86, 1];
	const plates = bounds.slice(0, -1).map((y0, i) => ({ y0, y1: bounds[i + 1], hw: (w * widths[i]) / 2 }));
	const proximal = plates[plates.length - 1];
	// The thumb's base plate hides its proximal segment, so its stone sits just past the joint, where the prop's Time Stone is.
	const stoneY = segments === 2 ? joints[0] - 18 : (proximal.y0 + proximal.y1) / 2 + 4;
	return (
		<g>
			{plates.map(({ y0, y1, hw }, i) => {
				const d =
					i === 0
						? `M ${cx - hw} ${y1 + 6} L ${cx - hw} ${y0 + hw * 0.9} Q ${cx - hw} ${y0 - 2} ${cx} ${y0 - 6} Q ${cx + hw} ${y0 - 2} ${cx + hw} ${y0 + hw * 0.9} L ${cx + hw} ${y1 + 6} Z`
						: `M ${cx - hw} ${y1 + 6} L ${cx - hw * 1.02} ${y0 + 6} Q ${cx} ${y0 - 10} ${cx + hw * 1.02} ${y0 + 6} L ${cx + hw} ${y1 + 6} Z`;
				return (
					<g key={i}>
						<path d={d} fill="url(#iw-cyl)" stroke={GOLD.edge} strokeWidth="1.2" />
						<Relief d={`M ${cx} ${y0 + (i === 0 ? 16 : 12)} L ${cx} ${y1 - 6}`} width={1.8} />
						{i > 0 && <path d={`M ${cx - hw * 0.9} ${y0 + 7} Q ${cx} ${y0 - 7} ${cx + hw * 0.9} ${y0 + 7}`} stroke={GOLD.hi} strokeOpacity="0.65" strokeWidth="1.6" fill="none" />}
					</g>
				);
			})}
			{joints.map((y, i) => {
				const hw = (w * (segments === 3 ? [0.95, 0.85][i] : 0.93)) / 2;
				return (
					<g key={y}>
						<ellipse cx={cx} cy={y + 2} rx={hw * 1.08} ry={8} fill={GOLD.edge} opacity="0.55" />
						<ellipse cx={cx} cy={y} rx={hw * 1.05} ry={7.5} fill="url(#iw-dome)" stroke={GOLD.edge} strokeWidth="1" />
						<ellipse cx={cx - hw * 0.25} cy={y - 3} rx={hw * 0.45} ry={2} fill="#fff6d6" opacity="0.6" />
					</g>
				);
			})}
			<path d={`M ${cx - w * 0.2} ${top + w * 0.5} L ${cx - w * 0.2} ${base - 14}`} stroke="#fff8e0" strokeOpacity="0.38" strokeWidth="3" strokeLinecap="round" />
			<Stone cx={cx} cy={stoneY} rx={w * 0.22} ry={w * 0.2} name={stone} prefix="iw" setting="url(#iw-band)" flareClass={styles.flare} />
		</g>
	);
}

function Gauntlet() {
	const plate = 'M 48 236 C 42 300, 54 386, 84 438 L 240 438 C 266 390, 278 306, 272 236 Q 160 220 48 236 Z';
	const cuff = 'M 80 450 L 244 450 C 256 500, 270 560, 280 626 L 44 626 C 54 560, 68 500, 80 450 Z';
	const wave = Array.from({ length: 13 }, (_, i) => `${i ? 't' : 'q 6.5 -9'} 13 0`).join(' ');
	return (
		<g>
			{/* forearm cuff */}
			<g mask="url(#iw-cuff-fade)">
				<path d={cuff} fill="url(#iw-plate)" stroke={GOLD.edge} strokeWidth="1.2" />
				<path d={cuff} fill="url(#iw-side)" />
				{[474, 516, 556, 598].map((y) => {
					const spread = (y - 450) * 0.2;
					return (
						<g key={y}>
							<path d={`M ${80 - spread} ${y} Q 162 ${y + 10} ${244 + spread} ${y}`} stroke={GOLD.relief} strokeWidth="3.4" fill="none" />
							<path d={`M ${80 - spread} ${y + 3} Q 162 ${y + 13} ${244 + spread} ${y + 3}`} stroke={GOLD.hi} strokeOpacity="0.5" strokeWidth="1.4" fill="none" />
						</g>
					);
				})}
				<Relief d={`M 78 ${498} ${wave}`} width={1.6} />
				<Relief d={`M 72 ${540} ${wave}`} width={1.6} />
				{Array.from({ length: 11 }, (_, i) => (
					<Relief key={i} d={`M ${76 + i * 17} 568 L ${73 + i * 17.6} 590`} width={1.4} />
				))}
				<path d="M 155 452 L 169 452 L 167 620 L 157 620 Z" fill={GOLD.bronze} opacity="0.55" />
				<Relief d="M 155 454 L 157 618" width={1.8} />
				<Relief d="M 169 454 L 167 618" width={1.8} />
			</g>
			{/* wrist ring */}
			<rect x="70" y="430" width="184" height="24" rx="9" fill="url(#iw-band)" stroke={GOLD.edge} strokeWidth="1.2" />
			<rect x="78" y="433" width="168" height="2.4" rx="1" fill={GOLD.hi} opacity="0.65" />
			{[92, 127, 162, 197, 232].map((x) => (
				<g key={x}>
					<circle cx={x} cy={442} r={4.4} fill="url(#iw-rivet)" stroke={GOLD.edge} strokeWidth="0.8" />
					<circle cx={x - 1.3} cy={440.6} r={1.4} fill="#fff" opacity="0.75" />
				</g>
			))}

			{/* thumb and its base plate, behind the back plate */}
			<g className={styles.thumb}>
				<g transform="rotate(38 262 398)">
					<Finger cx={262} w={56} top={238} base={398} segments={2} stone="time" />
				</g>
			</g>
			<path d="M 250 292 C 284 300, 302 338, 298 374 C 294 404, 276 426, 248 436 Z" fill="url(#iw-plate)" stroke={GOLD.edge} strokeWidth="1.2" />
			<Relief d="M 262 318 C 284 334, 288 372, 270 404" width={2} />

			{/* back plate */}
			<path d={plate} fill="url(#iw-plate)" stroke={GOLD.edge} strokeWidth="1.4" />
			<path d={plate} fill="url(#iw-side)" />
			<path d={plate} fill="url(#iw-sheen)" />
			{FINGERS.map(({ cx }) => {
				const tx = 161 + (cx - 161) * 0.22;
				return (
					<g key={cx}>
						<path d={`M ${cx - 10} 262 Q ${(cx + tx) / 2 - 8} 286 ${tx - 4} 300 L ${tx + 4} 300 Q ${(cx + tx) / 2 + 8} 286 ${cx + 10} 262 Z`} fill={GOLD.bronze} opacity="0.35" />
						<Relief d={`M ${cx} 258 Q ${(cx + tx) / 2} 284 ${tx} 300`} width={2.6} />
					</g>
				);
			})}
			<Relief d="M 64 266 C 62 318, 72 382, 94 424" width={2.6} />
			<Relief d="M 256 266 C 260 318, 250 382, 228 424" width={2.6} />
			<Relief d="M 104 426 Q 161 406 218 426" width={2.2} />
			{/* Mind Stone setting */}
			<path d="M 161 266 C 198 290, 210 330, 200 356 C 192 378, 178 394, 161 410 C 144 394, 130 378, 122 356 C 112 330, 124 290, 161 266 Z" fill="url(#iw-band)" stroke={GOLD.edge} strokeWidth="1.6" />
			<path d="M 161 278 C 190 298, 198 330, 190 352 C 184 370, 174 382, 161 396 C 148 382, 138 370, 132 352 C 124 330, 132 298, 161 278 Z" fill="none" stroke={GOLD.hi} strokeOpacity="0.45" strokeWidth="1.4" />
			<path d="M 161 266 L 161 254 M 161 410 L 161 424 M 200 342 L 214 340 M 122 342 L 108 340" stroke={GOLD.relief} strokeWidth="2.4" strokeLinecap="round" />
			<Stone cx={161} cy={338} rx={25} ry={32} name="mind" prefix="iw" setting="url(#iw-band)" flareClass={styles.flare} />

			{/* fingers, then the knuckle domes over their bases */}
			{FINGERS.map(({ cx, w, top, angle, stone }) => (
				<g key={cx} className={cx === 182 ? styles.middle : undefined}>
					<g transform={`rotate(${angle} ${cx} ${KNUCKLE})`}>
						<Finger cx={cx} w={w} top={top} base={KNUCKLE + 10} segments={3} stone={stone} />
					</g>
				</g>
			))}
			{FINGERS.map(({ cx, w }) => (
				<g key={cx}>
					<ellipse cx={cx} cy={KNUCKLE + 14} rx={w * 0.56} ry={13} fill={GOLD.edge} opacity="0.5" />
					<ellipse cx={cx} cy={KNUCKLE + 10} rx={w * 0.55} ry={12.5} fill="url(#iw-dome)" stroke={GOLD.edge} strokeWidth="1.2" />
					<ellipse cx={cx - w * 0.14} cy={KNUCKLE + 5} rx={w * 0.26} ry={3.2} fill="#fff6d6" opacity="0.6" />
				</g>
			))}
			<g data-no-dust>
				<rect className={styles.ring} x="26" y="20" width="284" height="610" rx="14" fill="none" stroke={GOLD.light} strokeWidth="2" strokeDasharray="5 7" opacity="0" />
			</g>
		</g>
	);
}

const MASK = 'M 110 12 C 170 12, 200 60, 198 120 C 196 182, 164 238, 110 256 C 56 238, 24 182, 22 120 C 20 60, 50 12, 110 12 Z';

const WEB = (() => {
	const cx = 110;
	const cy = 132;
	const at = (a: number, r: number) => `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r * 1.12).toFixed(1)}`;
	const n = 16;
	const angles = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + 0.09);
	let d = angles.map((a) => `M ${at(a, 10)} L ${at(a, 190)}`).join(' ');
	for (const r of [18, 34, 52, 72, 94, 118, 144]) {
		angles.forEach((a, i) => {
			const b = angles[(i + 1) % n] + (i === n - 1 ? Math.PI * 2 : 0);
			d += ` M ${at(a, r)} Q ${at((a + b) / 2, r * 0.86)} ${at(b, r)}`;
		});
	}
	return d;
})();

// Viewer's left lens; the right one is mirrored about x = 110. Angular, swept up toward the temple.
const LENS = 'M 103 138 L 64 98 Q 50 88 40 96 Q 34 104 38 122 Q 46 146 76 154 Q 98 158 103 138 Z';

function IronSpiderMask() {
	return (
		<g>
			<path d={MASK} fill="url(#iw-spidey)" stroke="#2a0306" strokeWidth="1.4" />
			<path d={WEB} clipPath="url(#iw-mask-clip)" fill="none" stroke="#0e0506" strokeOpacity="0.92" strokeWidth="1.3" />
			<path d={MASK} fill="url(#iw-mask-shade)" />
			<path d={MASK} fill="url(#iw-mask-gloss)" />
			<path d="M 56 50 Q 86 24 126 26" stroke="#fff" strokeOpacity="0.6" strokeWidth="4" strokeLinecap="round" fill="none" />
			{[0, 1].map((mirror) => (
				<g key={mirror} transform={mirror ? 'translate(220 0) scale(-1 1)' : undefined}>
					<path d={LENS} fill="#09090b" stroke="#09090b" strokeWidth="13" strokeLinejoin="miter" strokeMiterlimit="6" />
					<path d={LENS} fill="none" stroke="#d9b062" strokeWidth="2.6" strokeLinejoin="miter" strokeMiterlimit="6" />
					<path d={LENS} fill="url(#iw-lens)" />
					<path d="M 50 104 Q 54 96 62 100" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" />
				</g>
			))}
		</g>
	);
}

function Defs() {
	return (
		<defs>
			<StoneDefs prefix="iw" />
			<linearGradient id="iw-cyl" x1="0" y1="0" x2="1" y2="0">
				<stop offset="0" stopColor="#3a2305" />
				<stop offset="0.14" stopColor={GOLD.deep} />
				<stop offset="0.34" stopColor={GOLD.hi} />
				<stop offset="0.47" stopColor={GOLD.light} />
				<stop offset="0.72" stopColor={GOLD.deep} />
				<stop offset="1" stopColor="#2e1b03" />
			</linearGradient>
			<linearGradient id="iw-plate" x1="0" y1="0" x2="0.55" y2="1">
				<stop offset="0" stopColor="#eccf82" />
				<stop offset="0.4" stopColor={GOLD.mid} />
				<stop offset="1" stopColor="#523408" />
			</linearGradient>
			<radialGradient id="iw-dome" cx="0.4" cy="0.3" r="0.8">
				<stop offset="0" stopColor="#fbe7a6" />
				<stop offset="0.45" stopColor={GOLD.mid} />
				<stop offset="1" stopColor="#4a2e06" />
			</radialGradient>
			<linearGradient id="iw-side" x1="0" y1="0" x2="1" y2="0">
				<stop offset="0" stopColor="#140c02" stopOpacity="0.62" />
				<stop offset="0.22" stopColor="#140c02" stopOpacity="0" />
				<stop offset="0.68" stopColor="#fff" stopOpacity="0.08" />
				<stop offset="1" stopColor="#140c02" stopOpacity="0.6" />
			</linearGradient>
			<linearGradient id="iw-sheen" x1="0" y1="0" x2="1" y2="0.6">
				<stop offset="0.18" stopColor="#fff" stopOpacity="0" />
				<stop offset="0.3" stopColor="#fff" stopOpacity="0.32" />
				<stop offset="0.42" stopColor="#fff" stopOpacity="0" />
			</linearGradient>
			<linearGradient id="iw-band" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stopColor="#e2b862" />
				<stop offset="0.5" stopColor="#8a5d18" />
				<stop offset="1" stopColor="#3f2805" />
			</linearGradient>
			<radialGradient id="iw-rivet" cx="0.35" cy="0.35" r="0.7">
				<stop offset="0" stopColor="#fff3c4" />
				<stop offset="1" stopColor="#6e4a10" />
			</radialGradient>
			<radialGradient id="iw-spidey" cx="0.36" cy="0.3" r="0.85">
				<stop offset="0" stopColor="#ff4b52" />
				<stop offset="0.45" stopColor="#c8162a" />
				<stop offset="1" stopColor="#5a0610" />
			</radialGradient>
			<linearGradient id="iw-mask-gloss" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0.12" stopColor="#fff" stopOpacity="0" />
				<stop offset="0.24" stopColor="#fff" stopOpacity="0.2" />
				<stop offset="0.34" stopColor="#fff" stopOpacity="0" />
				<stop offset="0.7" stopColor="#ff9aa0" stopOpacity="0" />
				<stop offset="0.82" stopColor="#ff9aa0" stopOpacity="0.14" />
				<stop offset="0.92" stopColor="#ff9aa0" stopOpacity="0" />
			</linearGradient>
			<radialGradient id="iw-mask-shade" cx="0.5" cy="0.45" r="0.6">
				<stop offset="0.7" stopColor="#000" stopOpacity="0" />
				<stop offset="1" stopColor="#000" stopOpacity="0.55" />
			</radialGradient>
			<linearGradient id="iw-lens" x1="0" y1="0" x2="0.4" y2="1">
				<stop offset="0" stopColor="#ffffff" />
				<stop offset="0.6" stopColor="#e9eef4" />
				<stop offset="1" stopColor="#b9c3cf" />
			</linearGradient>
			<clipPath id="iw-mask-clip">
				<path d={MASK} />
			</clipPath>
			<linearGradient id="iw-fade" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0.55" stopColor="#fff" />
				<stop offset="1" stopColor="#000" />
			</linearGradient>
			<mask id="iw-cuff-fade" maskUnits="userSpaceOnUse" x="0" y="440" width="320" height="200">
				<rect x="0" y="440" width="320" height="200" fill="url(#iw-fade)" />
			</mask>
		</defs>
	);
}

const LAYOUT = {
	wide: { viewBox: '0 0 900 680', hand: 'translate(168 4)', mask: 'translate(574 282)', stand: 'translate(574 282)', caption: { x: 450, y: 664, size: 25 } },
	narrow: { viewBox: '0 0 400 560', hand: 'translate(24 0) scale(0.8)', mask: 'translate(262 290) scale(0.6)', stand: 'translate(262 290) scale(0.6)', caption: { x: 200, y: 542, size: 17 } },
} as const;

export default function InfinityWar({ chapter, still, live }: ChapterArtProps) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const svgRef = useRef<SVGSVGElement>(null);
	const dust = useRef<Dust | null>(null);
	const clickedAt = useRef(0);
	const dustAt = useRef(0);
	const [phase, setPhase] = useState<Phase>('rest');
	const [snapped, setSnapped] = useState(false);
	const narrow = useMediaQuery('(max-width: 767px)');
	const layout = narrow ? LAYOUT.narrow : LAYOUT.wide;

	const paint = useCanvas(canvasRef, live && phase !== 'rest', {
		resize: () => {
			dust.current = null;
		},
		frame: (ctx, size, now) => {
			ctx.clearRect(0, 0, size.width, size.height);
			if (phase === 'rest') return;
			if (phase === 'flash') {
				if (dust.current && now - clickedAt.current >= FLASH) {
					dustAt.current = now;
					setPhase('dust');
				} else if (now - clickedAt.current > FLASH + 2500) setPhase('rest');
				return;
			}
			const d = dust.current;
			if (!d) return setPhase('rest');
			const t = now - dustAt.current;
			drawDust(ctx, d, Math.min(t, d.settleAt), TIMING);
			if (phase === 'dust' && t >= d.settleAt) setPhase('settle');
			if (phase === 'settle' && t >= d.settleAt + FADE_BACK) setPhase('rest');
		},
	});

	useEffect(() => {
		if (!live) setPhase('rest');
	}, [live]);

	useEffect(() => {
		if (phase === 'rest') paint.current();
	}, [phase, paint]);

	useEffect(() => {
		dust.current = null;
	}, [narrow]);

	const prepare = async () => {
		const svg = svgRef.current;
		const canvas = canvasRef.current;
		if (!svg || !canvas || dust.current) return;
		const s = svg.getBoundingClientRect();
		const c = canvas.getBoundingClientRect();
		dust.current = await prepareDust(svg, s.left - c.left, s.top - c.top, TIMING);
	};

	const snap = () => {
		if (still) return setSnapped((v) => !v);
		if (phase !== 'rest') return;
		clickedAt.current = performance.now();
		setPhase('flash');
		prepare().catch(() => setPhase('rest'));
	};

	const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
		if (e.key !== 'Enter' && e.key !== ' ') return;
		e.preventDefault();
		snap();
	};

	return (
		<div className="absolute inset-0">
			<svg
				ref={svgRef}
				viewBox={layout.viewBox}
				preserveAspectRatio="xMidYMid meet"
				className={`${styles.art} absolute inset-0 h-full w-full overflow-visible`}
				data-phase={phase}
				data-snapped={(still && snapped) || undefined}
			>
				<Defs />
				<g transform={layout.stand}>
					<path d="M 96 232 L 124 232 L 128 296 L 92 296 Z" fill="#1a1620" />
					<rect x="96" y="232" width="4" height="64" fill="#3b3444" />
					<rect x="44" y="294" width="132" height="14" rx="3" fill="#121017" />
					<rect x="44" y="294" width="132" height="1.5" fill="#3a3342" />
					<ellipse cx="110" cy="312" rx="80" ry="5" fill="#000" opacity="0.45" />
				</g>
				<g transform={layout.mask} data-dust="mask">
					<IronSpiderMask />
				</g>
				<g transform={layout.hand}>
					<g
						data-dust="gauntlet"
						role="button"
						tabIndex={0}
						aria-label="Snap the Infinity Gauntlet"
						aria-pressed={still ? snapped : undefined}
						data-cursor="Snap"
						className={styles.hand}
						onClick={snap}
						onKeyDown={onKeyDown}
					>
						<rect x="30" y="24" width="262" height="606" fill="transparent" />
						<Gauntlet />
					</g>
				</g>
				<text
					data-dust="caption"
					x={layout.caption.x}
					y={layout.caption.y}
					textAnchor="middle"
					fill="#ece3d1"
					fontSize={layout.caption.size}
					fontStyle="italic"
					fontFamily={SERIF}
				>
					{`\u201C${chapter.caption}\u201D`}
				</text>
			</svg>
			<canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute -left-[12%] -top-[20%] h-[126%] w-[142%]" />
		</div>
	);
}
