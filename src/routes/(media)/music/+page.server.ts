import { readdirSync } from 'node:fs';
import mixes from '/content/music/mixes.yaml';

const SCAN_DIR = 'static/assets/images/music';

export interface Mix {
	title: string;
	tracks: { title: string; artist: string }[];
}

// "Artist — Title"; split at the first em dash, since titles are likelier to contain one
function parseTrack(line: string) {
	const at = line.indexOf(' — ');
	return at === -1
		? { title: line.trim(), artist: '' }
		: { artist: line.slice(0, at).trim(), title: line.slice(at + 3).trim() };
}

const stem = (file: string) => String(file).replace(/\.[^.]+$/, '');

// scan filename (without extension) → its mix
const mixesByImage = new Map<string, Mix>(
	(Array.isArray(mixes) ? mixes : [])
		.filter((m) => m?.image && m.tracks?.length)
		.map((m) => [
			stem(m.image),
			{
				title: m.title ?? stem(m.image),
				tracks: m.tracks.map(String).map(parseTrack)
			}
		])
);

// Runs at build time (the page is prerendered), so new scans just need a rebuild
export const load = () => {
	const scans = readdirSync(SCAN_DIR)
		.filter((file) => /\.(webp|png|jpe?g|avif)$/i.test(file))
		.sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
		.map((file) => {
			const title = stem(file);
			return { file, title, mix: mixesByImage.get(title) ?? null };
		});

	return { scans };
};
