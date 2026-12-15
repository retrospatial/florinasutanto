import { json, error } from '@sveltejs/kit';

const USER = 'subtextual';
const LISTENS_URL = `https://api.listenbrainz.org/1/user/${USER}/listens`;
const WINDOW_DAYS = 90;
const PAGE_SIZE = 1000; // ListenBrainz max per request
const MAX_PAGES = 15;
const LIMIT = 50;

interface Listen {
	listened_at: number;
	track_metadata: {
		track_name: string;
		artist_name: string;
		release_name?: string;
		mbid_mapping?: { caa_id?: number; caa_release_mbid?: string };
	};
}

const coverUrl = ({ mbid_mapping: m }: Listen['track_metadata']) =>
	m?.caa_release_mbid && m.caa_id
		? `https://coverartarchive.org/release/${m.caa_release_mbid}/${m.caa_id}-250.jpg`
		: null;

// The stats API only offers calendar ranges and is often not computed yet,
// so tally raw listens over a rolling window instead. Pages walk backwards
// from now until they pass the window's start.
async function fetchListens(fetch: typeof globalThis.fetch) {
	const minTs = Math.floor(Date.now() / 1000) - WINDOW_DAYS * 86400;
	const listens: Listen[] = [];
	let maxTs: number | undefined;

	for (let page = 0; page < MAX_PAGES; page++) {
		const params = new URLSearchParams({ count: String(PAGE_SIZE) });
		params.set(maxTs ? 'max_ts' : 'min_ts', String(maxTs ?? minTs));
		const res = await fetch(`${LISTENS_URL}?${params}`);
		if (!res.ok) throw error(res.status, 'ListenBrainz request failed');

		const batch: Listen[] = (await res.json())?.payload?.listens ?? [];
		const inWindow = batch.filter((l) => l.listened_at >= minTs);
		listens.push(...inWindow);
		if (batch.length < PAGE_SIZE || inWindow.length < batch.length) break;
		maxTs = batch[batch.length - 1].listened_at;
	}
	return listens;
}

export async function GET({ fetch }) {
	const listens = await fetchListens(fetch);

	const tally = new Map<
		string,
		{ name: string; artist: string; release: string | null; image: string | null; plays: number }
	>();
	for (const { track_metadata: t } of listens) {
		if (!t?.track_name || !t?.artist_name) continue;
		const key = `${t.artist_name}::${t.track_name}`.toLowerCase();
		const entry = tally.get(key) ?? {
			name: t.track_name,
			artist: t.artist_name,
			release: null,
			image: null,
			plays: 0
		};
		entry.plays++;
		entry.release ??= t.release_name || null;
		entry.image ??= coverUrl(t);
		tally.set(key, entry);
	}

	const tracks = [...tally.values()].sort((a, b) => b.plays - a.plays).slice(0, LIMIT);

	return json({ tracks }, { headers: { 'cache-control': 'public, max-age=3600' } });
}
