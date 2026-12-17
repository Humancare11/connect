//#region src/utils/slipPdf.js
var SCALE = 2;
var PAGE_MARGIN_PX = 24;
var A4_RATIO = 297 / 210;
function collectUnbreakable(clonedEl) {
	const top = clonedEl.getBoundingClientRect().top;
	const blocks = [];
	clonedEl.querySelectorAll("*").forEach((node) => {
		const tag = node.tagName;
		const isLeafText = node.children.length === 0 && node.textContent.trim().length > 0;
		if (tag !== "TR" && tag !== "IMG" && tag !== "svg" && !isLeafText) return;
		const r = node.getBoundingClientRect();
		if (r.height < 1) return;
		blocks.push([r.top - top, r.bottom - top]);
	});
	return blocks;
}
function pickBreak(blocks, from, target) {
	const floor = from + (target - from) * .55;
	const candidates = [target];
	blocks.forEach(([, bottom]) => {
		if (bottom > floor && bottom <= target) candidates.push(bottom);
	});
	candidates.sort((a, b) => b - a);
	for (const y of candidates) if (!blocks.some(([t, b]) => t < y - .5 && b > y + .5)) return y;
	return target;
}
/**
* @param {HTMLElement} element  slip root (kept at its natural layout width)
* @param {string} filename
* @param {number} slipWidth    the slip's design width in CSS px
*/
async function renderSlipToPdf(element, filename, slipWidth) {
	const [{ toCanvas }, { default: jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
	await document.fonts.ready;
	await Promise.all([...element.querySelectorAll("img")].map((img) => img.complete ? null : img.decode().catch(() => {})));
	const liveScale = element.getBoundingClientRect().width / slipWidth || 1;
	const blocks = collectUnbreakable(element).map(([t, b]) => [t / liveScale, b / liveScale]);
	const canvas = await toCanvas(element, {
		pixelRatio: SCALE,
		backgroundColor: "#ffffff",
		cacheBust: false,
		width: slipWidth,
		style: {
			width: `${slipWidth}px`,
			maxWidth: "none",
			transform: "none",
			animation: "none",
			margin: "0"
		}
	});
	const pdf = new jsPDF({
		orientation: "portrait",
		unit: "mm",
		format: "a4"
	});
	const pdfW = pdf.internal.pageSize.getWidth();
	const pdfPageH = pdf.internal.pageSize.getHeight();
	const pxPerCanvasPx = slipWidth / canvas.width;
	const totalH = canvas.height * pxPerCanvasPx;
	const pageH = slipWidth * A4_RATIO;
	const mmPerPx = pdfW / slipWidth;
	const addSlice = (fromPx, toPx, topPx) => {
		const sy = Math.round(fromPx / pxPerCanvasPx);
		const sh = Math.max(1, Math.round((toPx - fromPx) / pxPerCanvasPx));
		const slice = document.createElement("canvas");
		slice.width = canvas.width;
		slice.height = sh;
		const ctx = slice.getContext("2d");
		ctx.fillStyle = "#ffffff";
		ctx.fillRect(0, 0, slice.width, slice.height);
		ctx.drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, canvas.width, sh);
		pdf.addImage(slice.toDataURL("image/jpeg", .97), "JPEG", 0, topPx * mmPerPx, pdfW, sh * pxPerCanvasPx * mmPerPx);
	};
	if (totalH * mmPerPx <= pdfPageH + .5) {
		addSlice(0, totalH, 0);
		pdf.save(filename);
		return;
	}
	let y = 0;
	let first = true;
	while (y < totalH - .5) {
		const topOffset = first ? 0 : PAGE_MARGIN_PX;
		const usable = pageH - topOffset - PAGE_MARGIN_PX;
		const end = totalH - y <= usable ? totalH : pickBreak(blocks, y, y + usable);
		if (!first) pdf.addPage();
		addSlice(y, end, topOffset);
		y = end;
		first = false;
	}
	pdf.save(filename);
}
//#endregion
export { renderSlipToPdf };
