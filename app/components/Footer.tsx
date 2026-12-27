import { profile } from '../content';

export default function Footer() {
	return (
		<footer className="border-t border-white/[0.06]">
			<div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400 sm:flex-row sm:items-center sm:justify-between sm:px-8">
				<p>
					&copy; {new Date().getFullYear()} {profile.name}
				</p>
				<p>{profile.location}</p>
			</div>
		</footer>
	);
}
