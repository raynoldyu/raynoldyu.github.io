import { hobbies, type HobbyId } from '../../content';

export const PINNED_QUERY = '(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

const HOLD = 0.6;
const MOVE = 1;

export const sceneCount = hobbies.length;

export const panLength = sceneCount * HOLD + (sceneCount - 1) * MOVE;

export const trackHeight = `${(panLength + 1) * 100}vh`;

const holdStart = (index: number) => index * (HOLD + MOVE);

export const panStops = {
	input: hobbies.flatMap((_, i) => [holdStart(i) / panLength, (holdStart(i) + HOLD) / panLength]),
	output: hobbies.flatMap((_, i) => [i, i]),
};

export function sceneWindow(index: number): [number, number] {
	return [(holdStart(index) - MOVE * 0.55) / panLength, (holdStart(index) + HOLD * 0.8) / panLength];
}

export const hobbyAnchor = (id: HobbyId) => `hobby-${id}`;

const TRACK_SELECTOR = '[data-pan-track]';

export function goToHobby(id: HobbyId, behavior: ScrollBehavior) {
	const index = hobbies.findIndex((h) => h.id === id);
	const track = document.querySelector<HTMLElement>(TRACK_SELECTOR);
	if (track && window.matchMedia(PINNED_QUERY).matches) {
		const top = track.getBoundingClientRect().top + window.scrollY;
		window.scrollTo({ top: top + (holdStart(index) + HOLD * 0.3) * window.innerHeight, behavior });
		return;
	}
	document.getElementById(hobbyAnchor(id))?.scrollIntoView({ behavior, block: 'start' });
}
