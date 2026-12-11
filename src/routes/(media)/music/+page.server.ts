import { readdirSync } from 'node:fs';

const SCAN_DIR = 'static/assets/images/music';

// Runs at build time (the page is prerendered), so new scans just need a rebuild
export const load = () => {
	const scans = readdirSync(SCAN_DIR)
		.filter((file) => /\.(webp|png|jpe?g|avif)$/i.test(file))
		.sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
		.map((file) => ({ file, title: file.replace(/\.[^.]+$/, '') }));

	return { scans };
};
