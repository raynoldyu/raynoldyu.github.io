'use client';

import { motion, useScroll, useSpring } from 'framer-motion';
import { useRef } from 'react';
import { experiences, formatRange, type Experience } from '../content';
import CompanyLogo from './CompanyLogo';
import { ArrowUpRight } from './icons';
import SectionHeading from './SectionHeading';

function Row({ experience }: { experience: Experience }) {
	const range = formatRange(experience.start, experience.end);
	const current = experience.end === 'Present';
	return (
		<motion.li
			initial={{ opacity: 0, y: 24 }}
			whileInView={{ opacity: 1, y: 0 }}
			viewport={{ once: true, margin: '0px 0px -12% 0px' }}
			transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
			className="group relative grid grid-cols-[40px_1fr] gap-x-5 py-7 md:grid-cols-[11rem_40px_1fr] md:gap-x-8 md:py-9"
		>
			<span
				aria-hidden
				className="pointer-events-none absolute -inset-x-3 inset-y-1 rounded-2xl bg-white/[0.025] opacity-0 transition-opacity duration-300 group-hover:opacity-100 md:-inset-x-5"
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
					{experience.location}
				</p>
				<h3 className="text-[17px] font-medium leading-snug tracking-tight text-zinc-50 md:text-lg">{experience.role}</h3>
				<a
					href={experience.url}
					target="_blank"
					rel="noopener noreferrer"
					className="mt-0.5 inline-flex items-center gap-1 rounded text-[15px] text-zinc-400 transition-colors hover:text-accent"
				>
					{experience.company}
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

	return (
		<section id="experience" aria-labelledby="experience-heading" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-16 sm:px-8 md:py-28">
			<SectionHeading id="experience-heading" index="01" label="Experience">
				Where I&rsquo;ve <em className="italic text-zinc-400">worked</em>
			</SectionHeading>
			<ol ref={listRef} className="relative mt-14 md:mt-20">
				<span
					aria-hidden
					className="absolute bottom-10 left-5 top-10 w-px bg-white/[0.08] md:left-[calc(11rem+2rem+20px)]"
				/>
				<motion.span
					aria-hidden
					style={{ scaleY: progress }}
					className="absolute bottom-10 left-5 top-10 w-px origin-top bg-gradient-to-b from-accent via-accent/70 to-accent/20 md:left-[calc(11rem+2rem+20px)]"
				/>
				{experiences.map((experience) => (
					<Row key={`${experience.company}-${experience.start.year}`} experience={experience} />
				))}
			</ol>
		</section>
	);
}
