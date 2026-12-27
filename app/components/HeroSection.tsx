'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { profile } from '../content';
import { FINE_POINTER, useMediaQuery } from './hooks';
import InteractiveName from './InteractiveName';
import { INTRO_SECONDS } from './Intro';
import ShaderBackground, { MAX_RIPPLES, type Ripple } from './ShaderBackground';

const nameWords = [{ text: profile.firstName }, { text: profile.lastName, className: 'italic text-accent' }] as const;

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const timeFormat = new Intl.DateTimeFormat('en-US', {
	timeZone: profile.timeZone,
	hour: 'numeric',
	minute: '2-digit',
	second: '2-digit',
	timeZoneName: 'short',
});

function LocalTime() {
	const [now, setNow] = useState<string | null>(null);
	useEffect(() => {
		const tick = () => setNow(timeFormat.format(new Date()));
		tick();
		const id = setInterval(tick, 1000);
		return () => clearInterval(id);
	}, []);
	return (
		<time className="tabular-nums" suppressHydrationWarning>
			{now ?? <span className="invisible">00:00:00 PM EST</span>}
		</time>
	);
}

function FadeUp({ children, delay, className }: { children: React.ReactNode; delay: number; className?: string }) {
	return (
		<motion.div
			className={className}
			initial={{ opacity: 0, y: 12 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.9, delay, ease: EASE_OUT }}
		>
			{children}
		</motion.div>
	);
}

function Hint({ fine, done }: { fine: boolean; done: boolean }) {
	return (
		<span
			aria-hidden
			className={`pointer-events-none absolute left-1/2 top-5 hidden -translate-x-1/2 items-center gap-2 text-zinc-400 transition-opacity duration-700 sm:flex motion-reduce:!hidden ${done ? 'opacity-0' : 'opacity-100'}`}
		>
			<span className="h-1 w-1 animate-pulse rounded-full bg-accent" />
			{fine ? 'move · click' : 'tap'}
		</span>
	);
}

export default function HeroSection() {
	const [introDelay] = useState(() => (typeof document !== 'undefined' && document.documentElement.dataset.intro === 'play' ? INTRO_SECONDS : 0));
	const areaRef = useRef<HTMLElement>(null);
	const ripples = useRef<Ripple[]>([]);
	const [touched, setTouched] = useState(false);
	const reduced = useReducedMotion() ?? false;
	const fine = useMediaQuery(FINE_POINTER, true);

	const onPointerDown = (e: PointerEvent<HTMLElement>) => {
		if (reduced || !e.isPrimary) return;
		const rect = e.currentTarget.getBoundingClientRect();
		ripples.current = [...ripples.current, { u: (e.clientX - rect.left) / rect.width, v: (e.clientY - rect.top) / rect.height, at: performance.now() }].slice(-MAX_RIPPLES);
		setTouched(true);
	};

	return (
		<section
			id="top"
			ref={areaRef}
			onPointerDown={onPointerDown}
			className="relative isolate flex h-[100svh] min-h-[620px] max-h-[1100px] select-none flex-col overflow-hidden"
		>
			<div aria-hidden className="hero-fallback absolute inset-0 -z-10" />
			<ShaderBackground className="absolute inset-0 -z-10" ripples={ripples} />
			<div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-48 bg-gradient-to-b from-transparent to-ink" />

			<div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end px-5 pb-8 sm:px-8 md:pb-12">
				<FadeUp delay={introDelay + 0.1}>
					<a
						href="#experience"
						className="group inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-3 pr-3.5 text-[13px] text-zinc-300 backdrop-blur-md transition-colors hover:border-white/20 hover:text-white"
					>
						<span className="relative flex h-1.5 w-1.5">
							<span className="pulse-ring absolute inset-0 rounded-full bg-accent" />
							<span className="relative h-1.5 w-1.5 rounded-full bg-accent" />
						</span>
						Currently SDE @ {profile.company}
					</a>
				</FadeUp>

				<h1 className="mt-6 font-serif text-[clamp(4.5rem,22vw,17rem)] font-normal leading-[0.86] tracking-[-0.035em] text-zinc-50">
					<span className="sr-only">{profile.name}</span>
					<InteractiveName words={nameWords} delay={introDelay + 0.25} area={areaRef} interactive={!reduced} />
				</h1>

				<FadeUp delay={introDelay + 0.85} className="mt-8 grid gap-1 text-[17px] leading-snug sm:text-xl md:mt-10">
					<p className="text-zinc-100">
						{profile.role} at {profile.company}.
					</p>
					<p className="text-zinc-400">
						{profile.program} &rsquo;{String(profile.classOf).slice(2)},{' '}
						<span className="whitespace-nowrap">{profile.school}.</span>
					</p>
				</FadeUp>

				<FadeUp
					delay={introDelay + 1.05}
					className="relative mt-10 flex items-end justify-between gap-6 border-t border-white/[0.08] pt-5 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400 md:mt-14"
				>
					<div className="flex flex-col gap-1.5 sm:flex-row sm:gap-6">
						<span>{profile.location}</span>
						<span className="text-zinc-200">
							<LocalTime />
						</span>
					</div>
					<Hint fine={fine} done={touched} />
					<a href="#experience" className="group flex items-end gap-3 leading-none transition-colors hover:text-zinc-200">
						Scroll
						<span aria-hidden className="scroll-cue relative block h-9 w-px overflow-hidden bg-white/15" />
					</a>
				</FadeUp>
			</div>
		</section>
	);
}
