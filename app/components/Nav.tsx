'use client';

import { motion, useScroll, useSpring } from 'framer-motion';
import { useEffect, useState } from 'react';
import { profile, sections, type SectionId } from '../content';
import { useCommand } from './command/CommandLayer';
import { FINE_POINTER, useMediaQuery } from './hooks';
import { GitHubIcon, LinkedInIcon } from './icons';

function useModifierLabel() {
	const [label, setLabel] = useState('⌘K');
	useEffect(() => {
		if (!/Mac|iPhone|iPad/.test(navigator.platform)) setLabel('Ctrl K');
	}, []);
	return label;
}

function PaletteChip() {
	const { openPalette } = useCommand();
	const fine = useMediaQuery(FINE_POINTER, true);
	const shortcut = useModifierLabel();
	return (
		<button
			type="button"
			onClick={openPalette}
			aria-keyshortcuts="Meta+K Control+K"
			className="ml-1 flex h-8 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 font-mono text-[11px] text-zinc-300 transition-colors hover:border-white/25 hover:text-zinc-50"
		>
			<svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={1.5}>
				<circle cx="7" cy="7" r="4.5" />
				<path d="m10.5 10.5 3 3" strokeLinecap="round" />
			</svg>
			<span className="sr-only">Open command palette</span>
			{fine && <span>{shortcut}</span>}
		</button>
	);
}

function ScrollProgress() {
	const { scrollYProgress } = useScroll();
	const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 40, mass: 0.3 });
	return <motion.span aria-hidden style={{ scaleX }} className="absolute inset-x-0 bottom-[-1px] h-px origin-left bg-gradient-to-r from-accent/30 via-accent to-accent" />;
}

function useScrolled(threshold: number) {
	const [scrolled, setScrolled] = useState(false);
	useEffect(() => {
		const onScroll = () => setScrolled(window.scrollY > threshold);
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	}, [threshold]);
	return scrolled;
}

function useActiveSection() {
	const [active, setActive] = useState<SectionId | null>(null);
	useEffect(() => {
		const visible = new Set<SectionId>();
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					const section = sections.find((s) => s.id === entry.target.id);
					if (!section) continue;
					if (entry.isIntersecting) visible.add(section.id);
					else visible.delete(section.id);
				}
				setActive(sections.findLast((s) => visible.has(s.id))?.id ?? null);
			},
			{ rootMargin: '-40% 0px -55% 0px' },
		);
		for (const { id } of sections) {
			const el = document.getElementById(id);
			if (el) observer.observe(el);
		}
		return () => observer.disconnect();
	}, []);
	return active;
}

const socials = [
	{ label: 'GitHub', href: profile.links.github, Icon: GitHubIcon },
	{ label: 'LinkedIn', href: profile.links.linkedin, Icon: LinkedInIcon },
] as const;

export default function Nav() {
	const scrolled = useScrolled(24);
	const active = useActiveSection();

	return (
		<header
			className={`fixed inset-x-0 top-0 z-40 border-b transition-[background-color,border-color,backdrop-filter] duration-500 ${
				scrolled ? 'border-white/[0.06] bg-ink/70 backdrop-blur-xl backdrop-saturate-150' : 'border-transparent bg-transparent'
			}`}
		>
			<nav aria-label="Primary" className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
				<a href="#top" className="group flex items-center gap-3 rounded-full">
					<span aria-hidden className="flex h-8 w-8 items-center justify-center whitespace-nowrap rounded-full border border-white/15 bg-white/[0.03] pr-px font-serif text-[16px] italic leading-none text-zinc-100 transition-colors group-hover:border-accent/60">
						R<span className="text-accent">y</span>
					</span>
					<span className="sr-only text-sm font-medium tracking-tight text-zinc-200 sm:not-sr-only">{profile.name}</span>
					<span className="sr-only">, back to top</span>
				</a>

				<div className="flex items-center gap-1 sm:gap-2">
					<ul className="flex items-center">
						{sections.map(({ id, label }) => (
							<li key={id}>
								<a
									href={`#${id}`}
									aria-current={active === id ? 'location' : undefined}
									className={`relative block rounded-full px-2.5 py-1.5 text-[13px] transition-colors sm:px-3 ${
										active === id ? 'text-zinc-50' : 'text-zinc-400 hover:text-zinc-100'
									}`}
								>
									{active === id && (
										<motion.span
											layoutId="nav-active"
											className="absolute inset-0 -z-10 rounded-full border border-white/10 bg-white/[0.06]"
											transition={{ type: 'spring', stiffness: 380, damping: 32 }}
										/>
									)}
									{label}
								</a>
							</li>
						))}
					</ul>
					<span aria-hidden className="mx-1 hidden h-4 w-px bg-white/10 md:block" />
					<ul className="hidden items-center md:flex">
						{socials.map(({ label, href, Icon }) => (
							<li key={label}>
								<a
									href={href}
									target="_blank"
									rel="noopener noreferrer"
									aria-label={label}
									data-cursor="Open"
									className="grid h-8 w-8 place-items-center rounded-full text-zinc-400 transition-colors hover:text-zinc-50"
								>
									<Icon className="h-[15px] w-[15px]" />
								</a>
							</li>
						))}
					</ul>
					<PaletteChip />
				</div>
			</nav>
			<ScrollProgress />
		</header>
	);
}
