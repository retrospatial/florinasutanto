// Sizes and positions a box so its borders land on a page-wide graph-paper
// background: lines every --cell (set in the music page's styles), starting from the top of the document and
// centred horizontally so lines sit half a square either side of the middle
// (background-position: center 0). Boxes are an odd number of squares wide,
// which lets a centred box land exactly on lines.

// --cell is a registered <length>, so its computed value is already in px
const cellSize = () => parseFloat(getComputedStyle(document.body).getPropertyValue('--cell')) || 28;

// subpixel-exact document position; offsetLeft/Top round to whole pixels,
// which leaves boxes a pixel off the lines (pages using this skip the fly-in)
function pageOffset(el: HTMLElement) {
	const rect = el.getBoundingClientRect();
	return { x: rect.left + window.scrollX, y: rect.top + window.scrollY };
}

const px = (value: string) => parseFloat(value) || 0;

/**
 * Snaps `el` to the grid: width rounds down to an odd number of squares and
 * height rounds up to whole squares (+1px so the far border sits on a line).
 * It is centred within its parent, no wider than its CSS max-width.
 * Returns a cleanup that restores the element's original inline styles.
 */
export function snapBox(el: HTMLElement) {
	const original = el.getAttribute('style');

	const update = () => {
		const parent = el.parentElement;
		if (!parent) return;
		const cell = cellSize();
		const ps = getComputedStyle(parent);

		const parentLeft = pageOffset(parent).x + parent.clientLeft + px(ps.paddingLeft);
		const avail = parent.clientWidth - px(ps.paddingLeft) - px(ps.paddingRight);
		// read live so stylesheet changes (and hot reloads) are picked up
		const maxWidth = px(getComputedStyle(el).maxWidth) || avail;
		let cols = Math.floor((Math.min(avail, maxWidth) - 1) / cell);
		if (cols % 2 === 0) cols -= 1;
		cols = Math.max(1, cols);
		const width = cols * cell + 1;

		// a vertical line sits half a square left of the page's centre
		const originX = document.documentElement.clientWidth / 2 - cell / 2;
		const centred = parentLeft + avail / 2 - (cols * cell) / 2;
		let left = originX + Math.round((centred - originX) / cell) * cell;
		if (left + width > parentLeft + avail + 0.5) left -= cell;
		if (left < parentLeft - 0.5) left += cell;

		// width never exceeds max-width, so the stylesheet's max-width can stay in place
		el.style.width = `${width}px`;
		el.style.marginLeft = `${left - parentLeft}px`;
		el.style.marginRight = '0';

		// natural height at this width, then round up to whole squares; done
		// before positioning because a bottom-pinned box's top moves with its height
		el.style.height = '';
		const height = el.offsetHeight;
		el.style.height = `${Math.max(1, Math.ceil((height - 1) / cell)) * cell + 1}px`;

		// where the box sits without any nudge
		el.style.marginTop = '0px';
		el.style.marginBottom = '0px';
		const top = pageOffset(el).y;
		const down = Math.ceil(top / cell) * cell - top;
		if (down < 0.01) return;

		el.style.marginTop = `${down}px`;
		// a box pinned to the bottom of the viewport (like a footer under a
		// growing main) doesn't move with a top margin; lift it onto the line above
		if (Math.abs(pageOffset(el).y - (top + down)) > 0.5) {
			el.style.marginTop = '0px';
			el.style.marginBottom = `${cell - down}px`;
		}
	};

	update();
	// anything above (like content loading in) can move the box off the lines
	const observer = new ResizeObserver(update);
	observer.observe(document.body);
	for (const child of el.children) observer.observe(child);

	// the box's height is fixed, so content that renders later (like data that
	// loads after mount) wouldn't resize anything; watch for it directly
	const mutations = new MutationObserver((records) => {
		for (const record of records) {
			for (const node of record.addedNodes) {
				if (node instanceof Element) observer.observe(node);
			}
		}
		update();
	});
	mutations.observe(el, { childList: true });

	return () => {
		mutations.disconnect();
		observer.disconnect();
		if (original === null) el.removeAttribute('style');
		else el.setAttribute('style', original);
	};
}
