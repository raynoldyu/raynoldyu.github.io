import { experienceId, experiences, formatRange, profile, projects, sections } from '../../content';

export type Action =
	| { kind: 'scroll'; target: string }
	| { kind: 'open'; href: string }
	| { kind: 'copy'; text: string; toast: string }
	| { kind: 'focus'; target: string; within: string }
	| { kind: 'terminal' };

export const groups = ['Sections', 'Experience', 'Projects', 'Actions'] as const;

export type Command = {
	id: string;
	group: (typeof groups)[number];
	label: string;
	detail: string;
	keywords: string;
	action: Action;
};

export const copyEmail: Extract<Action, { kind: 'copy' }> = { kind: 'copy', text: profile.email, toast: `Copied ${profile.email}` };

export const commands: readonly Command[] = [
	{ id: 'top', group: 'Sections', label: 'Home', detail: 'Top of page', keywords: 'hero start', action: { kind: 'scroll', target: 'top' } },
	...sections.map(
		(s): Command => ({ id: s.id, group: 'Sections', label: s.label, detail: 'Jump to section', keywords: s.id, action: { kind: 'scroll', target: s.id } }),
	),
	...experiences.map(
		(e): Command => ({
			id: experienceId(e),
			group: 'Experience',
			label: e.company,
			detail: `${e.role} · ${formatRange(e.start, e.end)}`,
			keywords: `${e.role} ${e.location} ${e.start.year}`,
			action: { kind: 'scroll', target: experienceId(e) },
		}),
	),
	...projects.map(
		(p): Command => ({
			id: p.url,
			group: 'Projects',
			label: p.title,
			detail: p.tech.join(' · '),
			keywords: `${p.description} ${p.tech.join(' ')}`,
			action: { kind: 'open', href: p.url },
		}),
	),
	{
		id: 'compose',
		group: 'Actions',
		label: 'Compose a message',
		detail: 'Build a note in Contact',
		keywords: 'write mail send hello message contact',
		action: { kind: 'focus', target: 'composer', within: '[role="radio"][tabindex="0"]' },
	},
	{ id: 'copy-email', group: 'Actions', label: 'Copy email', detail: profile.email, keywords: 'contact mail reach hire', action: copyEmail },
	{ id: 'github', group: 'Actions', label: 'Open GitHub', detail: profile.links.github.replace('https://', ''), keywords: 'code repos', action: { kind: 'open', href: profile.links.github } },
	{ id: 'linkedin', group: 'Actions', label: 'Open LinkedIn', detail: profile.links.linkedin.replace('https://', ''), keywords: 'resume cv network', action: { kind: 'open', href: profile.links.linkedin } },
	{ id: 'terminal', group: 'Actions', label: 'Open terminal', detail: 'Press ` anytime', keywords: 'shell console cli /', action: { kind: 'terminal' } },
];

function score(query: string, text: string): number | null {
	let from = 0;
	let total = 0;
	let previous = -2;
	for (const char of query) {
		const at = text.indexOf(char, from);
		if (at === -1) return null;
		const boundary = at === 0 || ' -./@·'.includes(text[at - 1]);
		total += 1 + (boundary ? 6 : 0) + (at === previous + 1 ? 4 : 0) - Math.min(at - from, 6) * 0.15;
		previous = at;
		from = at + 1;
	}
	return total;
}

export function search(query: string): readonly Command[] {
	const q = query.trim().toLowerCase();
	if (!q) return commands;
	return commands
		.map((command) => {
			const label = score(q, command.label.toLowerCase());
			const rest = score(q, `${command.detail} ${command.keywords} ${command.group}`.toLowerCase());
			const best = Math.max(label === null ? -Infinity : label * 2, rest ?? -Infinity);
			return { command, best };
		})
		.filter(({ best }) => best >= q.length * 3)
		.sort((a, b) => b.best - a.best)
		.map(({ command }) => command);
}
