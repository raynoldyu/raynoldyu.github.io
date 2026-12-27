'use client';

import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { useRef } from 'react';
import { manifesto } from '../content';

const words = manifesto.split(' ').map((word) => ({ text: word.replaceAll('*', ''), accent: word.startsWith('*') }));

function Word({ text, accent, index, progress }: { text: string; accent: boolean; index: number; progress: MotionValue<number> }) {
	const start = 0.08 + (index / words.length) * 0.72;
	const opacity = useTransform(progress, [start, start + 0.72 / words.length + 0.04], [0.16, 1]);
	return (
		<>
			<motion.span style={{ opacity }} className={`inline-block motion-reduce:!opacity-100 ${accent ? 'italic text-accent' : ''}`}>
				{text}
			</motion.span>{' '}
		</>
	);
}

export default function Manifesto() {
	const ref = useRef<HTMLElement>(null);
	const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });

	return (
		<section ref={ref} aria-label="About" data-manifesto className="relative h-[210vh] motion-reduce:h-auto">
			<div className="sticky top-0 flex h-[100svh] items-center motion-reduce:static motion-reduce:h-auto motion-reduce:py-28">
				<div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
					<p className="max-w-5xl font-serif text-[clamp(2.1rem,5.4vw,4.6rem)] leading-[1.06] tracking-[-0.02em] text-zinc-50">
						{words.map((word, i) => (
							<Word key={i} index={i} progress={scrollYProgress} {...word} />
						))}
					</p>
				</div>
			</div>
		</section>
	);
}
