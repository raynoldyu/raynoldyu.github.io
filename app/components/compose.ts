'use client';

import { useSyncExternalStore } from 'react';
import { composerSlots, profile, type ComposerSlot } from '../content';

export type SlotId = ComposerSlot['id'];
export type Picks = Readonly<Record<SlotId, string | null>>;
export type Draft = Readonly<{ picks: Picks; name: string }>;

export type SentencePart = { kind: 'text'; text: string } | { kind: 'pick'; slot: SlotId; value: string | null; suffix: string };

export function sentenceParts({ picks }: Draft): readonly SentencePart[] {
	return [
		{ kind: 'text', text: "I'd like to " },
		{ kind: 'pick', slot: 'intent', value: picks.intent, suffix: '' },
		{ kind: 'text', text: ' about ' },
		{ kind: 'pick', slot: 'topic', value: picks.topic, suffix: ',' },
		{ kind: 'text', text: ' ' },
		{ kind: 'pick', slot: 'timing', value: picks.timing, suffix: '.' },
	];
}

export function isComplete({ picks }: Draft): boolean {
	return composerSlots.every((slot) => picks[slot.id] !== null);
}

export function sentenceText(draft: Draft): string {
	const body = sentenceParts(draft)
		.map((part) => (part.kind === 'text' ? part.text : `${part.value ?? '___'}${part.suffix}`))
		.join('');
	const name = draft.name.trim();
	return name ? `${body} — from ${name}` : body;
}

export function mailtoHref(draft: Draft): string {
	const name = draft.name.trim();
	const subject = `Let's ${draft.picks.intent ?? 'say hi'}`;
	const body = `Hi Raynold,\n\n${sentenceText({ ...draft, name: '' })}\n\n${name || 'Sent from your portfolio'}`;
	return `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const empty: Draft = { picks: { intent: null, topic: null, timing: null }, name: '' };
let current = empty;
const listeners = new Set<() => void>();

export const draftStore = {
	get: () => current,
	set(next: Draft) {
		current = next;
		for (const listener of listeners) listener();
	},
	subscribe(listener: () => void) {
		listeners.add(listener);
		return () => listeners.delete(listener);
	},
};

export function useDraft(): Draft {
	return useSyncExternalStore(draftStore.subscribe, draftStore.get, () => empty);
}
