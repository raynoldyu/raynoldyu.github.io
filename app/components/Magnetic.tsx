'use client';

import { motion, useSpring } from 'framer-motion';
import type { PointerEvent, ReactNode } from 'react';
import { prefersReducedMotion } from './hooks';

const SPRING = { stiffness: 220, damping: 18, mass: 0.4 };

export default function Magnetic({ children, strength = 0.35, className }: { children: ReactNode; strength?: number; className?: string }) {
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
		<div data-magnetic onPointerMove={onMove} onPointerLeave={reset} className={`-m-3 inline-block p-3 ${className ?? ''}`}>
			<motion.div style={{ x, y }}>{children}</motion.div>
		</div>
	);
}
