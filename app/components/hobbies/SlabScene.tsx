'use client';

import Image from 'next/image';
import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import styles from './hobbies.module.css';
import type { SceneProps } from './types';

/** A photo of one side of a real slab, with the case's bounding box inside the photo in pixels. */
type Photo = { src: string; width: number; height: number; crop: { x: number; y: number; w: number; h: number } };

type Slab =
	| { kind: 'photo'; id: string; name: string; front: Photo; back: Photo }
	| { kind: 'coded'; id: string; name: string; card: { src: string; width: number; height: number }; label: { left: readonly string[]; right: readonly string[] } };

const slabs: readonly Slab[] = [
	{
		kind: 'photo',
		id: 'umbreon',
		name: 'PSA 10 Umbreon Gold Star, 2007 Pokemon POP Series 5 #17',
		front: { src: '/hobbies/slabs/umbreon-gold-star-psa10-front.jpg', width: 696, height: 1200, crop: { x: 5, y: 8, w: 686, h: 1187 } },
		back: { src: '/hobbies/slabs/umbreon-gold-star-psa10-back.jpg', width: 720, height: 1200, crop: { x: 5, y: 3, w: 711, h: 1195 } },
	},
	{
		kind: 'photo',
		id: 'pikachu',
		name: 'PSA 10 Poncho-wearing Pikachu, Mega Charizard Y, 2016 Pokemon Japanese XY Promo #208',
		front: { src: '/hobbies/slabs/poncho-pikachu-208-psa10-front.jpg', width: 718, height: 1200, crop: { x: 6, y: 8, w: 706, h: 1187 } },
		back: { src: '/hobbies/slabs/poncho-pikachu-208-psa10-back.jpg', width: 713, height: 1200, crop: { x: 5, y: 6, w: 704, h: 1188 } },
	},
	{
		kind: 'coded',
		id: 'ahri',
		name: 'Gem Mint 10 Ahri, Nine-Tailed Fox Signature, 2025 Riftbound Origins #303',
		card: { src: '/hobbies/cards/ahri-signature-303.jpg', width: 716, height: 1000 },
		label: { left: ['2025 RIFTBOUND ORIGINS', 'AHRI - NINE-TAILED FOX', 'SIGNATURE'], right: ['#303', 'GEM MT', '10'] },
	},
];

const SIZES = '(min-width: 768px) 300px, 230px';
const BARS = [2, 1, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 1, 3, 1, 2, 1, 1, 2, 1, 3, 1, 1, 2, 2, 1, 3, 1, 2, 1, 1, 2, 1];

function PhotoFace({ photo, alt }: { photo: Photo; alt: string }) {
	const { crop } = photo;
	const style: CSSProperties = {
		width: `${(photo.width / crop.w) * 100}%`,
		height: `${(photo.height / crop.h) * 100}%`,
		left: `${(-crop.x / crop.w) * 100}%`,
		top: `${(-crop.y / crop.h) * 100}%`,
	};
	return <Image src={photo.src} width={photo.width} height={photo.height} alt={alt} sizes={SIZES} draggable={false} className="absolute max-w-none select-none" style={style} />;
}

function Barcode() {
	return (
		<span aria-hidden className="flex h-[4.2cqw] items-stretch gap-[0.42cqw]">
			{BARS.map((w, i) => (
				<span key={i} className="bg-[#1b1b1d]" style={{ width: `${w * 0.34}cqw` }} />
			))}
		</span>
	);
}

function CodedCase({ label, children }: { label: ReactNode; children: ReactNode }) {
	return (
		<span className={styles.coded}>
			<span className={styles.labelChamber}>{label}</span>
			<span className={styles.ridge} />
			<span className={styles.innerFrame}>
				<span className={styles.well}>{children}</span>
			</span>
		</span>
	);
}

function CodedLabel({ left, right }: { left: readonly string[]; right: readonly string[] }) {
	return (
		<span className={styles.label}>
			<span className={styles.labelPaper}>
				<span className="flex justify-between">
					<span className="flex min-w-0 flex-col">
						{left.map((line) => (
							<span key={line} className="truncate">
								{line}
							</span>
						))}
					</span>
					<span className="flex shrink-0 flex-col items-end">
						{right.map((line) => (
							<span key={line}>{line}</span>
						))}
					</span>
				</span>
				<span className="mt-auto flex">
					<Barcode />
				</span>
			</span>
		</span>
	);
}

function CodedLabelBack() {
	return (
		<span className={`${styles.label} ${styles.labelPlain}`}>
			<span className={styles.labelBack}>
				<span className={styles.labelNavy}>
					<span aria-hidden className={styles.holo} />
					<span aria-hidden className={styles.qr} />
				</span>
				<span className="flex items-center bg-[#e5e6e8] px-[2.6cqw] py-[1.4cqw]">
					<Barcode />
				</span>
			</span>
		</span>
	);
}

function RiftboundBack() {
	return (
		<span className={`${styles.card} grid place-items-center bg-[radial-gradient(circle_at_50%_42%,#22325a,#0d1630_62%,#080d1e)]`}>
			<span className="grid aspect-square w-[44%] rotate-45 place-items-center border-[0.9cqw] border-[#c9a45c]">
				<span className="aspect-square w-[50%] border-[0.7cqw] border-[#c9a45c]/70" />
			</span>
		</span>
	);
}

function Faces({ slab }: { slab: Slab }) {
	if (slab.kind === 'photo') {
		return (
			<>
				<span className={styles.slabFace}>
					<PhotoFace photo={slab.front} alt={`${slab.name}, front`} />
					<span aria-hidden className={styles.glare} />
				</span>
				<span className={`${styles.slabFace} ${styles.slabBack}`}>
					<PhotoFace photo={slab.back} alt={`${slab.name}, back`} />
					<span aria-hidden className={styles.glare} />
				</span>
			</>
		);
	}
	return (
		<>
			<span className={styles.slabFace}>
				<CodedCase label={<CodedLabel {...slab.label} />}>
					<span className={styles.card}>
						<Image src={slab.card.src} width={slab.card.width} height={slab.card.height} alt={`${slab.name}, front`} sizes={SIZES} draggable={false} className="h-full w-full select-none object-cover" />
						<span aria-hidden className={styles.sheen} />
					</span>
				</CodedCase>
				<span aria-hidden className={styles.glare} />
			</span>
			<span className={`${styles.slabFace} ${styles.slabBack}`}>
				<CodedCase label={<CodedLabelBack />}>
					<RiftboundBack />
				</CodedCase>
				<span aria-hidden className={styles.glare} />
			</span>
		</>
	);
}

function setTilt(el: HTMLElement, tx: number, ty: number) {
	el.style.setProperty('--tx', tx.toFixed(3));
	el.style.setProperty('--ty', ty.toFixed(3));
}

export default function SlabScene({ hobby, still }: SceneProps) {
	const [lifted, setLifted] = useState<number | null>(null);
	const [dragged, setDragged] = useState(false);

	const tilt = (e: PointerEvent<HTMLButtonElement>) => {
		if (still) return;
		if (e.pointerType !== 'mouse' && e.buttons === 0) return;
		const el = e.currentTarget;
		const rect = el.getBoundingClientRect();
		const tx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
		const ty = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
		el.dataset.tilting = '';
		setTilt(el, tx, ty);
		if (e.pointerType !== 'mouse' && Math.abs(tx) + Math.abs(ty) > 0.35) setDragged(true);
	};

	const rest = (e: PointerEvent<HTMLButtonElement>) => {
		delete e.currentTarget.dataset.tilting;
		setTilt(e.currentTarget, 0, 0);
	};

	const toggle = (index: number) => {
		if (dragged) return setDragged(false);
		setLifted((current) => (current === index ? null : index));
	};

	const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
		if (e.key === 'Escape' && lifted !== null) {
			e.preventDefault();
			setLifted(null);
		}
	};

	return (
		<div className="absolute inset-0 bg-[linear-gradient(180deg,#09090b,#0c0d10_70%,#08080a)]">
			<div className="absolute inset-x-3 bottom-[19%] top-[38%] md:bottom-[27%] md:left-[42%] md:right-[3%] md:top-[18%]">
				<span aria-hidden className={styles.spot} />
				<span aria-hidden className={styles.shelf} />
				<ul aria-label="Graded cards" className={`${styles.slabRow} relative flex h-full items-end justify-center`}>
					{slabs.map((slab, index) => {
						const state = lifted === null ? 'idle' : lifted === index ? 'lifted' : 'dimmed';
						return (
							<li key={slab.id} className={styles.slabSlot} data-state={state} style={{ '--i': index } as CSSProperties}>
								<button
									type="button"
									className={styles.slab}
									data-state={state}
									data-cursor={hobby.cursor}
									aria-pressed={lifted === index}
									aria-label={`${slab.name}. ${lifted === index ? 'Press to put it back.' : 'Press to pick it up and see the back.'}`}
									onPointerMove={tilt}
									onPointerLeave={rest}
									onPointerUp={rest}
									onClick={() => toggle(index)}
									onKeyDown={onKeyDown}
								>
									<Faces slab={slab} />
								</button>
							</li>
						);
					})}
				</ul>
			</div>
		</div>
	);
}
