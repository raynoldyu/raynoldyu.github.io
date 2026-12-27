'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import type { PointerEvent } from 'react';
import { projects, type Project } from '../content';
import { ArrowUpRight } from './icons';
import SectionHeading from './SectionHeading';

function trackPointer(e: PointerEvent<HTMLElement>) {
	const rect = e.currentTarget.getBoundingClientRect();
	e.currentTarget.style.setProperty('--x', `${e.clientX - rect.left}px`);
	e.currentTarget.style.setProperty('--y', `${e.clientY - rect.top}px`);
}

function ProjectCard({ project, index }: { project: Project; index: number }) {
	return (
		<motion.li
			initial={{ opacity: 0, y: 28 }}
			whileInView={{ opacity: 1, y: 0 }}
			viewport={{ once: true, margin: '0px 0px -10% 0px' }}
			transition={{ duration: 0.9, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
		>
			<a
				href={project.url}
				target="_blank"
				rel="noopener noreferrer"
				onPointerMove={trackPointer}
				className="group relative block h-full rounded-[28px] bg-white/[0.07] p-px [--x:50%] [--y:0%]"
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
					<div className="relative m-2 mb-0 aspect-[16/9] overflow-hidden rounded-[20px] bg-zinc-900">
						<Image
							src={project.image}
							alt={`Screenshot of ${project.title}`}
							width={project.imageSize.width}
							height={project.imageSize.height}
							sizes="(min-width: 1152px) 560px, (min-width: 768px) 50vw, 100vw"
							className="h-full w-full object-cover object-center opacity-80 transition duration-700 ease-out group-hover:scale-[1.035] group-hover:opacity-100"
						/>
						<span aria-hidden className="absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/[0.06]" />
						<span aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#0c0c0e]/70 to-transparent" />
					</div>
					<div className="flex flex-1 flex-col gap-3 p-6 md:p-7">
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
		</motion.li>
	);
}

export default function ProjectsSection() {
	return (
		<section id="projects" aria-labelledby="projects-heading" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-16 sm:px-8 md:py-28">
			<SectionHeading id="projects-heading" index="02" label="Projects">
				Things I&rsquo;ve <em className="italic text-zinc-400">built</em>
			</SectionHeading>
			<ul className="mt-14 grid gap-5 md:mt-20 md:grid-cols-2 md:gap-6">
				{projects.map((project, index) => (
					<ProjectCard key={project.url} project={project} index={index} />
				))}
			</ul>
		</section>
	);
}
