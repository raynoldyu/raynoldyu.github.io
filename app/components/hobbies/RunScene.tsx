'use client';

import { motion, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useMediaQuery } from '../hooks';
import type { SceneProps } from './types';

// Toronto from Lake Ontario at dawn, west on the left. One unit is about a metre on the CN Tower (553 m drawn 520 tall),
// with the waterfront squeezed so Humber Bay and Sugar Beach both fit.
const SHORE = 660;
const ROUTE_COLOR = '#ff8a4c';

// The Martin Goodman Trail, west to east: over the Humber Bay Arch Bridge, past Ontario Place, Harbourfront, then Sugar Beach.
const ROUTE =
	'M 112 670 C 150 668, 172 654, 196 650 Q 262 638 328 650 C 352 655, 372 667, 410 672 S 500 684, 560 680 S 680 671, 760 674 S 900 683, 980 678 S 1150 669, 1250 674 S 1390 681, 1500 670';

type Place = { label: string; x: number };
const PLACES: readonly Place[] = [
	{ label: 'Humber Bay Arch Bridge', x: 262 },
	{ label: 'Ontario Place', x: 520 },
	{ label: 'Harbourfront', x: 968 },
	{ label: 'Sugar Beach', x: 1455 },
];
// Advance of one mono capital (0.6em) plus the labels' 0.12em letter spacing.
const MONO_EM = 0.72;

const LAYOUT = {
	// The view starts 80 units above the sky origin so the low west skyline sits under the heading, not behind it.
	wide: { top: -80, width: 1600, height: 1000, label: 13 },
	// Phones see a 720-unit window that follows the runner; the still card frames the tower and downtown.
	narrow: { top: 0, width: 720, height: 950, label: 22, stillX: 790 },
} as const;

// [x, width, top] silhouettes standing on y = base.
type Block = readonly [x: number, w: number, top: number];
const HUMBER_SHORES: readonly Block[] = [
	[38, 26, 548],
	[68, 22, 526],
	[94, 30, 556],
	[128, 24, 534],
	[156, 28, 560],
];
const WEST_LOWRISE: readonly Block[] = [
	[344, 40, 624],
	[388, 30, 632],
	[420, 26, 618],
	[612, 30, 616],
];
const CITYPLACE: readonly Block[] = [
	[640, 22, 522],
	[664, 26, 490],
	[694, 20, 508],
	[716, 28, 472],
	[748, 24, 496],
	[774, 22, 516],
];
const DOWNTOWN: readonly Block[] = [
	[1040, 30, 548],
	[1072, 26, 468],
	[1142, 30, 432],
	[1176, 26, 478],
	[1206, 36, 452],
	[1246, 24, 502],
	[1272, 30, 482],
	[1306, 26, 534],
	[1336, 24, 566],
	[1364, 30, 604],
];
const HARBOURFRONT: readonly Block[] = [
	[820, 34, 628],
	[858, 26, 622],
	[1018, 40, 606],
	[1060, 34, 618],
	[1100, 30, 600],
	[1290, 34, 612],
];

const SUN = { x: 1528, r: 30 };

function Windows({ blocks, base, seed }: { blocks: readonly Block[]; base: number; seed: number }) {
	const lit: { x: number; y: number }[] = [];
	blocks.forEach(([x, w, top], b) => {
		for (let y = top + 10; y < base - 8; y += 11) {
			for (let cx = x + 4; cx < x + w - 4; cx += 6) {
				if ((Math.floor(cx) * 31 + Math.floor(y) * 17 + b * 7 + seed) % 23 < 2) lit.push({ x: cx, y });
			}
		}
	});
	return (
		<g fill="#ffcf8a" opacity="0.7">
			{lit.map(({ x, y }) => (
				<rect key={`${x}-${y}`} x={x} y={y} width="2.6" height="3.4" />
			))}
		</g>
	);
}

function Blocks({ blocks, base, fill = 'url(#run-bldg)' }: { blocks: readonly Block[]; base: number; fill?: string }) {
	return (
		<g>
			{blocks.map(([x, w, top]) => (
				<g key={x}>
					<rect x={x} y={top} width={w} height={base - top} fill={fill} />
					<rect x={x + w - 3} y={top} width="3" height={base - top} fill="#c97a6a" opacity="0.28" />
				</g>
			))}
		</g>
	);
}

/** CN Tower, centred on x = 1012, base at 652, antenna tip at 132. Proportions follow the real heights. */
function CnTower({ light }: { light: MotionValue<string> }) {
	return (
		<g>
			{/* antenna (102 m) */}
			<path d="M 1011 132 L 1013 132 L 1015.2 226 L 1008.8 226 Z" fill="#d9dbe6" />
			{[150, 172, 196, 214].map((y) => (
				<rect key={y} x="1008" y={y} width="8" height="2.4" fill="#8f92a8" />
			))}
			{/* SkyPod (447 m) */}
			<rect x="1005" y="224" width="14" height="6" rx="2" fill="#2c3150" />
			<rect x="1004" y="230" width="16" height="6" rx="2.5" fill="#cfccd6" />
			<motion.rect x="1005" y="236" width="14" height="2" style={{ fill: light }} />
			{/* upper shaft */}
			<path d="M 1008 238 L 1016 238 L 1017 300 L 1007 300 Z" fill="#8a8494" />
			<path d="M 1012 238 L 1016 238 L 1017 300 L 1012 300 Z" fill="#b99a98" opacity="0.6" />
			{/* main pod (342 to 368 m) */}
			<rect x="999" y="298" width="26" height="10" rx="4" fill="#3b3f5c" />
			<rect x="993" y="306" width="38" height="12" rx="3" fill="#22263f" />
			<rect x="995" y="309" width="34" height="2" fill="#ffcf8a" opacity="0.45" />
			<rect x="989" y="316" width="46" height="20" rx="6" fill="#d4cfd8" />
			<rect x="1012" y="316" width="23" height="20" rx="6" fill="#f0c6aa" opacity="0.45" />
			<motion.rect x="989" y="333" width="46" height="3" rx="1.5" style={{ fill: light }} />
			<rect x="992" y="334" width="40" height="9" rx="2" fill="#262a44" />
			<motion.rect x="994" y="337" width="36" height="2" style={{ fill: light }} opacity="0.85" />
			<path d="M 994 343 L 1030 343 L 1021 355 L 1003 355 Z" fill="#a49dac" />
			{/* lower shaft, shadowed west face and dawn-lit east face, LED strip down the core */}
			<path d="M 1004 354 L 1020 354 L 1031 652 L 993 652 Z" fill="#7d7789" />
			<path d="M 1012 354 L 1020 354 L 1031 652 L 1012 652 Z" fill="#c6a29c" opacity="0.55" />
			<motion.path d="M 1012 356 L 1012 650" strokeWidth="1.6" style={{ stroke: light }} opacity="0.9" />
		</g>
	);
}

function RogersCentre() {
	return (
		<g>
			<rect x="796" y="620" width="184" height="32" fill="#2a2b45" />
			{[812, 836, 860, 884, 908, 932, 956].map((x) => (
				<rect key={x} x={x} y="624" width="10" height="24" fill="#1a1b30" />
			))}
			<path d="M 790 622 C 798 584, 852 566, 888 566 C 924 566, 978 584, 986 622 Z" fill="url(#run-dome)" />
			<path d="M 808 622 C 816 594, 856 580, 888 580 C 920 580, 960 594, 968 622" fill="none" stroke="#8d8aa2" strokeWidth="1.4" />
			<path d="M 834 622 C 842 602, 866 594, 888 594 C 910 594, 934 602, 942 622" fill="none" stroke="#8d8aa2" strokeWidth="1.2" />
			<path d="M 888 566 L 888 622" stroke="#8d8aa2" strokeWidth="1" opacity="0.6" />
			<rect x="786" y="620" width="204" height="4" rx="2" fill="#bdb6c8" />
		</g>
	);
}

function HumberArch() {
	// White tied arch at the mouth of the Humber River; the trail runs over its deck.
	// Rounded so the server and the browser print the same path (Math.sin can differ in the last bit).
	const lift = (t: number, height: number) => Math.round(Math.sin(Math.PI * t) * height * 10) / 10;
	const hangers = Array.from({ length: 13 }, (_, i) => (i + 1) / 14);
	return (
		<g stroke="#ece8f0" fill="none" strokeLinecap="round">
			{hangers.map((t) => (
				<path key={t} d={`M ${192 + t * 140} ${650 - lift(t, 58)} L ${192 + t * 140} ${648 - lift(t, 6)}`} strokeWidth="0.8" opacity="0.7" />
			))}
			<path d="M 192 650 C 214 600, 238 592, 262 592 C 286 592, 310 600, 332 650" strokeWidth="4" />
			<path d="M 186 652 Q 262 640 338 652" strokeWidth="3" />
		</g>
	);
}

function OntarioPlace() {
	const dome = { x: 500, y: 664, r: 30 };
	return (
		<g>
			<rect x="460" y="662" width="100" height="4" fill="#3a3550" />
			<path d={`M ${dome.x - dome.r} ${dome.y} A ${dome.r} ${dome.r} 0 0 1 ${dome.x + dome.r} ${dome.y} Z`} fill="#b9b3c6" />
			{/* geodesic panels on the Cinesphere */}
			<g stroke="#6d6882" strokeWidth="0.8" fill="none">
				<path d="M 474 650 L 526 650 M 482 640 L 518 640 M 492 636 L 470 664 M 508 636 L 530 664 M 500 634 L 486 664 M 500 634 L 514 664 M 482 640 L 494 664 M 518 640 L 506 664" />
			</g>
			<path d={`M ${dome.x} ${dome.y - dome.r} A ${dome.r} ${dome.r} 0 0 1 ${dome.x + dome.r} ${dome.y} L ${dome.x} ${dome.y} Z`} fill="#f0c6aa" opacity="0.3" />
			{/* pods on their steel trusses */}
			{[548, 580].map((x) => (
				<g key={x}>
					<path d={`M ${x + 4} 664 L ${x + 10} 640 L ${x + 16} 664 M ${x + 7} 652 L ${x + 13} 652`} stroke="#8f89a2" strokeWidth="1.2" fill="none" />
					<path d={`M ${x - 2} 640 L ${x + 22} 640 L ${x + 26} 630 L ${x + 18} 622 L ${x + 2} 622 L ${x - 6} 630 Z`} fill="#d7d2de" />
					<rect x={x + 1} y="628" width="18" height="3" fill="#2a2d48" />
				</g>
			))}
		</g>
	);
}

function SugarBeach() {
	const umbrellas = [1410, 1424, 1438, 1452, 1466, 1480, 1494, 1506];
	return (
		<g>
			<path d="M 1398 660 L 1402 652 L 1512 652 L 1516 660 Z" fill="#d9c3a6" />
			{umbrellas.map((x, i) => {
				const y = 640 + (i % 2) * 3;
				return (
					<g key={x}>
						<path d={`M ${x} ${y} L ${x} ${y + 13}`} stroke="#efe6e0" strokeWidth="1.1" />
						<path d={`M ${x - 8.5} ${y + 1.5} Q ${x} ${y - 7.5} ${x + 8.5} ${y + 1.5} Z`} fill="#f7a6c4" />
					</g>
				);
			})}
		</g>
	);
}

function Ferry() {
	// A Toronto Island ferry: white two-deck hull with the dark band at the waterline.
	return (
		<g>
			<path d="M -46 0 L 46 0 L 40 10 L -40 10 Z" fill="#ebe7ef" />
			<rect x="-44" y="6" width="88" height="3" fill="#1d2b4c" />
			<rect x="-36" y="-10" width="72" height="10" fill="#f1edf3" />
			{[-30, -21, -12, -3, 6, 15, 24].map((x) => (
				<rect key={x} x={x} y="-7" width="6" height="4" fill="#2a3150" />
			))}
			<rect x="-24" y="-17" width="48" height="7" fill="#f1edf3" />
			<rect x="-6" y="-23" width="12" height="6" fill="#e3dee8" />
			<rect x="-4" y="-21" width="8" height="2.4" fill="#2a3150" />
		</g>
	);
}

export default function RunScene({ hobby, progress, still }: SceneProps) {
	const narrow = useMediaQuery('(max-width: 767px)');
	const layout = narrow ? LAYOUT.narrow : LAYOUT.wide;
	const svgRef = useRef<SVGSVGElement>(null);
	const routeRef = useRef<SVGPathElement>(null);
	const runnerRef = useRef<SVGGElement>(null);
	const ferryRef = useRef<SVGGElement>(null);
	const labelRefs = useRef<(SVGGElement | null)[]>([]);
	const textRefs = useRef<(SVGTextElement | null)[]>([]);
	const length = useRef(0);
	const [ran, setRan] = useState(false);
	const card = useMotionValue(0);
	const route = still ? card : progress;
	const shown = useTransform(route, [0, 0.005], [0, 1]);
	const light = useTransform(route, [0, 0.35, 0.7, 1], ['#ff3b4e', '#c24fe0', '#4f7dff', '#2fd3c2']);

	const place = (v: number) => {
		const path = routeRef.current;
		if (!path) return;
		if (!length.current) length.current = path.getTotalLength();
		const t = Math.min(1, Math.max(0, v));
		const { x, y } = path.getPointAtLength(length.current * t);
		runnerRef.current?.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
		ferryRef.current?.setAttribute('transform', `translate(${(1250 - 360 * t).toFixed(1)} 772)`);
		const x0 = !narrow ? 0 : still ? LAYOUT.narrow.stillX : Math.min(1600 - LAYOUT.narrow.width, Math.max(0, x - LAYOUT.narrow.width * 0.42));
		const x1 = x0 + layout.width;
		if (narrow) svgRef.current?.setAttribute('viewBox', `${x0.toFixed(1)} 0 ${layout.width} ${layout.height}`);
		// A label shows once the runner passes its place and only while the place is in frame; the text slides to stay inside the frame.
		PLACES.forEach((p, i) => {
			const label = labelRefs.current[i];
			if (label) label.style.opacity = x >= p.x - 6 && p.x > x0 && p.x < x1 ? '1' : '0';
			const half = (p.label.length * MONO_EM * layout.label) / 2 + 10;
			textRefs.current[i]?.setAttribute('x', Math.min(x1 - half, Math.max(x0 + half, p.x)).toFixed(1));
		});
	};

	useMotionValueEvent(route, 'change', place);
	useEffect(() => place(route.get()));

	// Phone labels are big enough to collide, so every other one drops a row.
	const labelDrop = (i: number) => (narrow && i % 2 ? layout.label * 1.6 : 0);

	const toggle = () => {
		card.set(ran ? 0 : 1);
		setRan(!ran);
	};

	return (
		<div className="absolute inset-0" style={{ background: '#0b1022' }}>
			<svg
				ref={svgRef}
				viewBox={`0 ${layout.top} ${layout.width} ${layout.height}`}
				preserveAspectRatio="xMidYMax meet"
				role="img"
				aria-label="Toronto across Lake Ontario at dawn: the CN Tower, Rogers Centre and downtown, with the Martin Goodman Trail drawn from the Humber Bay Arch Bridge to Sugar Beach"
				data-cursor={hobby.cursor}
				className="absolute inset-0 h-full w-full"
			>
				<defs>
					<linearGradient id="run-sky" x1="0" y1="0" x2="0" y2={SHORE} gradientUnits="userSpaceOnUse">
						<stop offset="0" stopColor="#0b1022" />
						<stop offset="0.38" stopColor="#1c1d3d" />
						<stop offset="0.64" stopColor="#47304f" />
						<stop offset="0.84" stopColor="#a1526a" />
						<stop offset="0.96" stopColor="#e88a62" />
						<stop offset="1" stopColor="#f5b27c" />
					</linearGradient>
					<radialGradient id="run-dawn" cx={SUN.x} cy={SHORE} r="760" gradientUnits="userSpaceOnUse" gradientTransform={`translate(0 ${SHORE * 0.72}) scale(1 0.28)`}>
						<stop offset="0" stopColor="#ffc98a" stopOpacity="0.75" />
						<stop offset="0.45" stopColor="#f08a64" stopOpacity="0.25" />
						<stop offset="1" stopColor="#f08a64" stopOpacity="0" />
					</radialGradient>
					<linearGradient id="run-west" x1="0" y1="0" x2="900" y2="0" gradientUnits="userSpaceOnUse">
						<stop offset="0" stopColor="#0b1022" stopOpacity="0.55" />
						<stop offset="1" stopColor="#0b1022" stopOpacity="0" />
					</linearGradient>
					<linearGradient id="run-lake" x1="0" y1={SHORE} x2="0" y2="1000" gradientUnits="userSpaceOnUse">
						<stop offset="0" stopColor="#4a3350" />
						<stop offset="0.35" stopColor="#1f1f3c" />
						<stop offset="1" stopColor="#0a0f22" />
					</linearGradient>
					<linearGradient id="run-bldg" x1="0" y1="440" x2="0" y2={SHORE} gradientUnits="userSpaceOnUse">
						<stop offset="0" stopColor="#262640" />
						<stop offset="1" stopColor="#15162a" />
					</linearGradient>
					<linearGradient id="run-gold" x1="0" y1="540" x2="0" y2={SHORE} gradientUnits="userSpaceOnUse">
						<stop offset="0" stopColor="#d2a04e" />
						<stop offset="1" stopColor="#7a5a2c" />
					</linearGradient>
					<linearGradient id="run-dome" x1="790" y1="0" x2="986" y2="0" gradientUnits="userSpaceOnUse">
						<stop offset="0" stopColor="#a7a3b8" />
						<stop offset="0.6" stopColor="#d6d0dc" />
						<stop offset="1" stopColor="#f2cdb6" />
					</linearGradient>
					<linearGradient id="run-fade-g" x1="0" y1={SHORE} x2="0" y2="920" gradientUnits="userSpaceOnUse">
						<stop offset="0" stopColor="#fff" stopOpacity="0.5" />
						<stop offset="1" stopColor="#fff" stopOpacity="0" />
					</linearGradient>
					<mask id="run-fade" maskUnits="userSpaceOnUse" x="-1000" y={SHORE} width="3600" height="400">
						<rect x="-1000" y={SHORE} width="3600" height="400" fill="url(#run-fade-g)" />
					</mask>
					<pattern id="run-ripples" width="230" height="9" patternUnits="userSpaceOnUse">
						<rect x="0" y="0" width="150" height="3.4" fill="#fff" />
						<rect x="170" y="0" width="44" height="3.4" fill="#fff" />
						<rect x="40" y="4.6" width="120" height="2.6" fill="#fff" opacity="0.7" />
						<rect x="190" y="4.6" width="30" height="2.6" fill="#fff" opacity="0.7" />
					</pattern>
					<mask id="run-ripple" maskUnits="userSpaceOnUse" x="-1000" y={SHORE} width="3600" height="400">
						<rect x="-1000" y={SHORE} width="3600" height="400" fill="url(#run-ripples)" />
					</mask>
				</defs>

				<rect x="-1000" y="-1000" width="3600" height={SHORE + 1000} fill="url(#run-sky)" />
				<rect x="-1000" y="0" width="3600" height={SHORE} fill="url(#run-dawn)" />
				<rect x="-1000" y="-1000" width="1900" height={SHORE + 1000} fill="url(#run-west)" />
				<path d={`M ${SUN.x - SUN.r} ${SHORE} A ${SUN.r} ${SUN.r} 0 0 1 ${SUN.x + SUN.r} ${SHORE} Z`} fill="#ffd9a2" />

				<g id="run-city">
					<Blocks blocks={HUMBER_SHORES} base={SHORE} />
					<Windows blocks={HUMBER_SHORES} base={SHORE} seed={3} />
					<Blocks blocks={WEST_LOWRISE} base={SHORE} />
					<Blocks blocks={CITYPLACE} base={SHORE} />
					<Windows blocks={CITYPLACE} base={SHORE} seed={11} />
					<Blocks blocks={DOWNTOWN} base={SHORE} />
					{/* First Canadian Place, pale and flat-topped, and the gold Royal Bank Plaza in front */}
					<rect x="1104" y="404" width="34" height={SHORE - 404} fill="#3a3a58" />
					{[1110, 1117, 1124, 1131].map((x) => (
						<rect key={x} x={x} y="408" width="1.4" height={SHORE - 412} fill="#4b4b6c" />
					))}
					<rect x="1135" y="404" width="3" height={SHORE - 404} fill="#c97a6a" opacity="0.3" />
					<path d="M 1150 560 L 1172 548 L 1172 660 L 1150 660 Z" fill="url(#run-gold)" />
					<path d="M 1172 548 L 1186 556 L 1186 660 L 1172 660 Z" fill="#e8b766" opacity="0.9" />
					<Windows blocks={DOWNTOWN} base={SHORE} seed={5} />
					<RogersCentre />
					<CnTower light={light} />
					<Blocks blocks={HARBOURFRONT} base={SHORE} />
					<Windows blocks={HARBOURFRONT} base={SHORE} seed={9} />
					<HumberArch />
					<OntarioPlace />
					{/* masts in the Harbourfront marinas */}
					<g stroke="#a59fb4" strokeWidth="0.9">
						{[898, 910, 924, 936, 1130, 1144].map((x, i) => (
							<path key={x} d={`M ${x} ${SHORE + 2} L ${x} ${SHORE - 24 - (i % 3) * 6}`} />
						))}
					</g>
					<SugarBeach />
				</g>

				<rect x="-1000" y={SHORE} width="3600" height="400" fill="url(#run-lake)" />
				<g mask="url(#run-fade)">
					<g mask="url(#run-ripple)">
						<use href="#run-city" transform={`matrix(1 0 0 -1 0 ${SHORE * 2})`} />
					</g>
				</g>
				{/* the sun's path on the water */}
				<g fill="#ffc98a">
					{Array.from({ length: 14 }, (_, i) => (
						<rect key={i} x={SUN.x - (34 - i * 2) / 2 + ((i * 7) % 5) - 2} y={SHORE + 6 + i * 9} width={34 - i * 2} height="2.4" opacity={0.6 - i * 0.035} />
					))}
				</g>
				<rect x="-1000" y={SHORE - 2} width="3600" height="5" fill="#2b2238" />

				<g ref={ferryRef}>
					<Ferry />
				</g>

				<motion.path d={ROUTE} fill="none" stroke="#0b1022" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" style={{ pathLength: route, opacity: shown }} />
				<motion.path
					ref={routeRef}
					d={ROUTE}
					fill="none"
					stroke={ROUTE_COLOR}
					strokeWidth="4"
					strokeLinecap="round"
					strokeLinejoin="round"
					style={{ pathLength: route, opacity: shown }}
				/>
				{PLACES.map((p, i) => (
					<g
						key={p.label}
						ref={(el) => {
							labelRefs.current[i] = el;
						}}
						style={{ opacity: 0, transition: still ? undefined : 'opacity 500ms ease-out' }}
					>
						<path d={`M ${p.x} 688 L ${p.x} ${704 + labelDrop(i)}`} stroke="#f3e3d6" strokeWidth="1" opacity="0.6" />
						<text
							ref={(el) => {
								textRefs.current[i] = el;
							}}
							x={p.x}
							y={704 + labelDrop(i) + layout.label * 1.4} textAnchor="middle" fontSize={layout.label} letterSpacing="0.12em" fill="#f3e3d6" className="font-mono uppercase">
							{p.label}
						</text>
					</g>
				))}
				<g ref={runnerRef}>
					<circle r="9" fill="#0b1022" />
					<circle r="6.5" fill={ROUTE_COLOR} />
					<circle r="2.6" fill="#fff4ea" />
				</g>
			</svg>
			{still && (
				<button
					type="button"
					data-cursor={hobby.cursor}
					aria-pressed={ran}
					onClick={toggle}
					className="absolute bottom-8 left-1/2 z-20 -translate-x-1/2 rounded-full border border-white/20 bg-[#0b1022]/70 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-100 backdrop-blur transition-colors hover:border-white/40"
				>
					{ran ? 'Back to the start' : 'Run the waterfront'}
				</button>
			)}
		</div>
	);
}
