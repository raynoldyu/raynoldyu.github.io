'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { profile } from '../content';
import ShaderBackground from './ShaderBackground';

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

function Letters({ text, delay, className }: { text: string; delay: number; className?: string }) {
	return (
		<span aria-hidden className={`inline-block whitespace-nowrap ${className ?? ''}`}>
			{Array.from(text).map((char, i) => (
				<motion.span
					key={i}
					className="inline-block"
					initial={{ opacity: 0, y: '0.32em', filter: 'blur(14px)' }}
					animate={{ opacity: 1, y: '0em', filter: 'blur(0px)' }}
					transition={{ duration: 1.1, delay: delay + i * 0.045, ease: EASE_OUT }}
				>
					{char}
				</motion.span>
			))}
		</span>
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

export default function HeroSection() {
	return (
		<section id="top" className="relative isolate flex h-[100svh] min-h-[620px] max-h-[1100px] flex-col overflow-hidden">
			<div aria-hidden className="hero-fallback absolute inset-0 -z-10" />
			<ShaderBackground className="absolute inset-0 -z-10" />
			<div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-48 bg-gradient-to-b from-transparent to-ink" />

			<div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end px-5 pb-8 sm:px-8 md:pb-12">
				<FadeUp delay={0.1}>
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
					<Letters text={profile.firstName} delay={0.25} />{' '}
					<Letters text={profile.lastName} delay={0.25 + profile.firstName.length * 0.045} className="italic text-accent" />
				</h1>

				<FadeUp delay={0.85} className="mt-8 grid gap-1 text-[17px] leading-snug sm:text-xl md:mt-10">
					<p className="text-zinc-100">
						{profile.role} at {profile.company}.
					</p>
					<p className="text-zinc-400">
						{profile.program} &rsquo;{String(profile.classOf).slice(2)},{' '}
						<span className="whitespace-nowrap">{profile.school}.</span>
					</p>
				</FadeUp>

				<FadeUp
					delay={1.05}
					className="mt-10 flex items-end justify-between gap-6 border-t border-white/[0.08] pt-5 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400 md:mt-14"
				>
					<div className="flex flex-col gap-1.5 sm:flex-row sm:gap-6">
						<span>{profile.location}</span>
						<span className="text-zinc-200">
							<LocalTime />
						</span>
					</div>
					<a href="#experience" className="group flex items-end gap-3 leading-none transition-colors hover:text-zinc-200">
						Scroll
						<span aria-hidden className="scroll-cue relative block h-9 w-px overflow-hidden bg-white/15" />
					</a>
				</FadeUp>
			</div>
		</section>
	);
}
