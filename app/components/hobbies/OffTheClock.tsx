'use client';

import { motion, useMotionValue, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { useRef, useState, type ComponentType, type CSSProperties } from 'react';
import { hobbies, hobbiesIntro, type Hobby, type HobbyId } from '../../content';
import { REDUCED_MOTION, useMediaQuery } from '../hooks';
import SectionHeading from '../SectionHeading';
import styles from './hobbies.module.css';
import NoodleScene from './NoodleScene';
import MarvelScene from './marvel/MarvelScene';
import { goToHobby, hobbyAnchor, panStops, PINNED_QUERY, sceneCount, sceneWindow, trackHeight } from './pan';
import RunScene from './RunScene';
import SkiScene from './SkiScene';
import SlabScene from './SlabScene';
import type { SceneProps } from './types';

type Mode = 'pinned' | 'stacked' | 'still';

const scenes: Record<HobbyId, ComponentType<SceneProps>> = {
	mcu: MarvelScene,
	tcg: SlabScene,
	skiing: SkiScene,
	running: RunScene,
	noodles: NoodleScene,
};

const accents: Record<HobbyId, string> = {
	mcu: '#d9b45a',
	tcg: '#e7dcc4',
	skiing: '#a8cdff',
	running: '#ff8a4c',
	noodles: '#ffb46b',
};

const ordinal = (index: number) => String(index + 1).padStart(2, '0');

function SceneFrame({ hobby, index, mode, chapter, onKeyboardFocus }: { hobby: Hobby; index: number; mode: Mode; chapter: MotionValue<number>; onKeyboardFocus: (index: number) => void }) {
	const ref = useRef<HTMLElement>(null);
	// Stacked scenes run their progress while the lower half of the scene, where the art sits, is on screen.
	const { scrollYProgress: own } = useScroll({ target: ref, offset: [[0, 0.25], [0, -0.35]] });
	const pinned = useTransform(chapter, sceneWindow(index), [0, 1], { clamp: true });
	const full = useMotionValue(1);
	const progress = { pinned, stacked: own, still: full }[mode];
	const Scene = scenes[hobby.id];
	const titleId = `${hobbyAnchor(hobby.id)}-title`;

	return (
		<article
			ref={ref}
			id={hobbyAnchor(hobby.id)}
			data-scene={hobby.id}
			aria-labelledby={titleId}
			className={`${styles.scene} isolate overflow-hidden`}
			onFocus={(e) => e.target.matches(':focus-visible') && onKeyboardFocus(index)}
		>
			<Scene hobby={hobby} still={mode === 'still'} progress={progress} />
			<header className="pointer-events-none relative z-10 flex max-w-md flex-col gap-4 px-5 pt-16 sm:px-8 md:absolute md:inset-y-0 md:left-[max(0px,calc((100%-72rem)/2))] md:w-[42%] md:max-w-[30rem] md:justify-center md:pt-0">
				<p className="font-mono text-[11px] uppercase tracking-[0.16em]" style={{ color: accents[hobby.id] }}>
					{ordinal(index)} · {hobby.kicker}
				</p>
				<h3 id={titleId} className="font-serif text-[clamp(2.5rem,5.2vw,4.75rem)] font-normal leading-[0.95] tracking-[-0.02em] text-zinc-50">
					{hobby.title}
				</h3>
				<p className="max-w-[25rem] text-balance text-[15px] leading-relaxed text-zinc-300">{hobby.line}</p>
			</header>
		</article>
	);
}

function Rail({ active, fill }: { active: number; fill: MotionValue<number> }) {
	const accent = accents[hobbies[active].id];
	return (
		<nav aria-label="Hobbies" className={`${styles.rail} absolute bottom-6 left-1/2 z-30 -translate-x-1/2 flex-col gap-2`}>
			<ol className="flex items-center gap-0.5 rounded-full border border-white/10 bg-black/45 p-1 backdrop-blur-md">
				{hobbies.map((h, i) => (
					<li key={h.id}>
						<button
							type="button"
							aria-current={active === i ? 'step' : undefined}
							onClick={() => goToHobby(h.id, 'smooth')}
							className={`relative isolate flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors duration-300 ${
								active === i ? '' : 'text-zinc-400 hover:text-zinc-100'
							}`}
							style={active === i ? { color: accent } : undefined}
						>
							{active === i && (
								<motion.span
									layoutId="hobby-rail-active"
									className="absolute inset-0 -z-10 rounded-full"
									style={{ background: `${accent}1f`, boxShadow: `inset 0 0 0 1px ${accent}55` }}
									transition={{ type: 'spring', stiffness: 380, damping: 32 }}
								/>
							)}
							<span className="opacity-60">{ordinal(i)}</span>
							{h.kicker}
						</button>
					</li>
				))}
			</ol>
			<span aria-hidden className="mx-5 h-px overflow-hidden rounded-full bg-white/10">
				<motion.span className="block h-full origin-left" style={{ scaleX: fill, background: accent }} />
			</span>
		</nav>
	);
}

export default function OffTheClock() {
	const pinnedMatch = useMediaQuery(PINNED_QUERY);
	const reduced = useMediaQuery(REDUCED_MOTION);
	const mode: Mode = reduced ? 'still' : pinnedMatch ? 'pinned' : 'stacked';
	const trackRef = useRef<HTMLDivElement>(null);
	const { scrollYProgress } = useScroll({ target: trackRef, offset: ['start start', 'end end'] });
	const position = useTransform(scrollYProgress, panStops.input, panStops.output);
	const x = useTransform(position, (v) => `${(-v * 100) / sceneCount}%`);
	const fill = useTransform(position, [0, sceneCount - 1], [0, 1]);
	const [active, setActive] = useState(0);

	useMotionValueEvent(position, 'change', (v) => setActive(Math.round(v)));

	const onKeyboardFocus = (index: number) => {
		if (mode === 'pinned' && Math.round(position.get()) !== index) goToHobby(hobbies[index].id, 'smooth');
	};

	return (
		<section id="off-the-clock" data-scene="off-the-clock" aria-labelledby="off-the-clock-heading" className="scroll-mt-16 pt-16 md:pt-28">
			<div className="mx-auto max-w-6xl px-5 pb-12 sm:px-8 md:pb-20">
				<SectionHeading id="off-the-clock-heading" index="03" label="Off the clock">
					When I&rsquo;m <em className="italic text-zinc-400">off the clock</em>
				</SectionHeading>
				<p className="mt-6 max-w-xl text-[15px] leading-relaxed text-zinc-400">{hobbiesIntro}</p>
			</div>
			<div ref={trackRef} data-pan-track className={styles.track} style={{ '--track-height': trackHeight, '--scenes': sceneCount } as CSSProperties}>
				<div className={styles.stage}>
					<Rail active={active} fill={fill} />
					<motion.div className={styles.strip} style={{ x: mode === 'pinned' ? x : 0 }}>
						{hobbies.map((hobby, index) => (
							<SceneFrame key={hobby.id} hobby={hobby} index={index} mode={mode} chapter={scrollYProgress} onKeyboardFocus={onKeyboardFocus} />
						))}
					</motion.div>
				</div>
			</div>
		</section>
	);
}
