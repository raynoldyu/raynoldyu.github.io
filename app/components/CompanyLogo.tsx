import Image from 'next/image';
import type { Experience } from '../content';

export default function CompanyLogo({ experience, size, className }: { experience: Experience; size: number; className?: string }) {
	const { logo, company } = experience;
	return (
		<span
			className={`grid shrink-0 place-items-center overflow-hidden rounded-[28%] ${logo ? 'bg-zinc-50' : 'bg-accent/[0.12] ring-1 ring-inset ring-accent/40'} ${className ?? ''}`}
			style={{ width: size, height: size, padding: logo ? Math.round(size * 0.12) : 0 }}
		>
			{logo ? (
				<Image
					src={logo}
					alt=""
					width={size}
					height={size}
					unoptimized={logo.endsWith('.svg')}
					draggable={false}
					className="h-full w-full rounded-[18%] object-contain"
				/>
			) : (
				<span className="font-serif italic leading-none text-accent" style={{ fontSize: size * 0.55 }}>
					{company.charAt(0)}
				</span>
			)}
		</span>
	);
}
