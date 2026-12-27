'use client';

import { useEffect, useRef, useState } from 'react';
import { useMediaQuery } from './hooks';

type CursorMode = { kind: 'default' } | { kind: 'hover' } | { kind: 'text' } | { kind: 'label'; label: string };

const INTERACTIVE = 'a, button, [role="button"], [role="option"], summary, label';

function modeFor(target: EventTarget | null): CursorMode {
	if (!(target instanceof Element)) return { kind: 'default' };
	const labelled = target.closest<HTMLElement>('[data-cursor]');
	if (labelled?.dataset.cursor) return { kind: 'label', label: labelled.dataset.cursor };
	if (target.closest('input, textarea, [contenteditable="true"]')) return { kind: 'text' };
	if (target.closest(INTERACTIVE)) return { kind: 'hover' };
	return { kind: 'default' };
}

function sameMode(a: CursorMode, b: CursorMode): boolean {
	return a.kind === b.kind && (a.kind !== 'label' || (b.kind === 'label' && a.label === b.label));
}

export default function Cursor() {
	const enabled = useMediaQuery('(pointer: fine) and (prefers-reduced-motion: no-preference)');
	const dotRef = useRef<HTMLDivElement>(null);
	const ringRef = useRef<HTMLDivElement>(null);
	const [mode, setMode] = useState<CursorMode>({ kind: 'default' });
	const [visible, setVisible] = useState(false);
	const [pressed, setPressed] = useState(false);

	useEffect(() => {
		if (!enabled) return;
		const root = document.documentElement;
		root.classList.add('custom-cursor');
		const target = { x: -100, y: -100 };
		const ring = { x: -100, y: -100 };
		let frame = 0;

		const tick = () => {
			ring.x += (target.x - ring.x) * 0.2;
			ring.y += (target.y - ring.y) * 0.2;
			if (dotRef.current) dotRef.current.style.transform = `translate3d(${target.x}px, ${target.y}px, 0)`;
			if (ringRef.current) ringRef.current.style.transform = `translate3d(${ring.x}px, ${ring.y}px, 0)`;
			frame = Math.abs(target.x - ring.x) + Math.abs(target.y - ring.y) > 0.1 ? requestAnimationFrame(tick) : 0;
		};
		const onMove = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return setVisible(false);
			target.x = e.clientX;
			target.y = e.clientY;
			setVisible(true);
			if (!frame) frame = requestAnimationFrame(tick);
		};
		const onOver = (e: PointerEvent) => {
			const next = modeFor(e.target);
			setMode((prev) => (sameMode(prev, next) ? prev : next));
		};
		const onDown = () => setPressed(true);
		const onUp = () => setPressed(false);
		const onLeave = () => setVisible(false);

		window.addEventListener('pointermove', onMove, { passive: true });
		window.addEventListener('pointerover', onOver, { passive: true });
		window.addEventListener('pointerdown', onDown, { passive: true });
		window.addEventListener('pointerup', onUp, { passive: true });
		document.addEventListener('pointerleave', onLeave);
		return () => {
			cancelAnimationFrame(frame);
			root.classList.remove('custom-cursor');
			window.removeEventListener('pointermove', onMove);
			window.removeEventListener('pointerover', onOver);
			window.removeEventListener('pointerdown', onDown);
			window.removeEventListener('pointerup', onUp);
			document.removeEventListener('pointerleave', onLeave);
		};
	}, [enabled]);

	if (!enabled) return null;

	const ringSize = { default: 34, hover: 56, text: 0, label: 76 }[mode.kind];
	return (
		<div aria-hidden className={`pointer-events-none fixed inset-0 z-[100] transition-opacity duration-300 ${visible ? 'opacity-100' : 'opacity-0'}`}>
			<div ref={ringRef} className="absolute left-0 top-0 mix-blend-difference" data-cursor-ring={mode.kind}>
				<div
					className={`grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full ${
						mode.kind === 'label' ? 'border border-transparent bg-white' : 'border border-white/70 bg-transparent'
					}`}
					style={{ width: ringSize, height: ringSize, scale: pressed ? 0.86 : 1, transition: 'width 300ms var(--ease-out), height 300ms var(--ease-out), background-color 300ms, scale 150ms' }}
				>
					{mode.kind === 'label' && <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-black">{mode.label}</span>}
				</div>
			</div>
			<div ref={dotRef} className="absolute left-0 top-0 mix-blend-difference">
				<div className={`h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white transition-opacity duration-200 ${mode.kind === 'label' || mode.kind === 'text' ? 'opacity-0' : 'opacity-100'}`} />
			</div>
		</div>
	);
}
