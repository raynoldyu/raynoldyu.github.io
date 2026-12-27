import type { Config } from 'tailwindcss';

export default {
	content: ['./app/**/*.{js,ts,jsx,tsx,mdx}'],
	theme: {
		extend: {
			colors: {
				ink: '#09090b',
				accent: 'rgb(var(--accent) / <alpha-value>)',
			},
			fontFamily: {
				sans: ['var(--font-geist-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
				mono: ['var(--font-geist-mono)', 'ui-monospace', 'monospace'],
				serif: ['var(--font-serif)', 'ui-serif', 'Georgia', 'serif'],
			},
			transitionTimingFunction: {
				out: 'cubic-bezier(0.22, 1, 0.36, 1)',
			},
		},
	},
	plugins: [],
} satisfies Config;
