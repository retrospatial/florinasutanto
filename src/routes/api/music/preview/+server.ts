import { json } from '@sveltejs/kit';

interface ItunesTrack {
	wrapperType?: string;
	artistId?: number;
	artistName?: string;
	trackName?: string;
	collectionName?: string;
	previewUrl?: string;
	artworkUrl100?: string;
}

const clean = (s = '') =>
	s
		.replace(/[^\w\s]/g, ' ')
		.replace(/\s+/g, ' ')
		.trim()
		.toLowerCase();

// loose match: either name contains the other
const similar = (a: string, b: string) => !!a && !!b && (a.includes(b) || b.includes(a));

// album names without edition suffixes like "(Deluxe)" or " - Single"
const albumKey = (s = '') =>
	clean(s.replace(/\s*[([].*?[)\]]/g, '').replace(/\s+-\s+(single|ep)$/i, ''));

async function itunes(path: string, params: Record<string, string>): Promise<ItunesTrack[]> {
	const res = await fetch(`https://itunes.apple.com/${path}?${new URLSearchParams(params)}`);
	if (!res.ok) throw new Error(`iTunes ${res.status}`);
	return (await res.json())?.results ?? [];
}

function nameMatches(itunesName = '', track: string) {
	if (similar(clean(itunesName), clean(track))) return true;
	// censored names like "F**k" should match "Fuck"
	if (!itunesName.includes('*')) return false;
	const pattern = itunesName
		.split(/\*+/)
		.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
		.join('\\w*');
	return new RegExp(`^${pattern}$`, 'i').test(track);
}

// exact name first, then the shortest (skips "(iTunes Originals Version)" and the like)
function bestMatch(results: ItunesTrack[], track: string) {
	const name = clean(track);
	const score = (r: ItunesTrack) =>
		(clean(r.trackName) === name ? -1e6 : 0) + clean(r.trackName).length;
	const matches = results.filter((r) => nameMatches(r.trackName, track));
	return matches.sort((a, b) => score(a) - score(b))[0] ?? null;
}

async function findTrack(track: string, artist: string) {
	// fast path: one song search usually finds it
	const songs = await itunes('search', { term: `${artist} ${track}`, entity: 'song', limit: '10' });
	const byArtist = songs.filter((r) => similar(clean(r.artistName), clean(artist)));
	const quick = bestMatch(byArtist, track);
	if (quick) return quick;

	// slow path: the artist's full catalog
	const [found] = await itunes('search', { term: artist, entity: 'musicArtist', limit: '1' });
	if (!found?.artistId) return null;
	const catalog = await itunes('lookup', {
		id: String(found.artistId),
		entity: 'song',
		limit: '200'
	});
	return bestMatch(
		catalog.filter((r) => r.wrapperType === 'track'),
		track
	);
}

export async function GET({ url }) {
	const track = url.searchParams.get('track') ?? '';
	const artist = url.searchParams.get('artist') ?? '';
	// the album the listen was scrobbled from
	const release = url.searchParams.get('release') ?? '';
	if (!track || !artist) return json({ previewUrl: null, image: null });

	let match: ItunesTrack | null;
	try {
		match = await findTrack(track, artist);
	} catch {
		// not cached, so a hiccup at iTunes doesn't stick for a day
		return json({ previewUrl: null, image: null });
	}

	// iTunes art is only trusted when its album agrees with the scrobbled one
	// (its catalog can hold mislabelled uploads); otherwise the player falls
	// back to the Cover Art Archive art for that release
	const artMatches = !release || similar(albumKey(match?.collectionName), albumKey(release));
	// iTunes serves any size by rewriting the dimensions in the URL
	const image = artMatches
		? (match?.artworkUrl100?.replace(/\/\d+x\d+bb\./, '/300x300bb.') ?? null)
		: null;

	return json(
		{ previewUrl: match?.previewUrl ?? null, image },
		{ headers: { 'cache-control': 'public, max-age=86400' } }
	);
}
