export const MAX_RIPPLES = 6;

export type Ripple = { x: number; y: number; at: number };

export const ripples: Ripple[] = [];

export function addRipple(x: number, y: number) {
	ripples.push({ x, y, at: performance.now() });
	if (ripples.length > MAX_RIPPLES) ripples.shift();
}
