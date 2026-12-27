'use client';

import { useEffect, useRef, type RefObject } from 'react';

export type CanvasSize = { width: number; height: number; dpr: number };

type Painter = {
	resize?: (size: CanvasSize) => void;
	frame: (ctx: CanvasRenderingContext2D, size: CanvasSize, now: number) => void;
};

export function useCanvas(ref: RefObject<HTMLCanvasElement | null>, running: boolean, painter: Painter) {
	const latest = useRef(painter);
	latest.current = painter;
	const size = useRef<CanvasSize>({ width: 0, height: 0, dpr: 1 });
	const paintRef = useRef<() => void>(() => {});

	useEffect(() => {
		const canvas = ref.current;
		const ctx = canvas?.getContext('2d');
		if (!canvas || !ctx) return;
		const paint = () => {
			if (size.current.width === 0) return;
			ctx.setTransform(size.current.dpr, 0, 0, size.current.dpr, 0, 0);
			latest.current.frame(ctx, size.current, performance.now());
		};
		paintRef.current = paint;
		const observer = new ResizeObserver(([entry]) => {
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			const { width, height } = entry.contentRect;
			size.current = { width, height, dpr };
			canvas.width = Math.round(width * dpr);
			canvas.height = Math.round(height * dpr);
			latest.current.resize?.(size.current);
			paint();
		});
		observer.observe(canvas);
		return () => {
			observer.disconnect();
			paintRef.current = () => {};
		};
	}, [ref]);

	useEffect(() => {
		if (!running) return;
		let frame = 0;
		const tick = () => {
			paintRef.current();
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}, [running]);

	return paintRef;
}
