'use client';

import { useCallback, useSyncExternalStore } from 'react';

export function useMediaQuery(query: string, serverValue = false): boolean {
	const subscribe = useCallback(
		(onChange: () => void) => {
			const media = window.matchMedia(query);
			media.addEventListener('change', onChange);
			return () => media.removeEventListener('change', onChange);
		},
		[query],
	);
	return useSyncExternalStore(
		subscribe,
		() => window.matchMedia(query).matches,
		() => serverValue,
	);
}

export const FINE_POINTER = '(pointer: fine)';
export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
export const MOTION_OK = '(prefers-reduced-motion: no-preference)';
export const DEPTH_MOTION = '(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

export function prefersReducedMotion(): boolean {
	return window.matchMedia(REDUCED_MOTION).matches;
}
