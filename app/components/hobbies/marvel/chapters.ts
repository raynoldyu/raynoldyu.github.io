import type { MarvelChapter } from './types';

export const chapters: readonly MarvelChapter[] = [
	{
		id: 'infinity-war',
		film: 'Infinity War',
		year: 2018,
		palette: { wash: 'linear-gradient(180deg,#140d1c 0%,#22142e 52%,#2a1730 70%,#100a14 100%)', accent: '#d9b45a' },
		caption: 'Perfectly balanced, as all things should be.',
	},
	{
		id: 'endgame',
		film: 'Endgame',
		year: 2019,
		palette: { wash: 'linear-gradient(180deg,#120a09 0%,#1f0f0c 55%,#2a140b 78%,#0e0706 100%)', accent: '#e8a23c' },
		caption: 'And I... am... Iron Man.',
	},
	{
		id: 'doomsday',
		film: 'Doomsday',
		year: 2026,
		palette: { wash: 'linear-gradient(180deg,#0a100c 0%,#111a13 50%,#1d140b 82%,#0b0806 100%)', accent: '#7fae6a' },
		caption: 'Doom has arrived.',
	},
];
