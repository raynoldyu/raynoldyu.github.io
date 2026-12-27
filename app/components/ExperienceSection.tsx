'use client';

import { animate, AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, type MotionValue } from 'framer-motion';
import { useEffect, useRef, useState, useSyncExternalStore, type FocusEvent, type PointerEvent } from 'react';
import { experienceId, experiences, formatRange, stats, yearsBuilding, type Experience } from '../content';
import { sceneAttr } from '../scenes';
import CompanyLogo from './CompanyLogo';
import { FINE_POINTER, useMediaQuery } from './hooks';
import { ArrowUpRight } from './icons';
import SectionHeading from './SectionHeading';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#%&';
const noSubscribe = () => () => {};

function Scramble({ text }: { text: string }) {
	const ref = useRef<HTMLSpanElement>(null);
	const inView = useInView(ref, { once: true, margin: '0px 0px -12% 0px' });
	const reduced = useReducedMotion();

	useEffect(() => {
		const el = ref.current;
		if (!inView || reduced || !el) return;
		const started = performance.now();
		let frame = 0;
		const tick = (now: number) => {
			const elapsed = now - started;
			let out = '';
			for (let i = 0; i < text.length; i++) {
				const settle = 180 + (i / text.length) * 520;
				out += text[i] === ' ' || elapsed > settle ? text[i] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
			}
			el.textContent = out;
			if (elapsed < 720) frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => {
			cancelAnimationFrame(frame);
			el.textContent = text;
		};
	}, [inView, reduced, text]);

	return (
		<span className="relative inline-block">
			<span className="sr-only">{text}</span>
			<span aria-hidden className="invisible">
				{text}
			</span>
			<span ref={ref} aria-hidden className="absolute inset-0 whitespace-nowrap">
				{text}
			</span>
		</span>
	);
}

function CountUp({ value }: { value: number | null }) {
	const ref = useRef<HTMLSpanElement>(null);
	const inView = useInView(ref, { once: true });
	const reduced = useReducedMotion();

	useEffect(() => {
		const el = ref.current;
		if (!inView || reduced || !el || value === null) return;
		const controls = animate(0, value, { duration: 1.1, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => (el.textContent = String(Math.round(v))) });
		return () => controls.stop();
	}, [inView, reduced, value]);

	return (
		<span ref={ref} className="tabular-nums">
			{value ?? '–'}
		</span>
	);
}

function StatStrip() {
	const years = useSyncExternalStore(noSubscribe, () => yearsBuilding(new Date()), () => null);
	const items = [
		{ label: 'Companies', value: stats.companies },
		{ label: 'Years building', value: years },
		{ label: 'Internships', value: stats.internships },
		{ label: 'Cities', value: stats.cities },
	];
	return (
		<dl className="mt-12 grid grid-cols-2 border-y border-white/[0.07] md:mt-16 md:grid-cols-4">
			{items.map(({ label, value }, i) => (
				<div key={label} className={`flex flex-col gap-1 py-5 md:py-6 ${i % 2 === 1 ? 'pl-5 md:pl-6' : ''} ${i >= 2 ? 'border-t border-white/[0.07] md:border-t-0' : ''} ${i > 0 ? 'md:border-l md:border-white/[0.07] md:pl-6' : ''}`}>
					<dt className="order-2 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400">{label}</dt>
					<dd className="order-1 font-serif text-5xl leading-none text-zinc-50 md:text-6xl">
						<CountUp value={value} />
					</dd>
				</div>
			))}
		</dl>
	);
}

type Preview = { experience: Experience; from: 'pointer' | 'focus' };

function PreviewCard({ preview, x, y }: { preview: Preview | null; x: MotionValue<number>; y: MotionValue<number> }) {
	return (
		<motion.div aria-hidden style={{ x, y }} className="pointer-events-none fixed left-0 top-0 z-30 hidden md:block">
			<AnimatePresence>
				{preview && (
					<motion.div
						key={preview.experience.company}
						data-preview-card
						initial={{ opacity: 0, scale: 0.92, rotate: -2 }}
						animate={{ opacity: 1, scale: 1, rotate: 0 }}
						exit={{ opacity: 0, scale: 0.95 }}
						transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
						className="absolute left-0 top-0 w-[300px] origin-top-left overflow-hidden rounded-2xl border border-white/10 bg-[#101013]/90 p-5 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.8)] backdrop-blur-xl"
					>
						<span aria-hidden className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-accent/20 blur-3xl" />
						<div className="relative flex items-center gap-4">
							<CompanyLogo experience={preview.experience} size={56} />
							<div className="min-w-0">
								<p className="truncate font-serif text-2xl leading-tight text-zinc-50">{preview.experience.company}</p>
								<p className="font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-400">{formatRange(preview.experience.start, preview.experience.end)}</p>
							</div>
						</div>
						<p className="relative mt-4 text-[13px] leading-relaxed text-zinc-300">{preview.experience.summary[0]}</p>
						<p className="relative mt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-400">{preview.experience.location}</p>
					</motion.div>
				)}
			</AnimatePresence>
		</motion.div>
	);
}

function Row({
	experience,
	onPreview,
}: {
	experience: Experience;
	onPreview: (experience: Experience | null, at?: { x: number; y: number; from: Preview['from'] }) => void;
}) {
	const range = formatRange(experience.start, experience.end);
	const current = experience.end === 'Present';
	const onPointer = (e: PointerEvent<HTMLLIElement>) => e.pointerType === 'mouse' && onPreview(experience, { x: e.clientX, y: e.clientY, from: 'pointer' });
	const onFocus = (e: FocusEvent<HTMLLIElement>) => {
		if (!e.target.matches(':focus-visible')) return;
		const rect = e.currentTarget.getBoundingClientRect();
		onPreview(experience, { x: rect.right - 320, y: rect.top + 12, from: 'focus' });
	};
	return (
		<motion.li
			id={experienceId(experience)}
			initial={{ opacity: 0, y: 24 }}
			whileInView={{ opacity: 1, y: 0 }}
			viewport={{ once: true, margin: '0px 0px -12% 0px' }}
			transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
			onPointerEnter={onPointer}
			onPointerMove={onPointer}
			onPointerLeave={() => onPreview(null)}
			onFocus={onFocus}
			onBlur={() => onPreview(null)}
			className="group relative grid scroll-mt-24 grid-cols-[40px_1fr] gap-x-5 py-7 md:grid-cols-[11rem_40px_1fr] md:gap-x-8 md:py-9"
		>
			<span
				aria-hidden
				data-row-bg
				className="pointer-events-none absolute -inset-x-3 inset-y-1 rounded-2xl bg-white/[0.025] opacity-0 transition-[opacity,background-color,box-shadow] duration-500 group-hover:opacity-100 md:-inset-x-5"
			/>
			<div className="relative hidden pt-1 font-mono text-[11px] uppercase leading-5 tracking-[0.12em] text-zinc-400 md:block">
				<p className={current ? 'text-zinc-100' : undefined}>{range}</p>
				<p>{experience.location}</p>
			</div>
			<div className="relative z-10 h-10 w-10 rounded-[28%] bg-ink">
				<CompanyLogo
					experience={experience}
					size={40}
					className={`transition-transform duration-300 group-hover:scale-105 ${current ? 'shadow-[0_0_0_3px_rgb(var(--accent)/0.35)]' : ''}`}
				/>
			</div>
			<div className="relative min-w-0">
				<p className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400 md:hidden">
					<span className={current ? 'text-zinc-100' : undefined}>{range}</span>
					<span aria-hidden> · </span>
					<span className="whitespace-nowrap">{experience.location}</span>
				</p>
				<h3 className="text-[17px] font-medium leading-snug tracking-tight text-zinc-50 md:text-lg">{experience.role}</h3>
				<a
					href={experience.url}
					target="_blank"
					rel="noopener noreferrer"
					data-cursor="Open"
					className="mt-0.5 inline-flex items-center gap-1 rounded text-[15px] text-zinc-400 transition-colors hover:text-accent"
				>
					<Scramble text={experience.company} />
					<ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px" />
				</a>
				<ul className="mt-4 space-y-2 text-[15px] leading-relaxed text-zinc-400">
					{experience.summary.map((line) => (
						<li key={line} className="relative pl-5 before:absolute before:left-0 before:top-[0.8em] before:h-px before:w-2.5 before:bg-zinc-600">
							{line}
						</li>
					))}
				</ul>
			</div>
		</motion.li>
	);
}

export default function ExperienceSection() {
	const listRef = useRef<HTMLOListElement>(null);
	const { scrollYProgress } = useScroll({ target: listRef, offset: ['start 65%', 'end 65%'] });
	const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });
	const fine = useMediaQuery(FINE_POINTER);
	const [preview, setPreview] = useState<Preview | null>(null);
	const rawX = useMotionValue(0);
	const rawY = useMotionValue(0);
	const x = useSpring(rawX, { stiffness: 380, damping: 34, mass: 0.5 });
	const y = useSpring(rawY, { stiffness: 380, damping: 34, mass: 0.5 });

	const onPreview = (experience: Experience | null, at?: { x: number; y: number; from: Preview['from'] }) => {
		if (!experience || !at) return setPreview(null);
		const left = at.from === 'pointer' && at.x + 340 > window.innerWidth ? at.x - 324 : at.from === 'pointer' ? at.x + 24 : at.x;
		const top = Math.min(at.from === 'pointer' ? at.y + 20 : at.y, window.innerHeight - 220);
		if (!preview) {
			rawX.jump(left);
			rawY.jump(top);
			x.jump(left);
			y.jump(top);
		}
		rawX.set(left);
		rawY.set(top);
		if (preview?.experience !== experience || preview.from !== at.from) setPreview({ experience, from: at.from });
	};

	return (
		<section id="experience" aria-labelledby="experience-heading" {...sceneAttr('experience')} className="mx-auto max-w-6xl scroll-mt-16 px-5 py-16 sm:px-8 md:py-28">
			<SectionHeading id="experience-heading" index="01" label="Experience">
				Where I&rsquo;ve <em className="italic text-zinc-400">worked</em>
			</SectionHeading>
			<StatStrip />
			<ol ref={listRef} className="relative mt-10 md:mt-14">
				<span aria-hidden className="absolute bottom-10 left-5 top-10 w-px bg-white/[0.08] md:left-[calc(11rem+2rem+20px)]" />
				<motion.span
					aria-hidden
					style={{ scaleY: progress }}
					className="absolute bottom-10 left-5 top-10 w-px origin-top bg-gradient-to-b from-accent via-accent/70 to-accent/20 md:left-[calc(11rem+2rem+20px)]"
				/>
				{experiences.map((experience) => (
					<Row key={experienceId(experience)} experience={experience} onPreview={onPreview} />
				))}
			</ol>
			{fine && <PreviewCard preview={preview} x={x} y={y} />}
		</section>
	);
}
