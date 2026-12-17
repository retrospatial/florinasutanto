import { json, error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { dev } from '$app/environment';
import { get, put } from '@vercel/blob';

const USER = 'subtextual';
const LISTENS_URL = `https://api.listenbrainz.org/1/user/${USER}/listens`;
const WINDOW_DAYS = 90;
const PAGE_SIZE = 1000; // ListenBrainz max per request
const MAX_PAGES = 15;
const LIMIT = 50;
// the last good list, kept in Vercel Blob and served while ListenBrainz is unreachable
const SAVED_PATH = 'music/top-tracks.json';
// refetch once a day; the CDN keeps serving the old list while it does,
// so visitors never wait on ListenBrainz
const CACHE = { 'cache-control': 'public, max-age=86400, stale-while-revalidate=86400' };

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

async function fetchListens(fetch: typeof globalThis.fetch) {
	const token = env.LISTENBRAINZ_USER_TOKEN;
	const headers: HeadersInit = token ? { authorization: `Token ${token}` } : {};
	const minTs = Math.floor(Date.now() / 1000) - WINDOW_DAYS * 86400;
	const listens: Listen[] = [];
	let maxTs: number | undefined;

	for (let page = 0; page < MAX_PAGES; page++) {
		const params = new URLSearchParams({ count: String(PAGE_SIZE) });
		params.set(maxTs ? 'max_ts' : 'min_ts', String(maxTs ?? minTs));
		const res = await fetch(`${LISTENS_URL}?${params}`, { headers });
		// the bot check is an HTML page sent with a 200
		if (!res.ok || !res.headers.get('content-type')?.includes('json'))
			throw error(502, 'ListenBrainz request failed');

		const batch: Listen[] = (await res.json())?.payload?.listens ?? [];
		const inWindow = batch.filter((l) => l.listened_at >= minTs);
		listens.push(...inWindow);
		if (batch.length < PAGE_SIZE || inWindow.length < batch.length) break;
		maxTs = batch[batch.length - 1].listened_at;
	}
	return listens;
}

type Track = {
	name: string;
	artist: string;
	release: string | null;
	image: string | null;
	plays: number;
};

function topTracks(listens: Listen[]): Track[] {
	const tally = new Map<string, Track>();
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
	return [...tally.values()].sort((a, b) => b.plays - a.plays).slice(0, LIMIT);
}

// Vercel supplies Blob credentials to deployed functions; in dev they come from .env.local
const blobAuth = () =>
	dev ? { storeId: env.BLOB_STORE_ID, oidcToken: env.VERCEL_OIDC_TOKEN } : {};

async function save(tracks: Track[]) {
	try {
		await put(SAVED_PATH, JSON.stringify(tracks), {
			access: 'private',
			contentType: 'application/json',
			addRandomSuffix: false,
			allowOverwrite: true,
			...blobAuth()
		});
	} catch (err) {
		console.error('Could not save top tracks:', err);
	}
}

async function load(): Promise<Track[]> {
	try {
		const res = await get(SAVED_PATH, { access: 'private', ...blobAuth() });
		if (res?.statusCode !== 200) return [];
		return JSON.parse(await new Response(res.stream).text());
	} catch (err) {
		console.error('Could not load saved top tracks:', err);
		return [];
	}
}

export async function GET({ fetch }) {
	try {
		const tracks = topTracks(await fetchListens(fetch));
		await save(tracks);
		return json({ tracks }, { headers: CACHE });
	} catch (err) {
		const saved = await load();
		if (!saved.length) throw err;
		return json({ tracks: saved }, { headers: CACHE });
	}
}
