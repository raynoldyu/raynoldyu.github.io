export type SceneId = 'hero' | 'experience' | 'projects' | 'off-the-clock' | 'mcu' | 'tcg' | 'skiing' | 'running' | 'noodles';

export type RGB = readonly [number, number, number];

export type ScenePalette = {
	base: RGB;
	accent: RGB;
	glow: RGB;
	blend: number;
	intensity: number;
};

export const scenes: Record<SceneId, ScenePalette> = {
	hero: { base: [9, 9, 11], accent: [255, 128, 74], glow: [255, 224, 199], blend: 0, intensity: 1 },
	experience: { base: [10, 9, 11], accent: [240, 108, 72], glow: [255, 196, 150], blend: 0.35, intensity: 0.62 },
	projects: { base: [8, 9, 14], accent: [108, 128, 255], glow: [196, 150, 255], blend: 0.4, intensity: 0.62 },
	'off-the-clock': { base: [7, 11, 12], accent: [60, 190, 165], glow: [150, 220, 255], blend: 0.4, intensity: 0.62 },
	mcu: { base: [13, 6, 7], accent: [236, 44, 54], glow: [255, 196, 84], blend: 0.7, intensity: 0.7 },
	tcg: { base: [10, 7, 18], accent: [150, 92, 255], glow: [90, 230, 255], blend: 0.6, intensity: 0.7 },
	skiing: { base: [8, 11, 17], accent: [110, 176, 255], glow: [230, 242, 255], blend: 0.4, intensity: 0.66 },
	running: { base: [14, 8, 10], accent: [255, 104, 150], glow: [255, 150, 64], blend: 0.65, intensity: 0.74 },
	noodles: { base: [13, 10, 6], accent: [236, 150, 52], glow: [255, 220, 150], blend: 0.4, intensity: 0.7 },
};

export function isSceneId(value: string | undefined): value is SceneId {
	return value !== undefined && Object.prototype.hasOwnProperty.call(scenes, value);
}

export function sceneAttr(id: SceneId) {
	return { 'data-scene': id } as const;
}
