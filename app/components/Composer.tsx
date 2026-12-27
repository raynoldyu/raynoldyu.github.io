'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { composerSlots, type ComposerSlot } from '../content';
import { draftStore, isComplete, mailtoHref, sentenceParts, sentenceText, useDraft, type Draft, type SlotId } from './compose';
import { prefersReducedMotion } from './hooks';
import { ArrowUpRight } from './icons';
import Magnetic from './Magnetic';

const SPRING = { type: 'spring', stiffness: 420, damping: 32 } as const;
const BLANK = '\u00a0'.repeat(9);

type Flight = { id: string; text: string; from: DOMRect; to: DOMRect };

function pick(slot: SlotId, value: string) {
	const draft = draftStore.get();
	draftStore.set({ ...draft, picks: { ...draft.picks, [slot]: value } });
}

function SlotGroup({ slot, index, value }: { slot: ComposerSlot; index: number; value: string | null }) {
	const refs = useRef<(HTMLButtonElement | null)[]>([]);
	const selected = value === null ? -1 : slot.options.indexOf(value);

	const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
		const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
		if (delta === undefined) return;
		e.preventDefault();
		const next = (i + delta + slot.options.length) % slot.options.length;
		pick(slot.id, slot.options[next]);
		refs.current[next]?.focus();
	};

	return (
		<div className="grid gap-3 md:grid-cols-[8.5rem_1fr] md:items-center">
			<p id={`slot-${slot.id}`} className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400">
				<span className="text-accent">0{index + 1}</span> {slot.label}
			</p>
			<div role="radiogroup" aria-labelledby={`slot-${slot.id}`} className="flex flex-wrap gap-2">
				{slot.options.map((option, i) => {
					const checked = i === selected;
					return (
						<button
							key={option}
							ref={(el) => {
								refs.current[i] = el;
							}}
							type="button"
							role="radio"
							aria-checked={checked}
							tabIndex={checked || (selected === -1 && i === 0) ? 0 : -1}
							data-chip={`${slot.id}:${option}`}
							onClick={() => pick(slot.id, option)}
							onKeyDown={(e) => onKeyDown(e, i)}
							className={`relative isolate rounded-full border px-4 py-2 text-[14px] transition-colors duration-200 ${
								checked ? 'border-transparent text-ink' : 'border-white/10 text-zinc-300 hover:border-white/25 hover:text-zinc-50'
							}`}
						>
							{checked && <motion.span layoutId={`chip-${slot.id}`} transition={SPRING} className="absolute inset-0 -z-10 rounded-full bg-accent" />}
							{option}
						</button>
					);
				})}
			</div>
		</div>
	);
}

function Sentence({ draft, landing }: { draft: Draft; landing: boolean }) {
	const name = draft.name.trim();
	return (
		<p aria-hidden data-sentence className="font-serif text-[clamp(1.85rem,4.4vw,3.4rem)] leading-[1.14] tracking-[-0.015em] text-zinc-200">
			{sentenceParts(draft).map((part, i) =>
				part.kind === 'text' ? (
					<span key={i}>{part.text}</span>
				) : (
					<span key={i} className="whitespace-nowrap">
					<span data-word={part.slot} className="relative inline-block whitespace-normal">
						<AnimatePresence mode="popLayout" initial={false}>
							{part.value ? (
								<motion.em
									key={part.value}
									initial={{ opacity: 0, y: '0.4em' }}
									animate={{ opacity: landing ? 0 : 1, y: '0em' }}
									exit={{ opacity: 0, y: '-0.4em' }}
									transition={landing ? { duration: 0 } : SPRING}
									className="inline-block italic text-accent"
								>
									{part.value}
								</motion.em>
							) : (
								<motion.span key="blank" exit={{ opacity: 0 }} className="inline-block border-b-2 border-dashed border-white/20">
									{BLANK}
								</motion.span>
							)}
						</AnimatePresence>
					</span>
					{part.suffix}
					</span>
				),
			)}
			{name && (
				<span>
					{' '}
					— from <em className="italic text-accent">{name}</em>
				</span>
			)}
		</p>
	);
}

function Flights({ flights, onDone }: { flights: readonly Flight[]; onDone: () => void }) {
	return flights.map((f, i) => (
		<motion.span
			key={f.id}
			aria-hidden
			data-flight
			className="pointer-events-none fixed left-0 top-0 z-[60] flex items-center justify-center whitespace-nowrap rounded-full bg-accent text-[14px] text-ink"
			style={{ width: f.from.width, height: f.from.height }}
			initial={{ x: f.from.left, y: f.from.top, opacity: 1, scale: 1 }}
			animate={{
				x: f.to.left + f.to.width / 2 - f.from.width / 2,
				y: f.to.top + f.to.height / 2 - f.from.height / 2,
				opacity: [1, 1, 0],
				scale: [1, 1.08, 0.7],
			}}
			transition={{ duration: 0.75, delay: i * 0.09, ease: [0.65, 0, 0.35, 1] }}
			onAnimationComplete={() => i === flights.length - 1 && onDone()}
		>
			{f.text}
		</motion.span>
	));
}

function Sparks({ burst }: { burst: number }) {
	const particles = useMemo(
		() =>
			Array.from({ length: burst ? 12 : 0 }, (_, i) => {
				const angle = (i / 12) * Math.PI * 2 + Math.random() * 0.5;
				const distance = 46 + Math.random() * 44;
				return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, size: 3 + Math.random() * 4 };
			}),
		[burst],
	);
	return (
		<span key={burst} aria-hidden className="pointer-events-none absolute left-1/2 top-1/2">
			{particles.map((p, i) => (
				<motion.span
					key={i}
					data-spark
					className="absolute rounded-full bg-accent"
					style={{ width: p.size, height: p.size, left: -p.size / 2, top: -p.size / 2 }}
					initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
					animate={{ x: p.x, y: p.y, opacity: 0, scale: 0.3 }}
					transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
				/>
			))}
		</span>
	);
}

export default function Composer({ children }: { children: ReactNode }) {
	const draft = useDraft();
	const complete = isComplete(draft);
	const [flights, setFlights] = useState<readonly Flight[]>([]);
	const [burst, setBurst] = useState(0);
	const wasComplete = useRef(complete);
	const lastBurst = useRef(0);

	useLayoutEffect(() => {
		if (complete && !wasComplete.current && !prefersReducedMotion()) {
			const next = composerSlots.flatMap((slot) => {
				const value = draft.picks[slot.id];
				const from = document.querySelector(`[data-chip="${slot.id}:${value}"]`)?.getBoundingClientRect();
				const to = document.querySelector(`[data-word="${slot.id}"]`)?.getBoundingClientRect();
				return value && from && to ? [{ id: `${slot.id}-${performance.now()}`, text: value, from, to }] : [];
			});
			setFlights(next);
		}
		wasComplete.current = complete;
	}, [complete, draft]);

	const onSend = (e: MouseEvent<HTMLAnchorElement>) => {
		if (complete) return;
		e.preventDefault();
		const empty = composerSlots.find((slot) => draft.picks[slot.id] === null);
		document.querySelector<HTMLElement>(`#slot-${empty?.id} + [role="radiogroup"] [tabindex="0"]`)?.focus();
	};

	const onSendHover = () => {
		const now = performance.now();
		if (!complete || prefersReducedMotion() || now - lastBurst.current < 650) return;
		lastBurst.current = now;
		setBurst((b) => b + 1);
	};

	return (
		<div id="composer" data-complete={complete} className="relative mt-12 scroll-mt-24 rounded-[28px] border border-white/[0.08] bg-white/[0.02] p-5 sm:p-8 md:mt-16 md:p-10">
			<Sentence draft={draft} landing={flights.length > 0} />
			<p className="sr-only" aria-live="polite">
				{sentenceText(draft)}
			</p>
			<div className="mt-8 grid gap-5 border-t border-white/[0.06] pt-8 md:mt-10">
				{composerSlots.map((slot, index) => (
					<SlotGroup key={slot.id} slot={slot} index={index} value={draft.picks[slot.id]} />
				))}
				<label className="grid gap-3 md:grid-cols-[8.5rem_1fr] md:items-center">
					<span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400">
						<span className="text-accent">04</span> from
					</span>
					<input
						value={draft.name}
						onChange={(e) => draftStore.set({ ...draftStore.get(), name: e.target.value })}
						maxLength={40}
						placeholder="Your name (optional)"
						autoComplete="name"
						className="w-full max-w-xs rounded-none border-b border-white/15 bg-transparent py-2 text-[15px] text-zinc-50 outline-none transition-colors placeholder:text-zinc-600 focus:border-accent focus-visible:outline-none"
					/>
				</label>
			</div>
			<div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-5">
				<Magnetic strength={0.3}>
					<a
						href={mailtoHref(draft)}
						data-send
						data-cursor="Send"
						aria-disabled={!complete}
						aria-describedby={complete ? undefined : 'send-hint'}
						onClick={onSend}
						onPointerEnter={onSendHover}
						className={`relative inline-flex h-14 items-center gap-3 rounded-full px-7 text-base font-medium transition-[background-color,color,box-shadow] duration-300 ${
							complete ? 'bg-accent text-ink shadow-[0_10px_40px_-10px_rgb(var(--accent)/0.7)]' : 'bg-white/[0.06] text-zinc-400'
						}`}
					>
						<Sparks burst={burst} />
						Send it
						<ArrowUpRight className="h-4 w-4" />
					</a>
				</Magnetic>
				{children}
				<p id="send-hint" className={`w-full font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400 transition-opacity ${complete ? 'opacity-0' : 'opacity-100'}`}>
					Pick one from each row to send
				</p>
			</div>
			<Flights flights={flights} onDone={() => setFlights([])} />
		</div>
	);
}
