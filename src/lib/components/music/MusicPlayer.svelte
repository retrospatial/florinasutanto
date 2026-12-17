<script lang="ts">
	import { onMount, tick } from 'svelte';
	import type { ClassValue } from 'svelte/elements';

	interface Entry {
		name: string;
		artist: string;
		release: string | null;
		image: string | null;
	}

	interface Preview {
		previewUrl: string | null;
		image: string | null;
	}

	let { class: className = 'w-full' }: { class?: ClassValue } = $props();

	let tracks = $state<Entry[]>([]);
	let current = $state(-1);
	let preview = $state<Preview | null>(null);
	let failed = $state(false);

	let audioEl = $state<HTMLAudioElement | null>(null);
	let playing = $state(false);
	let currentTime = $state(0);
	let duration = $state(0);

	// shuffled once per visit so "next" walks every track before repeating
	let order: number[] = [];

	let pct = $derived(duration > 0 ? currentTime / duration : 0);
	let image = $derived(preview?.image ?? tracks[current]?.image ?? null);

	function shuffle<T>(arr: T[]): T[] {
		const a = [...arr];
		for (let i = a.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[a[i], a[j]] = [a[j], a[i]];
		}
		return a;
	}

	async function fetchPreview(entry: Entry): Promise<Preview | null> {
		try {
			const params = new URLSearchParams({ track: entry.name, artist: entry.artist });
			if (entry.release) params.set('release', entry.release);
			const res = await fetch(`/api/music/preview?${params}`);
			return await res.json();
		} catch {
			return null;
		}
	}

	async function select(i: number, autoplay: boolean) {
		audioEl?.pause();
		playing = false;
		currentTime = 0;
		duration = 0;
		current = i;
		preview = null;

		const result = await fetchPreview(tracks[i]);
		// a newer selection won the race
		if (current !== i) return;
		preview = result;

		if (autoplay && result?.previewUrl) {
			await tick();
			audioEl?.play().catch(() => {});
		}
	}

	function next(autoplay = playing) {
		const pos = order.indexOf(current);
		select(order[(pos + 1) % order.length], autoplay);
	}

	onMount(async () => {
		try {
			const res = await fetch('/api/music');
			if (res.ok) tracks = (await res.json()).tracks ?? [];
			if (!tracks.length) {
				failed = true;
				return;
			}

			order = shuffle(tracks.map((_, i) => i));
			select(order[0], false);
		} catch (err) {
			console.error('Failed to load tracks:', err);
			failed = true;
		}
	});

	function toggle() {
		if (!audioEl) return;
		if (playing) audioEl.pause();
		else audioEl.play();
	}

	function seek(e: MouseEvent) {
		if (!audioEl || !duration) return;
		const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
		audioEl.currentTime = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * duration;
	}

	function fmt(s: number) {
		if (!isFinite(s) || s < 0) return '0:00';
		return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
	}
</script>

{#if tracks[current]}
	{@const track = tracks[current]}
	<div
		class={[
			'grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-4 md:flex md:gap-8',
			className
		]}
	>
		{#if preview?.previewUrl}
			<audio
				bind:this={audioEl}
				src={preview.previewUrl}
				onplay={() => (playing = true)}
				onpause={() => (playing = false)}
				onended={() => next(true)}
				ontimeupdate={() => audioEl && (currentTime = audioEl.currentTime)}
				onloadedmetadata={() => audioEl && (duration = audioEl.duration)}
			></audio>
		{/if}

		<div class="cover">
			{#if image}
				<img src={image} alt="" class="size-full object-cover" />
			{/if}
		</div>

		<div class="contents md:flex md:min-w-0 md:flex-1 md:flex-col md:gap-4">
			<div class="flex min-w-0 flex-col gap-1">
				<span class="text-night font-handwriting text-base leading-normal md:text-xl">
					{track.name}
				</span>
				<span class="text-night/70 truncate font-body text-xs uppercase md:text-sm">
					{track.artist}
				</span>
			</div>

			<div class="col-span-2 flex min-w-0 items-center gap-2">
				<span class="text-night shrink-0 pr-1 font-mono text-xs">{fmt(currentTime)}</span>

				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<div
					class="progress"
					role="slider"
					aria-label="Seek"
					aria-valuemin={0}
					aria-valuemax={duration || 1}
					aria-valuenow={currentTime}
					tabindex="0"
					onclick={seek}
				>
					<div class="h-full bg-black" style="width:{pct * 100}%"></div>
					<div class="thumb" style="left:{pct * 100}%" aria-hidden="true"></div>
				</div>

				{@render btn(playing ? 'Pause' : 'Play', playing ? 'mdi:pause' : 'mdi:play', toggle)}
				{@render btn('Play another song', 'mdi:shuffle', () => next())}
				{@render btn('Open last.fm', 'fa7-brands:lastfm', 'https://www.last.fm/user/sunmetric/')}
			</div>
		</div>

		{#snippet btn(label: string, icon: string, action: (() => void) | string)}
			{#if typeof action === 'string'}
				<a
					href={action}
					target="_blank"
					rel="noreferrer"
					aria-label={label}
					class="btn no-link-decor"
				>
					<iconify-icon {icon} width="16" height="16"></iconify-icon>
				</a>
			{:else}
				<button onclick={action} aria-label={label} class="btn">
					<iconify-icon {icon} width="16" height="16"></iconify-icon>
				</button>
			{/if}
		{/snippet}
	</div>
{:else if failed}
	<p class="text-night body-sm m-0 text-center uppercase">
		sorry there's probably an error with this thing rn
	</p>
{/if}

<style>
	.cover {
		flex-shrink: 0;
		width: clamp(calc(var(--cell) * 3), 22vw, calc(var(--cell) * 5));
		aspect-ratio: 1;
		overflow: hidden;
		border: 2px solid black;
		background: #ececec;
		box-shadow: 2px 2px 0 black;
	}

	.progress {
		position: relative;
		flex: 1;
		height: 0.5rem;
		cursor: pointer;
		border: 1px solid black;
		background: white;
	}
	.thumb {
		position: absolute;
		top: 50%;
		width: 14px;
		height: 14px;
		border: 2px solid black;
		background: white;
		transform: translate(-50%, -50%);
	}

	.btn {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: var(--cell);
		height: var(--cell);
		cursor: pointer;
		border: 2px solid black;
		background: white;
		color: black;
		box-shadow: 2px 2px 0 black;
		transition:
			transform 300ms,
			box-shadow 300ms;
	}
	.btn:hover {
		transform: translate(-1px, -1px);
		box-shadow: 3px 3px 0 black;
	}
	.btn:active {
		transform: translate(2px, 2px);
		box-shadow: none;
	}

	.btn:focus-visible,
	.progress:focus-visible {
		outline: 2px dashed black;
		outline-offset: 3px;
	}
</style>
