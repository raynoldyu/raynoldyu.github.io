'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { profile, projects, type Project } from '../content';
import { sceneAttr } from '../scenes';
import { prefersReducedMotion } from './hooks';
import { ArrowUpRight, GitHubIcon } from './icons';
import SectionHeading from './SectionHeading';

const RAIL_INSET = 'max(1.25rem, calc((100vw - 72rem) / 2 + 2rem))';

function tilt(e: PointerEvent<HTMLElement>) {
	const el = e.currentTarget;
	const rect = el.getBoundingClientRect();
	const nx = (e.clientX - rect.left) / rect.width - 0.5;
	const ny = (e.clientY - rect.top) / rect.height - 0.5;
	el.style.setProperty('--x', `${e.clientX - rect.left}px`);
	el.style.setProperty('--y', `${e.clientY - rect.top}px`);
	if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
	el.style.setProperty('--rx', `${(-ny * 7).toFixed(2)}deg`);
	el.style.setProperty('--ry', `${(nx * 9).toFixed(2)}deg`);
	el.style.setProperty('--px', nx.toFixed(3));
	el.style.setProperty('--py', ny.toFixed(3));
}

function untilt(e: PointerEvent<HTMLElement>) {
	for (const name of ['--rx', '--ry', '--px', '--py']) e.currentTarget.style.removeProperty(name);
}

function ProjectCard({ project }: { project: Project }) {
	return (
		<li className="w-[84vw] shrink-0 [@media(pointer:coarse)]:snap-start sm:w-[68vw] md:w-[600px] lg:w-[680px]">
			<a
				href={project.url}
				target="_blank"
				rel="noopener noreferrer"
				draggable={false}
				onPointerMove={tilt}
				onPointerLeave={untilt}
				className="tilt-card group relative block h-full rounded-[28px] bg-white/[0.07] p-px [--x:50%] [--y:0%]"
			>
				<span
					aria-hidden
					className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
					style={{ background: 'radial-gradient(420px circle at var(--x) var(--y), rgb(var(--accent) / 0.55), transparent 45%)' }}
				/>
				<div className="relative flex h-full flex-col overflow-hidden rounded-[27px] bg-[#0c0c0e]">
					<span
						aria-hidden
						className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
						style={{ background: 'radial-gradient(520px circle at var(--x) var(--y), rgb(var(--accent) / 0.07), transparent 50%)' }}
					/>
					<span aria-hidden className="shine pointer-events-none absolute inset-0 z-20" />
					<div className="relative m-2 mb-0 aspect-[16/9] overflow-hidden rounded-[20px] bg-zinc-900">
						<Image
							src={project.image}
							alt={`Screenshot of ${project.title}`}
							width={project.imageSize.width}
							height={project.imageSize.height}
							draggable={false}
							sizes="(min-width: 1024px) 680px, (min-width: 768px) 600px, 84vw"
							className="parallax-image h-full w-full object-cover object-center opacity-80 transition-opacity duration-700 group-hover:opacity-100"
						/>
						<span aria-hidden className="absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/[0.06]" />
						<span aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#0c0c0e]/70 to-transparent" />
					</div>
					<div className="parallax-text flex flex-1 flex-col gap-3 p-6 md:p-7">
						<div className="flex items-start justify-between gap-4">
							<h3 className="text-xl font-medium tracking-tight text-zinc-50">{project.title}</h3>
							<span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 text-zinc-400 transition duration-300 group-hover:border-accent/50 group-hover:text-accent">
								<ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px" />
							</span>
						</div>
						<p className="text-[15px] leading-relaxed text-zinc-400">{project.description}</p>
						<ul className="mt-auto flex flex-wrap gap-1.5 pt-3" aria-label="Built with">
							{project.tech.map((tech) => (
								<li key={tech} className="rounded-full border border-white/[0.08] bg-white/[0.02] px-2.5 py-1 font-mono text-[11px] tracking-wide text-zinc-400">
									{tech}
								</li>
							))}
						</ul>
					</div>
				</div>
			</a>
		</li>
	);
}

function MoreCard() {
	return (
		<li className="w-[64vw] shrink-0 [@media(pointer:coarse)]:snap-start sm:w-[44vw] md:w-[340px]">
			<a
				href={profile.links.github}
				target="_blank"
				rel="noopener noreferrer"
				draggable={false}
				data-cursor="Open"
				className="group flex h-full min-h-[320px] flex-col justify-between rounded-[28px] border border-dashed border-white/[0.12] p-7 transition-colors duration-300 hover:border-accent/50"
			>
				<GitHubIcon className="h-6 w-6 text-zinc-500 transition-colors group-hover:text-zinc-50" />
				<span>
					<span className="block font-serif text-4xl leading-[1.05] text-zinc-50">
						More on <em className="italic text-accent">GitHub</em>
					</span>
					<span className="mt-3 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400">
						{profile.links.github.replace('https://', '')}
						<ArrowUpRight className="h-3.5 w-3.5" />
					</span>
				</span>
			</a>
		</li>
	);
}

function useDragScroll() {
	const ref = useRef<HTMLDivElement>(null);
	const [edges, setEdges] = useState({ start: true, end: false });

	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		let drag: { x: number; left: number; moved: boolean; v: number; t: number; lastX: number } | null = null;
		let glide = 0;

		const updateEdges = () => setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
		const onDown = (e: globalThis.PointerEvent) => {
			if (e.pointerType !== 'mouse' || e.button !== 0) return;
			cancelAnimationFrame(glide);
			drag = { x: e.clientX, left: el.scrollLeft, moved: false, v: 0, t: performance.now(), lastX: e.clientX };
		};
		const onMove = (e: globalThis.PointerEvent) => {
			if (!drag) return;
			const dx = e.clientX - drag.x;
			if (!drag.moved && Math.abs(dx) > 4) {
				drag.moved = true;
				el.dataset.dragging = 'true';
				el.setPointerCapture(e.pointerId);
			}
			if (!drag.moved) return;
			const now = performance.now();
			drag.v = 0.8 * ((e.clientX - drag.lastX) / Math.max(1, now - drag.t)) + 0.2 * drag.v;
			drag.t = now;
			drag.lastX = e.clientX;
			el.scrollLeft = drag.left - dx;
		};
		const onUp = () => {
			if (!drag) return;
			const { moved, v } = drag;
			drag = null;
			delete el.dataset.dragging;
			if (!moved) return;
			const block = (click: MouseEvent) => {
				click.preventDefault();
				click.stopPropagation();
			};
			el.addEventListener('click', block, { capture: true, once: true });
			setTimeout(() => el.removeEventListener('click', block, { capture: true }), 0);
			if (prefersReducedMotion()) return;
			let speed = v * 16;
			const step = () => {
				el.scrollLeft -= speed;
				speed *= 0.94;
				if (Math.abs(speed) > 0.4) glide = requestAnimationFrame(step);
			};
			glide = requestAnimationFrame(step);
		};

		updateEdges();
		el.addEventListener('pointerdown', onDown);
		el.addEventListener('pointermove', onMove);
		el.addEventListener('pointerup', onUp);
		el.addEventListener('pointercancel', onUp);
		el.addEventListener('scroll', updateEdges, { passive: true });
		window.addEventListener('resize', updateEdges);
		return () => {
			cancelAnimationFrame(glide);
			el.removeEventListener('pointerdown', onDown);
			el.removeEventListener('pointermove', onMove);
			el.removeEventListener('pointerup', onUp);
			el.removeEventListener('pointercancel', onUp);
			el.removeEventListener('scroll', updateEdges);
			window.removeEventListener('resize', updateEdges);
		};
	}, []);

	const page = (direction: 1 | -1) => {
		const el = ref.current;
		const card = el?.querySelector('li');
		if (!el || !card) return;
		el.scrollBy({ left: direction * (card.getBoundingClientRect().width + 20), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
	};

	return { ref, edges, page };
}

function RailButton({ label, disabled, onClick, flip }: { label: string; disabled: boolean; onClick: () => void; flip?: boolean }) {
	return (
		<button
			type="button"
			aria-label={label}
			disabled={disabled}
			onClick={onClick}
			className="grid h-11 w-11 place-items-center rounded-full border border-white/10 text-zinc-300 transition duration-300 hover:border-white/30 hover:text-zinc-50 disabled:opacity-30"
		>
			<svg aria-hidden viewBox="0 0 16 16" className={`h-4 w-4 ${flip ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
				<path d="M3 8h10M9 4l4 4-4 4" />
			</svg>
		</button>
	);
}

export default function ProjectsSection() {
	const { ref, edges, page } = useDragScroll();

	return (
		<section id="projects" aria-labelledby="projects-heading" {...sceneAttr('projects')} className="scroll-mt-16 py-16 md:py-28">
			<div className="mx-auto flex max-w-6xl items-end justify-between gap-6 px-5 sm:px-8">
				<SectionHeading id="projects-heading" index="02" label="Projects">
					Things I&rsquo;ve <em className="italic text-zinc-400">built</em>
				</SectionHeading>
				<div className="hidden gap-2 sm:flex">
					<RailButton label="Previous project" disabled={edges.start} onClick={() => page(-1)} flip />
					<RailButton label="Next project" disabled={edges.end} onClick={() => page(1)} />
				</div>
			</div>
			<div
				ref={ref}
				role="region"
				aria-label="Projects, scroll horizontally"
				tabIndex={0}
				data-cursor="Drag"
				data-rail
				onDragStart={(e) => e.preventDefault()}
				className="rail mt-14 overflow-x-auto overscroll-x-contain [@media(pointer:coarse)]:snap-x [@media(pointer:coarse)]:snap-mandatory md:mt-20"
				style={{ paddingInline: RAIL_INSET, scrollPaddingInline: RAIL_INSET }}
			>
				<motion.ul
					initial={{ opacity: 0, x: 60 }}
					whileInView={{ opacity: 1, x: 0 }}
					viewport={{ once: true, margin: '0px 0px -10% 0px' }}
					transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
					className="flex w-max gap-5 pb-6 pt-2"
				>
					{projects.map((project) => (
						<ProjectCard key={project.url} project={project} />
					))}
					<MoreCard />
				</motion.ul>
			</div>
		</section>
	);
}
