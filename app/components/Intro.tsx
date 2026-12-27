'use client';

import { useEffect } from 'react';
import { profile } from '../content';

export const INTRO_SECONDS = 0.8;
const INTRO_KEY = 'ry-intro';
const INTRO_TOTAL_MS = 1200;

export const introScript = `try{if(!sessionStorage.getItem('${INTRO_KEY}')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.dataset.intro='play'}catch(e){}`;

export default function Intro() {
	useEffect(() => {
		const root = document.documentElement;
		if (root.dataset.intro !== 'play') return;
		try {
			sessionStorage.setItem(INTRO_KEY, '1');
		} catch {}
		const finish = () => {
			delete root.dataset.intro;
			window.removeEventListener('pointerdown', finish);
			window.removeEventListener('keydown', finish);
		};
		const id = setTimeout(finish, INTRO_TOTAL_MS);
		window.addEventListener('pointerdown', finish);
		window.addEventListener('keydown', finish);
		return () => {
			clearTimeout(id);
			finish();
		};
	}, []);

	return (
		<div aria-hidden className="intro fixed inset-0 z-[90] flex-col items-center justify-center gap-6 bg-ink">
			<span className="intro-mark font-serif text-6xl italic leading-none text-zinc-50">
				R<span className="text-accent">y</span>
			</span>
			<span className="relative h-px w-40 overflow-hidden bg-white/10">
				<span className="intro-bar absolute inset-0 bg-accent" />
			</span>
			<span className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
				{profile.role} · {profile.location}
			</span>
		</div>
	);
}
