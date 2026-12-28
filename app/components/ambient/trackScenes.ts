import { isSceneId, type SceneId } from '../../scenes';

type Tracked = { id: SceneId; parent: Element | null; depth: number; visible: number };

const SELECTOR = '[data-scene]';
const THRESHOLDS = Array.from({ length: 51 }, (_, i) => i / 50);

function touchesScene(nodes: NodeList) {
	for (const node of nodes) if (node instanceof Element && (node.matches(SELECTOR) || node.querySelector(SELECTOR))) return true;
	return false;
}

export function trackScenes(onScene: (id: SceneId) => void): () => void {
	const tracked = new Map<Element, Tracked>();
	let current: SceneId | null = null;

	const pick = () => {
		const own = new Map<Element, number>();
		for (const [el, scene] of tracked) own.set(el, (own.get(el) ?? 0) + scene.visible);
		for (const scene of tracked.values()) if (scene.parent) own.set(scene.parent, (own.get(scene.parent) ?? 0) - scene.visible);
		let best: Tracked | null = null;
		let bestOwn = 0;
		for (const [el, scene] of tracked) {
			const share = own.get(el) ?? 0;
			if (share > bestOwn || (best && share === bestOwn && scene.depth > best.depth)) {
				best = scene;
				bestOwn = share;
			}
		}
		if (best && best.id !== current) {
			current = best.id;
			onScene(best.id);
		}
	};

	const io = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				const scene = tracked.get(entry.target);
				if (scene) scene.visible = entry.isIntersecting ? entry.intersectionRect.height : 0;
			}
			pick();
		},
		{ threshold: THRESHOLDS },
	);

	const scan = () => {
		const found = new Set(document.querySelectorAll<HTMLElement>(SELECTOR));
		for (const el of tracked.keys()) {
			if (found.has(el as HTMLElement)) continue;
			io.unobserve(el);
			tracked.delete(el);
		}
		for (const el of found) {
			const id = el.dataset.scene;
			if (!isSceneId(id)) continue;
			const parent = el.parentElement?.closest(SELECTOR) ?? null;
			let depth = 0;
			for (let up = parent; up; up = up.parentElement?.closest(SELECTOR) ?? null) depth++;
			const scene = tracked.get(el);
			if (scene) Object.assign(scene, { id, parent, depth });
			else {
				tracked.set(el, { id, parent, depth, visible: 0 });
				io.observe(el);
			}
		}
		pick();
	};

	const mutations = new MutationObserver((records) => {
		if (records.some((r) => r.type === 'attributes' || touchesScene(r.addedNodes) || touchesScene(r.removedNodes))) scan();
	});

	scan();
	mutations.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-scene'] });
	return () => {
		mutations.disconnect();
		io.disconnect();
	};
}
