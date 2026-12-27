'use client';

import { motion, useScroll, useTransform, type MotionStyle } from 'framer-motion';
import { useRef } from 'react';
import { MOTION_OK, useMediaQuery } from '../hooks';

const SETTLE_AT = 0.45;
const SOFT = 0.45;
const STILL: MotionStyle = { y: 0, scale: 1, maskImage: 'none', WebkitMaskImage: 'none' };

function maskFor(progress: number): string {
	if (progress >= 1 || typeof window === 'undefined') return 'none';
	const vh = window.innerHeight;
	const solid = progress * (1 - SETTLE_AT) * vh - (1 - progress) * SOFT * vh;
	return `linear-gradient(to bottom, #000 ${solid.toFixed(1)}px, transparent ${(solid + SOFT * vh).toFixed(1)}px)`;
}

export default function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
	const ref = useRef<HTMLDivElement>(null);
	const enabled = useMediaQuery(MOTION_OK);
	const { scrollYProgress: fromTop } = useScroll({ target: ref, offset: ['start end', `start ${SETTLE_AT}`] });
	const { scrollYProgress: fromEnd } = useScroll({ target: ref, offset: ['end 1.2', 'end end'] });
	const progress = useTransform([fromTop, fromEnd], ([top, end]: number[]) => Math.max(top, end));
	const y = useTransform(progress, [0, 1], [56, 0]);
	const scale = useTransform(progress, [0, 1], [0.955, 1]);
	const mask = useTransform(progress, maskFor);

	return (
		<motion.div ref={ref} className={className} style={enabled ? { y, scale, maskImage: mask, WebkitMaskImage: mask, transformOrigin: '50% 0%' } : STILL}>
			{children}
		</motion.div>
	);
}
