'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { profile, sections, type SectionId } from '../content';
import { GitHubIcon, LinkedInIcon } from './icons';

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
				<a href="#top" className="group flex items-center gap-3 rounded-full" aria-label={`${profile.name}, back to top`}>
					<span className="flex h-8 w-8 items-center justify-center whitespace-nowrap rounded-full border border-white/15 bg-white/[0.03] pr-px font-serif text-[16px] italic leading-none text-zinc-100 transition-colors group-hover:border-accent/60">
						R<span className="text-accent">y</span>
					</span>
					<span className="hidden text-sm font-medium tracking-tight text-zinc-200 sm:inline">{profile.name}</span>
				</a>

				<div className="flex items-center gap-1 sm:gap-2">
					<ul className="flex items-center">
						{sections.map(({ id, label }) => (
							<li key={id}>
								<a
									href={`#${id}`}
									aria-current={active === id ? 'location' : undefined}
									className={`relative block rounded-full px-3 py-1.5 text-[13px] transition-colors ${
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
					<span aria-hidden className="mx-1 hidden h-4 w-px bg-white/10 sm:block" />
					<ul className="hidden items-center sm:flex">
						{socials.map(({ label, href, Icon }) => (
							<li key={label}>
								<a
									href={href}
									target="_blank"
									rel="noopener noreferrer"
									aria-label={label}
									className="grid h-8 w-8 place-items-center rounded-full text-zinc-400 transition-colors hover:text-zinc-50"
								>
									<Icon className="h-[15px] w-[15px]" />
								</a>
							</li>
						))}
					</ul>
				</div>
			</nav>
		</header>
	);
}
