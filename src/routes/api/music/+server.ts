import { json, error } from '@sveltejs/kit';

const LISTENBRAINZ_USER = 'subtextual';
const LB_BASE = 'https://api.listenbrainz.org/1';
const WINDOW_DAYS = 90;
const PAGE_SIZE = 1000; // ListenBrainz max per request
const MAX_PAGES = 15;
const LIMIT = 50;

interface Listen {
	listened_at: number;
	track_metadata: {
		track_name: string;
		artist_name: string;
		mbid_mapping?: {
			recording_mbid?: string;
			caa_id?: number;
			caa_release_mbid?: string;
		};
	};
}

const coverUrl = (m?: Listen['track_metadata']['mbid_mapping']) =>
	m?.caa_release_mbid && m?.caa_id
		? `https://coverartarchive.org/release/${m.caa_release_mbid}/${m.caa_id}-250.jpg`
		: null;

// The stats API only offers calendar ranges and is often not computed yet,
// so tally raw listens over a rolling window instead.
async function fetchListens(user: string, fetch: typeof globalThis.fetch) {
	const minTs = Math.floor(Date.now() / 1000) - WINDOW_DAYS * 86400;
	const listens: Listen[] = [];
	let maxTs: number | undefined;

	for (let page = 0; page < MAX_PAGES; page++) {
		const params = new URLSearchParams({ count: String(PAGE_SIZE), min_ts: String(minTs) });
		if (maxTs) {
			params.delete('min_ts');
			params.set('max_ts', String(maxTs));
		}
		const res = await fetch(`${LB_BASE}/user/${encodeURIComponent(user)}/listens?${params}`);
		if (!res.ok) throw error(res.status, 'ListenBrainz request failed');

		const batch: Listen[] = (await res.json())?.payload?.listens ?? [];
		const inWindow = batch.filter((l) => l.listened_at >= minTs);
		listens.push(...inWindow);
		if (batch.length < PAGE_SIZE || inWindow.length < batch.length) break;
		maxTs = batch[batch.length - 1].listened_at;
	}
	return listens;
}

export async function GET({ url, fetch }) {
	const user = url.searchParams.get('user') ?? LISTENBRAINZ_USER;
	if (!user) throw error(400, 'Missing user');

	const listens = await fetchListens(user, fetch);

	const tally = new Map<
		string,
		{ name: string; artist: string; playcount: number; url: string; image: string | null }
	>();
	for (const { track_metadata: t } of listens) {
		if (!t?.track_name || !t?.artist_name) continue;
		const key = `${t.artist_name.toLowerCase()}::${t.track_name.toLowerCase()}`;
		const entry = tally.get(key);
		if (entry) {
			entry.playcount++;
			entry.image ??= coverUrl(t.mbid_mapping);
			continue;
		}
		const mbid = t.mbid_mapping?.recording_mbid;
		tally.set(key, {
			name: t.track_name,
			artist: t.artist_name,
			playcount: 1,
			url: mbid
				? `https://musicbrainz.org/recording/${mbid}`
				: `https://listenbrainz.org/user/${encodeURIComponent(user)}/`,
			image: coverUrl(t.mbid_mapping)
		});
	}

	const tracks = [...tally.values()].sort((a, b) => b.playcount - a.playcount).slice(0, LIMIT);

	return json({ user, tracks }, { headers: { 'cache-control': 'public, max-age=3600' } });
}
