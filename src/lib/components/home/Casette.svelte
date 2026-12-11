<script lang="ts">
	import { onMount, tick } from 'svelte';
	import type { ClassValue } from 'svelte/elements';

	interface Entry {
		name: string;
		artist: string;
		playcount: number;
		url: string;
		image: string | null;
	}

	interface Preview {
		previewUrl: string | null;
		image: string | null;
	}

	let { class: className = 'w-full max-w-[60rem]' }: { class?: ClassValue } = $props();

	const POOL_SIZE = 50;

	let tracks = $state<Entry[]>([]);
	let current = $state(-1);
	let preview = $state<Preview | null>(null);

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
			const res = await fetch(
				`/api/music/preview?track=${encodeURIComponent(entry.name)}&artist=${encodeURIComponent(entry.artist)}`
			);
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
			if (!res.ok) return;
			tracks = ((await res.json()).tracks ?? []).slice(0, POOL_SIZE);
			if (!tracks.length) return;

			order = shuffle(tracks.map((_, i) => i));
			select(order[0], false);
		} catch (err) {
			console.error('Failed to load tracks:', err);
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

{#if tracks.length}
	<div class={['case relative grid rounded-[3px] md:grid-cols-2', className]}>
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

		<!-- lid with the paper insert -->
		<div class="lid relative p-2 md:p-3">
			<span class="tab top-0 left-[22%]" aria-hidden="true"></span>
			<span class="tab bottom-0 right-[22%]" aria-hidden="true"></span>

			<div
				class="insert relative flex h-full flex-col items-start justify-between gap-6 rounded-[2px] p-5 md:p-7"
			>
				<p class="title font-handwriting m-0 w-fit px-4 py-1 text-xl md:text-2xl">on repeat</p>

				{#if tracks[current]}
					<a
						href={tracks[current].url || undefined}
						target="_blank"
						rel="noreferrer"
						class="ink-purple font-handwriting no-link-decor block text-sm leading-loose hover:underline md:text-base"
					>
						{tracks[current].artist} – {tracks[current].name}
					</a>
				{/if}

				<!-- controls -->
				<div class="flex w-full items-center gap-2">
					<span class="ink-purple shrink-0 font-mono text-xs">{fmt(currentTime)}</span>

					<!-- svelte-ignore a11y_click_events_have_key_events -->
					<div
						class="progress relative h-[5px] flex-1 cursor-pointer rounded-full"
						role="slider"
						aria-label="Seek"
						aria-valuemin={0}
						aria-valuemax={duration || 1}
						aria-valuenow={currentTime}
						tabindex="0"
						onclick={seek}
					>
						<div class="fill h-full rounded-full" style="width:{pct * 100}%"></div>
					</div>

					{@render ctrlBtn(toggle, playing ? 'Pause' : 'Play', playing ? 'mdi:pause' : 'mdi:play')}
					{@render ctrlBtn(() => next(), 'Next track', 'mdi:skip-next')}
					{@render linkBtn('https://www.last.fm/user/sunmetric/', 'Open last.fm', 'fa7-brands:lastfm')}
				</div>
			</div>
		</div>

		<!-- tray -->
		<div
			class="tray relative order-first flex items-center justify-center p-6 md:order-none md:aspect-[142/125] md:p-8"
		>
			<span class="tab top-0 left-1/2 -translate-x-1/2" aria-hidden="true"></span>

			<div class="lift" class:lifted={playing}>
				<div class="disc" class:spin={playing}>
					{#if image}
						<img src={image} alt="" class="absolute inset-0 size-full rounded-full object-cover" />
					{/if}
					<div class="disc-sheen" aria-hidden="true"></div>
					<div class="disc-hub" aria-hidden="true"></div>
				</div>
			</div>
		</div>

		{#snippet ctrlBtn(handler: () => void, label: string, icon: string)}
			<button onclick={handler} aria-label={label} class="ink-btn">
				<iconify-icon {icon} width="18" height="18"></iconify-icon>
			</button>
		{/snippet}

		{#snippet linkBtn(href: string, label: string, icon: string)}
			<a {href} target="_blank" rel="noreferrer" aria-label={label} class="ink-btn no-link-decor">
				<iconify-icon {icon} width="18" height="18"></iconify-icon>
			</a>
		{/snippet}
	</div>
{/if}

<style>
	/* inks sampled from the hand-lettered mix covers */
	.case {
		--ink-purple: #a54ac4;
		--ink-blue: #3a6fd2;
		--ink-red: #e23b2e;
		--ink-orange: #f27b3b;
		--paper: #f6f4ee;
		--plastic-edge: rgb(255 255 255 / 0.4);

		border: 1px solid var(--plastic-edge);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.08),
			0 12px 30px rgb(0 0 0 / 0.45);
	}

	/* plastic glare across the open case */
	.case::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		pointer-events: none;
		background: linear-gradient(
			115deg,
			transparent 20%,
			rgb(255 255 255 / 0.14) 27%,
			transparent 33%,
			transparent 62%,
			rgb(255 255 255 / 0.1) 68%,
			transparent 73%
		);
	}

	/* smoky clear tray */
	.tray {
		background: linear-gradient(160deg, rgb(255 255 255 / 0.12), rgb(20 20 26 / 0.55));
	}

	/* clear lid, hinged to the tray */
	.lid {
		background: linear-gradient(
			135deg,
			rgb(255 255 255 / 0.2),
			rgb(255 255 255 / 0.06) 45%,
			rgb(255 255 255 / 0.16)
		);
		border-bottom: 1px solid var(--plastic-edge);
	}

	@media (min-width: 48rem) {
		.lid {
			border-bottom: 0;
			border-right: 1px solid var(--plastic-edge);
			/* ridged hinge */
			background:
				repeating-linear-gradient(90deg, rgb(255 255 255 / 0.25) 0 1px, transparent 1px 4px)
					right / 0.6rem 100% no-repeat,
				linear-gradient(
					135deg,
					rgb(255 255 255 / 0.2),
					rgb(255 255 255 / 0.06) 45%,
					rgb(255 255 255 / 0.16)
				);
			padding-right: 1.1rem;
		}
	}

	/* clips that hold the insert and disc */
	.tab {
		position: absolute;
		z-index: 1;
		width: 2.75rem;
		height: 0.6rem;
		border: 1px solid rgb(255 255 255 / 0.5);
		background: rgb(255 255 255 / 0.25);
		border-radius: 0 0 0.5rem 0.5rem;
	}
	.tab.bottom-0 {
		border-radius: 0.5rem 0.5rem 0 0;
	}

	.lift {
		border-radius: 50%;
		transition:
			transform 400ms ease,
			box-shadow 400ms ease;
		box-shadow: 0 2px 6px rgb(0 0 0 / 0.35);
	}
	.lift.lifted {
		transform: translateY(-4px) scale(1.02);
		box-shadow: 0 14px 24px rgb(0 0 0 / 0.45);
	}

	.disc {
		position: relative;
		width: clamp(9rem, 36vw, 15rem);
		aspect-ratio: 1;
		border-radius: 50%;
		background: conic-gradient(from 30deg, #d9d9de, #f4d6f0, #cfe6f7, #e9f5d3, #f7e4cf, #d9d9de);
		box-shadow: 0 0 0 1px rgb(0 0 0 / 0.15);
	}
	.disc.spin {
		animation: spin 3s linear infinite;
	}

	.disc-sheen {
		position: absolute;
		inset: 0;
		border-radius: 50%;
		background: conic-gradient(
			from 0deg,
			transparent,
			rgb(255 255 255 / 0.3) 10%,
			transparent 22%,
			transparent 50%,
			rgb(255 255 255 / 0.25) 60%,
			transparent 72%
		);
		mix-blend-mode: soft-light;
	}

	/* clear plastic ring and spindle hole */
	.disc-hub {
		position: absolute;
		inset: 34%;
		border-radius: 50%;
		background: radial-gradient(
			circle,
			rgb(30 30 36) 0 30%,
			rgb(0 0 0 / 0.15) 30% 32%,
			rgb(235 235 240 / 0.85) 32% 100%
		);
		box-shadow: 0 0 0 1px rgb(0 0 0 / 0.12);
	}

	.insert {
		background: var(--paper);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.25);
	}

	.title {
		color: var(--ink-blue);
		border: 2px solid var(--ink-red);
		border-radius: 46% 54% 41% 59% / 60% 45% 55% 40%;
		outline: 2px dashed var(--ink-orange);
		outline-offset: 5px;
		transform: rotate(-2deg);
		margin: 0.5rem 0 0.25rem 0.5rem;
	}

	.progress {
		background: color-mix(in srgb, var(--ink-purple) 20%, transparent);
	}
	.fill {
		background: var(--ink-blue);
	}

	.ink-btn {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		width: 2.25rem;
		height: 2.25rem;
		cursor: pointer;
		border-radius: 50%;
		border: 2px solid var(--ink-purple);
		color: var(--ink-purple);
		background: transparent;
		transition:
			background-color 120ms ease,
			color 120ms ease,
			transform 120ms ease;
	}
	.ink-btn:hover {
		background: var(--ink-purple);
		color: var(--paper);
		transform: rotate(-4deg);
	}
	.ink-btn:focus-visible,
	.progress:focus-visible {
		outline: 2px dashed var(--ink-orange);
		outline-offset: 3px;
	}

	.ink-purple {
		color: var(--ink-purple);
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.disc.spin {
			animation: none;
		}
		.lift {
			transition: none;
		}
	}
</style>
