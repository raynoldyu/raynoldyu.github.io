'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { profile } from '../content';
import { ArrowUpRight, CheckIcon, CopyIcon, GitHubIcon, LinkedInIcon } from './icons';
import { Eyebrow } from './SectionHeading';

type CopyState = 'idle' | 'copied';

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
	return (
		<section id="contact" aria-labelledby="contact-heading" className="relative mx-auto max-w-6xl scroll-mt-16 px-5 pb-24 pt-16 sm:px-8 md:pb-36 md:pt-28">
			<Eyebrow index="03" label="Contact" />
			<motion.h2
				id="contact-heading"
				initial={{ opacity: 0, y: 30 }}
				whileInView={{ opacity: 1, y: 0 }}
				viewport={{ once: true, margin: '0px 0px -10% 0px' }}
				transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
				className="mt-6 font-serif text-[clamp(3.5rem,12vw,10.5rem)] font-normal leading-[0.88] tracking-[-0.035em] text-zinc-50"
			>
				Let&rsquo;s build
				<br />
				<em className="italic text-accent">something.</em>
			</motion.h2>
			<div className="mt-12 flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-8">
				<CopyEmail />
				<ul className="flex items-center gap-6 text-[15px]">
					{links.map(({ label, href, Icon }) => (
						<li key={label}>
							<a
								href={href}
								target="_blank"
								rel="noopener noreferrer"
								className="group inline-flex items-center gap-2 rounded text-zinc-400 transition-colors hover:text-zinc-50"
							>
								<Icon className="h-4 w-4" />
								{label}
								<ArrowUpRight className="h-3.5 w-3.5 opacity-50 transition duration-300 group-hover:-translate-y-px group-hover:translate-x-px group-hover:opacity-100" />
							</a>
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}
