'use client';

import { useInView } from 'framer-motion';
import { useRef, useState, type ComponentType, type KeyboardEvent } from 'react';
import type { SceneProps } from '../types';
import { chapters } from './chapters';
import Doomsday from './Doomsday';
import Endgame from './Endgame';
import InfinityWar from './InfinityWar';
import styles from './marvel.module.css';
import type { ChapterArtProps, ChapterId } from './types';

const arts: Record<ChapterId, ComponentType<ChapterArtProps>> = {
	'infinity-war': InfinityWar,
	endgame: Endgame,
	doomsday: Doomsday,
};

const tabId = (id: ChapterId) => `mcu-tab-${id}`;
const panelId = (id: ChapterId) => `mcu-panel-${id}`;

export default function MarvelScene({ still }: SceneProps) {
	const rootRef = useRef<HTMLDivElement>(null);
	const tabs = useRef<(HTMLButtonElement | null)[]>([]);
	const inView = useInView(rootRef);
	const [current, setCurrent] = useState<ChapterId>(chapters[0].id);
	const accent = chapters.find((c) => c.id === current)!.palette.accent;

	const select = (index: number) => {
		const next = (index + chapters.length) % chapters.length;
		setCurrent(chapters[next].id);
		tabs.current[next]?.focus();
	};

	const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
		const moves: Record<string, number> = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: chapters.length - 1 };
		if (!(e.key in moves)) return;
		e.preventDefault();
		select(moves[e.key]);
	};

	return (
		<div ref={rootRef} className="absolute inset-0">
			{chapters.map((c) => (
				<div key={c.id} aria-hidden className={styles.wash} data-on={c.id === current || undefined} style={{ background: c.palette.wash }} />
			))}
			<div className="absolute inset-x-2 bottom-4 top-[34%] flex flex-col gap-2 md:bottom-[6%] md:top-[11%] md:left-[40%] md:right-[2%] md:gap-4">
				<div role="tablist" aria-label="MCU chapters" className="relative z-10 mx-auto flex w-full max-w-[34rem] justify-between px-2">
					<span aria-hidden className="absolute inset-x-8 top-[7px] h-px bg-white/15" />
					{chapters.map((c, i) => {
						const selected = c.id === current;
						return (
							<button
								key={c.id}
								ref={(el) => {
									tabs.current[i] = el;
								}}
								type="button"
								role="tab"
								id={tabId(c.id)}
								aria-selected={selected}
								aria-controls={panelId(c.id)}
								tabIndex={selected ? 0 : -1}
								data-cursor={c.film}
								className={`${styles.tab} flex flex-col items-center gap-2 px-1 font-mono text-[10px] uppercase tracking-[0.14em] md:text-[11px]`}
								style={{ color: selected ? accent : 'rgb(161 161 170)' }}
								onClick={() => setCurrent(c.id)}
								onKeyDown={(e) => onKeyDown(e, i)}
							>
								<span aria-hidden className={`${styles.dot} block h-[9px] w-[9px] rounded-full border`} style={{ borderColor: selected ? accent : 'rgb(113 113 122)', background: selected ? accent : '#0c0b0f' }} />
								<span className="flex flex-col items-center leading-tight md:flex-row md:gap-[0.5em]">
									<span>{c.film}</span>
									<span className="opacity-70">
										<span className="max-md:hidden">· </span>
										{c.year}
									</span>
								</span>
							</button>
						);
					})}
				</div>
				<div className="relative min-h-0 flex-1">
					{chapters.map((c) => {
						const Art = arts[c.id];
						const on = c.id === current;
						return (
							<div key={c.id} role="tabpanel" id={panelId(c.id)} aria-labelledby={tabId(c.id)} className={styles.panel} data-on={on || undefined} inert={!on}>
								<Art chapter={c} still={still} live={on && inView} />
							</div>
						);
					})}
				</div>
			</div>
		</div>
	);
}
