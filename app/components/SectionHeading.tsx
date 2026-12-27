export function Eyebrow({ index, label }: { index: string; label: string }) {
	return (
		<p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-400">
			<span className="text-accent">{index}</span>
			<span aria-hidden className="h-px w-8 bg-white/15" />
			{label}
		</p>
	);
}

export default function SectionHeading({ id, index, label, children }: { id: string; index: string; label: string; children: React.ReactNode }) {
	return (
		<div className="flex flex-col gap-5">
			<Eyebrow index={index} label={label} />
			<h2 id={id} className="font-serif text-[clamp(2.75rem,7vw,5.5rem)] font-normal leading-[0.95] tracking-[-0.025em] text-zinc-50">
				{children}
			</h2>
		</div>
	);
}
