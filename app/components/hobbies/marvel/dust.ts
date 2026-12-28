// Infinity War dusting: rasterises SVG groups, then lets each one char to ash and peel away from its edges.

export type DustTiming = {
	/** Per group, ms after the dust starts before its first edge peels. */
	delays: Record<string, number>;
	/** ms from a group's outer edge peeling to its core peeling. */
	spread: number;
	/** ms one flake takes to drift away. */
	drift: number;
	/** ms everything stays gone before it reassembles. */
	hold: number;
	/** ms between the first and last flake flying back. */
	returnSpread: number;
	/** ms one flake takes to fly back. */
	returnDrift: number;
};

type Group = {
	x: number;
	y: number;
	w: number;
	h: number;
	image: HTMLCanvasElement;
	work: HTMLCanvasElement;
	mask: HTMLCanvasElement;
	maskData: ImageData;
	char: HTMLCanvasElement;
	charData: ImageData;
	cell: number;
	/** Occupied cells, sorted by flake colour. */
	cells: Int32Array;
	start: Float32Array;
	back: Float32Array;
	dx: Float32Array;
	dy: Float32Array;
	phase: Float32Array;
	size: Float32Array;
	/** Per cell char strength, so the charred surface is mottled. */
	grain: Float32Array;
	colorAt: Int32Array;
	colorOf: Uint8Array;
	gw: number;
};

export type Dust = { groups: Group[]; returnAt: number; settleAt: number };

const ASH = ['#3b322c', '#4f4339', '#665440', '#7e6549', '#977c5d', '#ae9b86', '#c4b6a5'];
const CHAR_LEAD = 380;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = (v: number) => 1 - (1 - v) ** 3;
const smooth = (x: number, y: number) => Math.sin(x * 0.083 + 1.3) * Math.sin(y * 0.071 + 0.4) + 0.5 * Math.sin(x * 0.21 - y * 0.17 + 2.1);

function isolate(svg: SVGSVGElement, name: string) {
	const target = svg.querySelector(`[data-dust="${name}"]`);
	if (!target) return false;
	let node: Element = target;
	while (node !== svg && node.parentElement) {
		const parent: Element = node.parentElement;
		for (const sibling of Array.from(parent.children)) if (sibling !== node && sibling.tagName.toLowerCase() !== 'defs') sibling.remove();
		node = parent;
	}
	target.querySelectorAll('[data-no-dust]').forEach((n) => n.remove());
	return true;
}

async function rasterize(svg: SVGSVGElement, name: string, width: number, height: number, dpr: number) {
	const clone = svg.cloneNode(true) as SVGSVGElement;
	if (!isolate(clone, name)) return null;
	clone.setAttribute('width', String(width));
	clone.setAttribute('height', String(height));
	clone.removeAttribute('style');
	clone.removeAttribute('class');
	const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
	try {
		const image = new Image();
		image.src = url;
		await image.decode();
		const canvas = document.createElement('canvas');
		canvas.width = Math.round(width * dpr);
		canvas.height = Math.round(height * dpr);
		canvas.getContext('2d', { willReadFrequently: true })!.drawImage(image, 0, 0, canvas.width, canvas.height);
		return canvas;
	} finally {
		URL.revokeObjectURL(url);
	}
}

function build(full: HTMLCanvasElement, ox: number, oy: number, dpr: number, delay: number, timing: DustTiming): Group | null {
	const fctx = full.getContext('2d', { willReadFrequently: true })!;
	const { data, width: fw, height: fh } = fctx.getImageData(0, 0, full.width, full.height);
	let minX = fw;
	let minY = fh;
	let maxX = -1;
	let maxY = -1;
	for (let y = 0; y < fh; y += 2) {
		for (let x = 0; x < fw; x += 2) {
			if (data[(y * fw + x) * 4 + 3] < 24) continue;
			if (x < minX) minX = x;
			if (x > maxX) maxX = x;
			if (y < minY) minY = y;
			if (y > maxY) maxY = y;
		}
	}
	if (maxX < 0) return null;
	minX = Math.max(0, minX - 2);
	minY = Math.max(0, minY - 2);
	maxX = Math.min(fw - 1, maxX + 2);
	maxY = Math.min(fh - 1, maxY + 2);
	const dw = maxX - minX + 1;
	const dh = maxY - minY + 1;
	const w = dw / dpr;
	const h = dh / dpr;
	const image = document.createElement('canvas');
	image.width = dw;
	image.height = dh;
	image.getContext('2d')!.drawImage(full, minX, minY, dw, dh, 0, 0, dw, dh);

	const cell = Math.max(2, Math.ceil(Math.sqrt((w * h) / 9000)));
	const gw = Math.ceil(w / cell);
	const gh = Math.ceil(h / cell);
	const occupied = new Uint8Array(gw * gh);
	const tone = new Float32Array(gw * gh);
	for (let gy = 0; gy < gh; gy++) {
		for (let gx = 0; gx < gw; gx++) {
			const px = Math.min(fw - 1, minX + Math.round((gx + 0.5) * cell * dpr));
			const py = Math.min(fh - 1, minY + Math.round((gy + 0.5) * cell * dpr));
			const i = (py * fw + px) * 4;
			if (data[i + 3] < 60) continue;
			occupied[gy * gw + gx] = 1;
			tone[gy * gw + gx] = (0.3 * data[i] + 0.55 * data[i + 1] + 0.15 * data[i + 2]) / 255;
		}
	}

	// Chamfer distance to the nearest empty cell: edges peel first, the core last.
	const dist = new Float32Array(gw * gh);
	for (let k = 0; k < dist.length; k++) dist[k] = occupied[k] ? 1e6 : 0;
	const at = (x: number, y: number) => (x < 0 || y < 0 || x >= gw || y >= gh ? 0 : dist[y * gw + x]);
	for (let y = 0; y < gh; y++)
		for (let x = 0; x < gw; x++) {
			const k = y * gw + x;
			if (!occupied[k]) continue;
			dist[k] = Math.min(dist[k], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.41, at(x + 1, y - 1) + 1.41);
		}
	let maxDist = 1;
	for (let y = gh - 1; y >= 0; y--)
		for (let x = gw - 1; x >= 0; x--) {
			const k = y * gw + x;
			if (!occupied[k]) continue;
			dist[k] = Math.min(dist[k], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.41, at(x - 1, y + 1) + 1.41);
			if (dist[k] > maxDist) maxDist = dist[k];
		}

	const list: { k: number; color: number }[] = [];
	for (let k = 0; k < occupied.length; k++) {
		if (!occupied[k]) continue;
		const shade = Math.min(ASH.length - 1, Math.max(0, Math.floor(tone[k] * ASH.length * 0.9 + (Math.random() - 0.5) * 2.2)));
		list.push({ k, color: shade });
	}
	list.sort((a, b) => a.color - b.color);
	const n = list.length;
	const cells = new Int32Array(n);
	const colorOf = new Uint8Array(n);
	const start = new Float32Array(n);
	const back = new Float32Array(n);
	const dx = new Float32Array(n);
	const dy = new Float32Array(n);
	const phase = new Float32Array(n);
	const size = new Float32Array(n);
	const grain = new Float32Array(n);
	const colorAt = new Int32Array(ASH.length + 1).fill(n);
	let firstStart = Infinity;
	let lastStart = 0;
	list.forEach(({ k, color }, i) => {
		const x = (k % gw) * cell;
		const y = Math.floor(k / gw) * cell;
		cells[i] = k;
		colorOf[i] = color;
		if (colorAt[color] === n) colorAt[color] = i;
		const depth = (dist[k] / maxDist) ** 0.75;
		start[i] = delay + (0.72 * depth + 0.28 * ((smooth(x, y) + 1.5) / 3)) * timing.spread + Math.random() * 90;
		firstStart = Math.min(firstStart, start[i]);
		lastStart = Math.max(lastStart, start[i]);
		dx[i] = 50 + Math.random() * 230;
		dy[i] = 40 - Math.random() * 190;
		phase[i] = Math.random() * Math.PI * 2;
		size[i] = cell * (0.8 + Math.random() * 1.1);
		grain[i] = 0.45 + Math.random() * 0.55;
	});
	for (let c = ASH.length - 1; c >= 0; c--) if (colorAt[c] === n) colorAt[c] = colorAt[c + 1];
	const range = Math.max(1, lastStart - firstStart);
	for (let i = 0; i < n; i++) back[i] = timing.returnSpread * ((lastStart - start[i]) / range) * (0.85 + Math.random() * 0.15);

	const grid = (fill: string) => {
		const canvas = document.createElement('canvas');
		canvas.width = gw;
		canvas.height = gh;
		const ctx = canvas.getContext('2d')!;
		ctx.fillStyle = fill;
		ctx.fillRect(0, 0, gw, gh);
		const imageData = ctx.getImageData(0, 0, gw, gh);
		for (let p = 3; p < imageData.data.length; p += 4) imageData.data[p] = 0;
		return { canvas, imageData };
	};
	const mask = grid('#000');
	const charGrid = grid('#3a302a');
	const work = document.createElement('canvas');
	work.width = dw;
	work.height = dh;
	return {
		x: ox + minX / dpr,
		y: oy + minY / dpr,
		w,
		h,
		image,
		work,
		mask: mask.canvas,
		maskData: mask.imageData,
		char: charGrid.canvas,
		charData: charGrid.imageData,
		cell,
		cells,
		start,
		back,
		dx,
		dy,
		phase,
		size,
		grain,
		colorAt,
		colorOf,
		gw,
	};
}

/**
 * Rasterises every `[data-dust="<name>"]` group of the SVG. `ox`/`oy` place the SVG inside the canvas, in CSS px.
 * Elements marked `data-no-dust` are left out of the raster.
 */
export async function prepareDust(svg: SVGSVGElement, ox: number, oy: number, timing: DustTiming): Promise<Dust> {
	const rect = svg.getBoundingClientRect();
	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	const groups: Group[] = [];
	for (const [name, delay] of Object.entries(timing.delays)) {
		const full = await rasterize(svg, name, rect.width, rect.height, dpr);
		const group = full && build(full, ox, oy, dpr, delay, timing);
		if (group) groups.push(group);
	}
	let lastStart = 0;
	for (const g of groups) for (let i = 0; i < g.start.length; i++) lastStart = Math.max(lastStart, g.start[i]);
	const returnAt = lastStart + timing.drift + timing.hold;
	return { groups, returnAt, settleAt: returnAt + timing.returnSpread + timing.returnDrift };
}

/** Draws the dust at `t` ms after the dust started. */
export function drawDust(ctx: CanvasRenderingContext2D, dust: Dust, t: number, timing: DustTiming) {
	const returning = t >= dust.returnAt;
	for (const g of dust.groups) {
		const md = g.maskData.data;
		const cd = g.charData.data;
		let whole = true;
		for (let i = 0; i < g.cells.length; i++) {
			let p: number;
			let charred: number;
			if (!returning) {
				p = clamp01((t - g.start[i]) / timing.drift);
				charred = clamp01((t - g.start[i] + CHAR_LEAD) / CHAR_LEAD);
			} else {
				const v = easeOut(clamp01((t - dust.returnAt - g.back[i]) / timing.returnDrift));
				p = 1 - v;
				charred = clamp01(1 - v * 1.25 + 0.25);
			}
			const k = g.cells[i] * 4 + 3;
			md[k] = p < 0.06 ? 255 : p < 0.14 ? Math.round(255 * (1 - (p - 0.06) / 0.08)) : 0;
			cd[k] = Math.round(235 * charred * g.grain[i]);
			if (p > 0 || charred > 0) whole = false;
		}
		if (whole) {
			ctx.drawImage(g.image, g.x, g.y, g.w, g.h);
			continue;
		}
		const mctx = g.mask.getContext('2d')!;
		mctx.putImageData(g.maskData, 0, 0);
		const cctx = g.char.getContext('2d')!;
		cctx.putImageData(g.charData, 0, 0);
		const wctx = g.work.getContext('2d')!;
		wctx.globalCompositeOperation = 'copy';
		wctx.drawImage(g.image, 0, 0);
		wctx.globalCompositeOperation = 'source-atop';
		wctx.imageSmoothingEnabled = true;
		wctx.drawImage(g.char, 0, 0, g.gw * g.cell * (g.work.width / g.w), g.char.height * g.cell * (g.work.width / g.w));
		wctx.globalCompositeOperation = 'destination-in';
		wctx.drawImage(g.mask, 0, 0, g.gw * g.cell * (g.work.width / g.w), g.mask.height * g.cell * (g.work.width / g.w));
		wctx.globalCompositeOperation = 'source-over';
		ctx.drawImage(g.work, g.x, g.y, g.w, g.h);

		for (let c = 0; c < ASH.length; c++) {
			const from = g.colorAt[c];
			const to = g.colorAt[c + 1];
			if (from === to) continue;
			ctx.fillStyle = ASH[c];
			for (let i = from; i < to; i++) {
				let u: number;
				if (!returning) u = clamp01((t - g.start[i]) / timing.drift);
				else u = 1 - easeOut(clamp01((t - dust.returnAt - g.back[i]) / timing.returnDrift));
				if (u <= 0.04 || u >= 1) continue;
				const alpha = (1 - u) ** 0.85 * Math.min(1, u * 9);
				if (alpha < 0.03) continue;
				const k = g.cells[i];
				const hx = (k % g.gw) * g.cell;
				const hy = Math.floor(k / g.gw) * g.cell;
				const e = u ** 1.5;
				const x = g.x + hx + g.dx[i] * e + Math.sin(g.phase[i] + u * 6) * 14 * u;
				const y = g.y + hy + g.dy[i] * e + Math.cos(g.phase[i] + u * 4) * 8 * u;
				const s = g.size[i];
				const tumble = Math.abs(Math.cos(g.phase[i] + u * 9)) * 0.85 + 0.15;
				ctx.globalAlpha = alpha;
				ctx.fillRect(x, y, s * tumble, s * (1.15 - tumble * 0.4));
			}
		}
		ctx.globalAlpha = 1;
	}
}
