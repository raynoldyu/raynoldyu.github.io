// The six Infinity Stones, shared by the Infinity War and Endgame gauntlets.

export type StoneName = 'power' | 'space' | 'reality' | 'soul' | 'time' | 'mind';

export const STONE_COLOR: Record<StoneName, { base: string; deep: string }> = {
	power: { base: '#9a45e0', deep: '#3e1166' },
	space: { base: '#3d82f2', deep: '#0f2c78' },
	reality: { base: '#e0303c', deep: '#6a0710' },
	soul: { base: '#ff8a24', deep: '#8a3404' },
	time: { base: '#2fbf5e', deep: '#0b5426' },
	mind: { base: '#ffd23d', deep: '#a06a04' },
};

type StoneProps = {
	cx: number;
	cy: number;
	rx: number;
	ry: number;
	name: StoneName;
	/** Id prefix of the chapter's defs (`iw` or `eg`). */
	prefix: string;
	/** Fill of the metal setting around the stone. */
	setting: string;
	flareClass?: string;
};

/** A cabochon stone in its setting. Needs `<StoneDefs prefix>` in the same SVG. */
export function Stone({ cx, cy, rx, ry, name, prefix, setting, flareClass }: StoneProps) {
	const { base } = STONE_COLOR[name];
	return (
		<g>
			<ellipse cx={cx} cy={cy + 1.5} rx={rx + 5} ry={ry + 5} fill="#000" opacity="0.35" />
			<ellipse cx={cx} cy={cy} rx={rx + 4.5} ry={ry + 4.5} fill={setting} />
			<ellipse cx={cx} cy={cy} rx={rx + 4.5} ry={ry + 4.5} fill={`url(#${prefix}-bezel)`} />
			<ellipse cx={cx} cy={cy} rx={rx + 1.2} ry={ry + 1.2} fill="#1a0f03" />
			<ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${prefix}-stone-${name})`} />
			<ellipse cx={cx} cy={cy + ry * 0.18} rx={rx * 0.62} ry={ry * 0.55} fill={base} opacity="0.55" />
			<path d={`M ${cx - rx * 0.78} ${cy - ry * 0.1} Q ${cx} ${cy - ry * 0.95} ${cx + rx * 0.78} ${cy - ry * 0.1}`} fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth={Math.max(1, rx * 0.1)} />
			<ellipse cx={cx - rx * 0.34} cy={cy - ry * 0.42} rx={rx * 0.26} ry={ry * 0.15} fill="#fff" opacity="0.9" transform={`rotate(-24 ${cx - rx * 0.34} ${cy - ry * 0.42})`} />
			<circle cx={cx + rx * 0.38} cy={cy + ry * 0.4} r={Math.max(0.8, rx * 0.08)} fill="#fff" opacity="0.7" />
			{flareClass && <ellipse className={flareClass} cx={cx} cy={cy} rx={rx * 1.05} ry={ry * 1.05} fill="#fff" opacity="0" />}
		</g>
	);
}

/** Radial gradients for each stone plus the bezel shading, ids prefixed with `prefix`. */
export function StoneDefs({ prefix }: { prefix: string }) {
	return (
		<>
			{(Object.keys(STONE_COLOR) as StoneName[]).map((name) => (
				<radialGradient key={name} id={`${prefix}-stone-${name}`} cx="0.42" cy="0.36" r="0.72">
					<stop offset="0" stopColor="#fff" stopOpacity="0.95" />
					<stop offset="0.18" stopColor={STONE_COLOR[name].base} />
					<stop offset="0.7" stopColor={STONE_COLOR[name].base} />
					<stop offset="1" stopColor={STONE_COLOR[name].deep} />
				</radialGradient>
			))}
			<linearGradient id={`${prefix}-bezel`} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stopColor="#fff" stopOpacity="0.45" />
				<stop offset="0.5" stopColor="#fff" stopOpacity="0" />
				<stop offset="1" stopColor="#000" stopOpacity="0.45" />
			</linearGradient>
		</>
	);
}
