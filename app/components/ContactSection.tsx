'use client';

import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';
import { useEffect, useState, type PointerEvent, type ReactNode } from 'react';
import { profile, techStack } from '../content';
import { prefersReducedMotion } from './hooks';
import { ArrowUpRight, CheckIcon, CopyIcon, GitHubIcon, LinkedInIcon } from './icons';
import { Eyebrow } from './SectionHeading';

type CopyState = 'idle' | 'copied';

const SPRING = { stiffness: 220, damping: 18, mass: 0.4 };

function Magnetic({ children, strength = 0.35 }: { children: ReactNode; strength?: number }) {
	const x = useSpring(0, SPRING);
	const y = useSpring(0, SPRING);
	const onMove = (e: PointerEvent<HTMLDivElement>) => {
		if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
		const rect = e.currentTarget.getBoundingClientRect();
		x.set((e.clientX - rect.left - rect.width / 2) * strength);
		y.set((e.clientY - rect.top - rect.height / 2) * strength);
	};
	const reset = () => {
		x.set(0);
		y.set(0);
	};
	return (
		<div data-magnetic onPointerMove={onMove} onPointerLeave={reset} className="-m-3 inline-block p-3">
			<motion.div style={{ x, y }}>{children}</motion.div>
		</div>
	);
}

function StackMarquee() {
	const items = [...techStack, ...techStack];
	return (
		<div className="marquee relative mt-24 overflow-hidden border-y border-white/[0.06] py-5 md:mt-32" aria-label="Tools I have worked with">
			<span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-ink to-transparent" />
			<span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-ink to-transparent" />
			<ul className="marquee-track flex w-max items-center gap-10 motion-reduce:w-auto motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-x-8 motion-reduce:gap-y-3 motion-reduce:px-5">
				{items.map((item, i) => (
					<li
						key={i}
						aria-hidden={i >= techStack.length}
						className={`flex items-center gap-10 whitespace-nowrap font-serif text-3xl italic text-zinc-500 transition-colors hover:text-zinc-100 md:text-4xl ${i >= techStack.length ? 'motion-reduce:hidden' : ''}`}
					>
						{item}
						<span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent/60 motion-reduce:hidden" />
					</li>
				))}
			</ul>
		</div>
	);
}

function CopyEmail() {
	const [state, setState] = useState<CopyState>('idle');

	useEffect(() => {
		if (state !== 'copied') return;
		const id = setTimeout(() => setState('idle'), 2000);
		return () => clearTimeout(id);
	}, [state]);

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(profile.email);
			setState('copied');
		} catch {
			window.location.href = `mailto:${profile.email}`;
		}
	};

	return (
		<>
				<button
					type="button"
					onClick={copy}
					data-cursor="Copy"
					className="group inline-flex h-14 items-center gap-4 rounded-full border border-white/10 bg-white/[0.03] pl-6 pr-2 text-[15px] text-zinc-100 transition-colors hover:border-white/20 hover:bg-white/[0.05] sm:text-base"
				>
					{profile.email}
					<span className="relative grid h-10 w-[92px] place-items-center overflow-hidden rounded-full bg-zinc-50 text-[13px] font-medium text-ink">
						<AnimatePresence mode="popLayout" initial={false}>
							<motion.span
								key={state}
								initial={{ y: 14, opacity: 0 }}
								animate={{ y: 0, opacity: 1 }}
								exit={{ y: -14, opacity: 0 }}
								transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
								className="flex items-center gap-1.5"
							>
								{state === 'copied' ? <CheckIcon className="h-3.5 w-3.5" /> : <CopyIcon className="h-3.5 w-3.5" />}
								{state === 'copied' ? 'Copied' : 'Copy'}
							</motion.span>
						</AnimatePresence>
					</span>
				</button>
				<span className="sr-only" aria-live="polite">
					{state === 'copied' ? 'Email address copied to clipboard' : ''}
				</span>
		</>
	);
}

const links = [
	{ label: 'GitHub', href: profile.links.github, Icon: GitHubIcon },
	{ label: 'LinkedIn', href: profile.links.linkedin, Icon: LinkedInIcon },
] as const;

export default function ContactSection() {
	const pointerX = useMotionValue(0);
	const followX = useSpring(pointerX, { stiffness: 90, damping: 20 });
	const onMove = (e: PointerEvent<HTMLElement>) => {
		if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
		pointerX.set((e.clientX / window.innerWidth - 0.5) * 28);
	};

	return (
		<>
			<section
				id="contact"
				aria-labelledby="contact-heading"
				onPointerMove={onMove}
				onPointerLeave={() => pointerX.set(0)}
				className="relative mx-auto max-w-6xl scroll-mt-16 px-5 pt-16 sm:px-8 md:pt-28"
			>
				<Eyebrow index="03" label="Contact" />
				<motion.h2
					id="contact-heading"
					initial={{ opacity: 0, y: 30 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true }}
					transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
					className="mt-6 font-serif text-[clamp(3.5rem,12vw,10.5rem)] font-normal leading-[0.88] tracking-[-0.035em] text-zinc-50"
				>
					Let&rsquo;s build
					<br />
					<motion.em style={{ x: followX }} className="inline-block italic text-accent">
						something.
					</motion.em>
				</motion.h2>
				<div className="mt-12 flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-8">
					<Magnetic strength={0.22}>
						<CopyEmail />
					</Magnetic>
					<ul className="flex items-center gap-6 text-[15px]">
						{links.map(({ label, href, Icon }) => (
							<li key={label}>
								<Magnetic>
									<a
										href={href}
										target="_blank"
										rel="noopener noreferrer"
										data-cursor="Open"
										className="group inline-flex h-12 items-center gap-2 rounded-full border border-white/10 px-5 text-zinc-300 transition-colors hover:border-white/25 hover:text-zinc-50"
									>
										<Icon className="h-4 w-4" />
										{label}
										<ArrowUpRight className="h-3.5 w-3.5 opacity-50 transition duration-300 group-hover:-translate-y-px group-hover:translate-x-px group-hover:opacity-100" />
									</a>
								</Magnetic>
							</li>
						))}
					</ul>
				</div>
			</section>
			<StackMarquee />
		</>
	);
}
