'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { prefersReducedMotion } from '../hooks';
import { copyEmail, search, type Action, type Command } from './commands';
import Terminal from './Terminal';

type Overlay = 'closed' | 'palette' | 'terminal';

type CommandApi = { openPalette: () => void; openTerminal: () => void };

const CommandContext = createContext<CommandApi | null>(null);

export function useCommand(): CommandApi {
	const api = useContext(CommandContext);
	if (!api) throw new Error('useCommand needs CommandLayer');
	return api;
}

function isEditable(target: EventTarget | null): boolean {
	return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
}

function flash(el: HTMLElement) {
	el.dataset.flash = 'on';
	setTimeout(() => delete el.dataset.flash, 1600);
}

function Palette({ onClose, onRun }: { onClose: () => void; onRun: (action: Action) => void }) {
	const [query, setQuery] = useState('');
	const [active, setActive] = useState(0);
	const results = useMemo(() => search(query), [query]);
	const inputRef = useRef<HTMLInputElement>(null);
	const selected = results[Math.min(active, results.length - 1)];

	useEffect(() => inputRef.current?.focus(), []);
	useEffect(() => {
		if (selected) document.getElementById(`palette-${selected.id}`)?.scrollIntoView({ block: 'nearest' });
	}, [selected]);

	const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
		const move = { ArrowDown: 1, ArrowUp: -1 }[e.key];
		if (move !== undefined && results.length > 0) {
			e.preventDefault();
			setActive((a) => (Math.min(a, results.length - 1) + move + results.length) % results.length);
		} else if (e.key === 'Enter' && selected) {
			e.preventDefault();
			onRun(selected.action);
		} else if (e.key === 'Escape') {
			e.preventDefault();
			onClose();
		} else if (e.key === 'Tab') {
			e.preventDefault();
		}
	};

	let lastGroup: Command['group'] | null = null;
	return (
		<motion.div
			className="fixed inset-0 z-[80] flex items-start justify-center bg-ink/60 px-3 pt-[12vh] backdrop-blur-sm sm:pt-[16vh]"
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			exit={{ opacity: 0 }}
			transition={{ duration: 0.18 }}
			onMouseDown={(e) => e.target === e.currentTarget && onClose()}
		>
			<motion.div
				role="dialog"
				aria-modal="true"
				aria-label="Command palette"
				data-palette
				className="w-full max-w-[600px] overflow-hidden rounded-2xl border border-white/10 bg-[#0e0e11]/95 shadow-[0_40px_140px_-30px_rgb(0_0_0/0.9)]"
				initial={{ y: -8, scale: 0.98 }}
				animate={{ y: 0, scale: 1 }}
				exit={{ y: -6, scale: 0.98 }}
				transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
			>
				<div className="flex items-center gap-3 border-b border-white/[0.06] px-4">
					<svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-zinc-500" fill="none" stroke="currentColor" strokeWidth={1.5}>
						<circle cx="7" cy="7" r="4.5" />
						<path d="m10.5 10.5 3 3" strokeLinecap="round" />
					</svg>
					<input
						ref={inputRef}
						role="combobox"
						aria-expanded="true"
						aria-controls="palette-list"
						aria-autocomplete="list"
						aria-activedescendant={selected ? `palette-${selected.id}` : undefined}
						aria-label="Search the site"
						value={query}
						onChange={(e) => {
							if (e.target.value.startsWith('/')) return onRun({ kind: 'terminal' });
							setQuery(e.target.value);
							setActive(0);
						}}
						onKeyDown={onKeyDown}
						placeholder="Search, or type / for the terminal"
						spellCheck={false}
						autoComplete="off"
						className="h-14 min-w-0 flex-1 bg-transparent text-[15px] text-zinc-50 outline-none placeholder:text-zinc-500 focus-visible:outline-none"
					/>
					<kbd className="rounded-md border border-white/10 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">esc</kbd>
				</div>
				<ul id="palette-list" role="listbox" aria-label="Results" className="max-h-[min(400px,52svh)] overflow-y-auto overscroll-contain p-2">
					{results.length === 0 && (
						<li role="presentation" className="px-3 py-8 text-center text-sm text-zinc-500">
							No results for &ldquo;{query}&rdquo;
						</li>
					)}
					{results.map((command) => {
						const header = !query && command.group !== lastGroup ? command.group : null;
						lastGroup = command.group;
						const isActive = command === selected;
						return (
							<li key={command.id} role="presentation">
								{header && <p className="px-3 pb-1 pt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-600">{header}</p>}
								<div
									id={`palette-${command.id}`}
									role="option"
									aria-selected={isActive}
									onMouseMove={() => !isActive && setActive(results.indexOf(command))}
									onClick={() => onRun(command.action)}
									className={`flex cursor-pointer items-center justify-between gap-4 rounded-xl px-3 py-2.5 transition-colors duration-150 ${
										isActive ? 'bg-white/[0.06] text-zinc-50' : 'text-zinc-300'
									}`}
								>
									<span className="flex min-w-0 items-center gap-3">
										<span aria-hidden className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${isActive ? 'bg-accent' : 'bg-zinc-700'}`} />
										<span className="truncate text-[14px]">{command.label}</span>
									</span>
									<span className="truncate text-right text-[12px] text-zinc-500">{query ? command.group : command.detail}</span>
								</div>
							</li>
						);
					})}
				</ul>
				<div className="flex items-center gap-4 border-t border-white/[0.06] px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500">
					<span>↑↓ move</span>
					<span>↵ select</span>
					<span className="ml-auto">` terminal</span>
				</div>
			</motion.div>
		</motion.div>
	);
}

export default function CommandLayer({ children }: { children: ReactNode }) {
	const [overlay, setOverlay] = useState<Overlay>('closed');
	const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
	const returnFocus = useRef<HTMLElement | null>(null);

	const show = useCallback((next: Overlay) => {
		setOverlay((current) => {
			if (current === 'closed' && next !== 'closed' && document.activeElement instanceof HTMLElement) returnFocus.current = document.activeElement;
			return next;
		});
	}, []);

	const close = useCallback((focusTarget?: () => HTMLElement | null) => {
		setOverlay('closed');
		requestAnimationFrame(() => {
			const target = focusTarget?.() ?? returnFocus.current;
			if (target && target !== document.body && target.isConnected) target.focus({ preventScroll: true });
		});
	}, []);

	const copy = useCallback(({ text, toast }: Extract<Action, { kind: 'copy' }>) => {
		navigator.clipboard.writeText(text).then(
			() => setToast({ id: Date.now(), text: toast }),
			() => (window.location.href = `mailto:${text}`),
		);
	}, []);

	const run = useCallback(
		(action: Action) => {
			switch (action.kind) {
				case 'terminal':
					return show('terminal');
				case 'open':
					window.open(action.href, '_blank', 'noopener,noreferrer');
					return close();
				case 'copy':
					copy(action);
					return close();
				case 'focus': {
					const el = document.getElementById(action.target);
					el?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
					return close(() => el?.querySelector<HTMLElement>(action.within) ?? null);
				}
				case 'scroll': {
					close();
					const el = document.getElementById(action.target);
					if (!el) return;
					el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: action.target.startsWith('exp-') ? 'center' : 'start' });
					if (action.target.startsWith('exp-')) flash(el);
					return;
				}
			}
		},
		[close, copy, show],
	);

	useEffect(() => {
		const onKeyDown = (e: globalThis.KeyboardEvent) => {
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
				e.preventDefault();
				setOverlay((current) => {
					if (current === 'closed' && document.activeElement instanceof HTMLElement) returnFocus.current = document.activeElement;
					return current === 'palette' ? 'closed' : 'palette';
				});
			} else if (e.key === '`' && !e.metaKey && !e.ctrlKey && (!isEditable(e.target) || (e.target as Element).closest('[data-palette]'))) {
				e.preventDefault();
				show('terminal');
			}
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, [show]);

	useEffect(() => {
		if (!toast) return;
		const id = setTimeout(() => setToast(null), 2400);
		return () => clearTimeout(id);
	}, [toast]);

	const api = useMemo(() => ({ openPalette: () => show('palette'), openTerminal: () => show('terminal') }), [show]);

	return (
		<CommandContext.Provider value={api}>
			{children}
			<AnimatePresence>
				{overlay === 'palette' && <Palette key="palette" onClose={() => close()} onRun={run} />}
				{overlay === 'terminal' && <Terminal key="terminal" onClose={() => close()} onCopyEmail={() => copy(copyEmail)} />}
			</AnimatePresence>
			<div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[85] flex justify-center px-4">
				<AnimatePresence>
					{toast && (
						<motion.p
							key={toast.id}
							initial={{ opacity: 0, y: 12 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0, y: 8 }}
							className="rounded-full border border-white/10 bg-zinc-50 px-4 py-2 text-[13px] font-medium text-ink shadow-lg"
						>
							{toast.text}
						</motion.p>
					)}
				</AnimatePresence>
			</div>
		</CommandContext.Provider>
	);
}
