'use client';

import { motion } from 'framer-motion';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { experiences, formatRange, profile, projects } from '../../content';
import { draftStore, isComplete, mailtoHref, sentenceText } from '../compose';

type Tone = 'input' | 'out' | 'accent' | 'dim';
type Line = { id: number; tone: Tone; text: string };
type Output = { lines: readonly (readonly [Tone, string])[]; effect?: 'clear' | 'exit' | 'copy-email' | 'mailto' };
type Program = { about: string; run: (args: readonly string[]) => Output };

const PROMPT = 'guest@raynold ~ %';

const programs: Record<string, Program> = {
	help: {
		about: 'list commands',
		run: () => ({ lines: Object.entries(programs).map(([name, p]) => ['out', `${name.padEnd(12)}${p.about}`] as const) }),
	},
	whoami: {
		about: 'who is this',
		run: () => ({
			lines: [
				['accent', profile.name],
				['out', `${profile.role} at ${profile.company}, ${profile.location}.`],
				['out', `${profile.program} '${String(profile.classOf).slice(2)}, ${profile.school}.`],
			],
		}),
	},
	experience: {
		about: 'where I have worked',
		run: () => ({ lines: experiences.map((e) => ['out', `${formatRange(e.start, e.end).padEnd(22)}${e.company} · ${e.role}`] as const) }),
	},
	projects: {
		about: 'things I have built',
		run: () => ({ lines: projects.flatMap((p) => [['accent', p.title], ['dim', `  ${p.url}`]] as const) }),
	},
	contact: {
		about: 'how to reach me',
		run: () => ({
			lines: [
				['out', `email     ${profile.email}`],
				['out', `github    ${profile.links.github}`],
				['out', `linkedin  ${profile.links.linkedin}`],
			],
		}),
	},
	mail: {
		about: 'show or send your note (mail send)',
		run: (args) => {
			const draft = draftStore.get();
			if (!isComplete(draft)) return { lines: [['out', sentenceText(draft)], ['dim', "pick one chip per row in Contact, then run 'mail send'"]] };
			if (args[0] === 'send') return { lines: [['accent', sentenceText(draft)], ['dim', 'opening your mail app...']], effect: 'mailto' };
			return { lines: [['accent', sentenceText(draft)], ['dim', "run 'mail send' to open your mail app"]] };
		},
	},
	clear: { about: 'clear the screen', run: () => ({ lines: [], effect: 'clear' }) },
	sudo: {
		about: 'try: sudo hire-me',
		run: (args) =>
			args[0] === 'hire-me'
				? {
						lines: [
							['dim', '[sudo] password for recruiter: ********'],
							['accent', 'Access granted. Excellent choice.'],
							['out', `Copied ${profile.email} to your clipboard. Talk soon.`],
						],
						effect: 'copy-email',
					}
				: { lines: [['out', 'usage: sudo hire-me']] },
	},
	exit: { about: 'close the terminal', run: () => ({ lines: [], effect: 'exit' }) },
};

const banner: readonly (readonly [Tone, string])[] = [
	['accent', `raynold.sh  ·  ${profile.role} @ ${profile.company}`],
	['dim', "type 'help' to see commands"],
];

export default function Terminal({ onClose, onCopyEmail }: { onClose: () => void; onCopyEmail: () => void }) {
	const nextId = useRef(0);
	const toLines = (entries: readonly (readonly [Tone, string])[]): Line[] => entries.map(([tone, text]) => ({ id: nextId.current++, tone, text }));
	const [lines, setLines] = useState<Line[]>(() => toLines(banner));
	const [value, setValue] = useState('');
	const [history, setHistory] = useState<readonly string[]>([]);
	const [cursor, setCursor] = useState<number | null>(null);
	const inputRef = useRef<HTMLInputElement>(null);
	const logRef = useRef<HTMLDivElement>(null);

	useEffect(() => inputRef.current?.focus(), []);
	useEffect(() => {
		logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
	}, [lines]);

	const execute = (raw: string) => {
		const input = raw.trim();
		const [name = '', ...args] = input.split(/\s+/);
		const echo: Line = { id: nextId.current++, tone: 'input', text: input };
		if (input) setHistory((h) => [...h, input]);
		setCursor(null);
		setValue('');
		if (!name) return setLines((l) => [...l, echo]);
		const program = programs[name.toLowerCase()];
		const output: Output = program ? program.run(args) : { lines: [['out', `command not found: ${name}. try 'help'`]] };
		if (output.effect === 'exit') return onClose();
		if (output.effect === 'clear') return setLines([]);
		if (output.effect === 'copy-email') onCopyEmail();
		if (output.effect === 'mailto') window.location.href = mailtoHref(draftStore.get());
		setLines((l) => [...l, echo, ...toLines(output.lines)]);
	};

	const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'Escape') {
			e.preventDefault();
			onClose();
		} else if (e.key === 'Enter') {
			e.preventDefault();
			execute(value);
		} else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
			e.preventDefault();
			if (history.length === 0) return;
			const at = cursor === null ? history.length : cursor;
			const next = Math.min(history.length, Math.max(0, at + (e.key === 'ArrowUp' ? -1 : 1)));
			setCursor(next === history.length ? null : next);
			setValue(history[next] ?? '');
		} else if (e.key === 'Tab') {
			e.preventDefault();
			const match = Object.keys(programs).find((name) => value && name.startsWith(value.toLowerCase()));
			if (match) setValue(match);
		}
	};

	return (
		<motion.div
			className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/50 p-3 backdrop-blur-[2px] sm:items-center sm:p-6"
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			exit={{ opacity: 0 }}
			transition={{ duration: 0.18 }}
			onMouseDown={(e) => e.target === e.currentTarget && onClose()}
		>
			<motion.div
				role="dialog"
				aria-modal="true"
				aria-label="Terminal"
				data-terminal
				className="terminal relative flex h-[min(440px,72svh)] w-full max-w-[680px] flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0b0b0d] font-mono text-[13px] leading-relaxed shadow-[0_30px_120px_-20px_rgb(var(--accent)/0.25)]"
				initial={{ y: 16, scale: 0.98 }}
				animate={{ y: 0, scale: 1 }}
				exit={{ y: 10, scale: 0.98 }}
				transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
				onMouseUp={() => window.getSelection()?.isCollapsed && inputRef.current?.focus()}
			>
				<div className="flex h-9 shrink-0 items-center gap-2 border-b border-white/[0.06] px-3.5 text-[11px] text-zinc-400">
					<button type="button" aria-label="Close terminal" onClick={onClose} className="h-3 w-3 rounded-full bg-[#ff5f57]" />
					<span aria-hidden className="h-3 w-3 rounded-full bg-zinc-700" />
					<span aria-hidden className="h-3 w-3 rounded-full bg-zinc-700" />
					<span className="ml-2">{PROMPT.split(' ')[0]}: ~</span>
				</div>
				<div ref={logRef} role="log" aria-live="polite" className="flex-1 overflow-y-auto overscroll-contain px-4 py-3">
					{lines.map((line) => (
						<p
							key={line.id}
							className={`whitespace-pre-wrap break-words ${
								{ input: 'text-zinc-100', out: 'text-zinc-300', accent: 'text-accent', dim: 'text-zinc-400' }[line.tone]
							}`}
						>
							{line.tone === 'input' && <span className="text-accent/80">{PROMPT} </span>}
							{line.text}
						</p>
					))}
					<label className="flex items-center gap-2">
						<span className="shrink-0 text-accent/80">{PROMPT}</span>
						<span className="sr-only">Terminal command</span>
						<input
							ref={inputRef}
							value={value}
							onChange={(e) => setValue(e.target.value)}
							onKeyDown={onKeyDown}
							spellCheck={false}
							autoCapitalize="off"
							autoComplete="off"
							className="min-w-0 flex-1 bg-transparent text-zinc-100 caret-accent outline-none focus-visible:outline-none"
						/>
					</label>
				</div>
			</motion.div>
		</motion.div>
	);
}
