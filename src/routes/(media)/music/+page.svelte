<script lang="ts">
	import MusicPlayer from '$lib/components/music/MusicPlayer.svelte';
	import Section from '$lib/helpers/Section.svelte';
	import Image from '$lib/helpers/Image.svelte';
	import { page } from '$app/state';
	import { snapBox } from '$lib/utils/grid-snap';
	import type { Mix } from './+page.server';

	type Scan = { file: string; title: string; mix: Mix | null };
	const scans: Scan[] = page.data.scans ?? [];

	let dialog = $state<HTMLDialogElement>();
	let selected = $state<Scan | null>(null);

	function openMix(scan: Scan) {
		selected = scan;
		dialog?.showModal();
	}

	const links = [
		{ href: 'https://github.com/retrospatial', title: 'GitHub' },
		{ href: 'https://twitter.com/flosutanto', title: 'Twitter' },
		{ href: '/rss.xml', title: 'RSS' },
		{ href: 'mailto:hello@florinasutanto.com', title: 'Email' }
	];

	const navLinks = [
		{ href: '/', title: 'home' },
		{ href: '/about', title: 'about' },
		{ href: '/blog', title: 'blog' },
		{ href: '/media', title: 'media' }
	];

	$effect(() => {
		document.body.classList.add('graph-paper');
		return () => document.body.classList.remove('graph-paper');
	});
</script>

<Section class="flex grow flex-col gap-[calc(var(--cell)*3-1px)] !mt-0 pt-[var(--cell)] pb-16">
	<!-- a few site links as grid tabs, centred -->
	<nav class="nav-tabs" aria-label="Site" {@attach snapBox}>
		{#each navLinks as link (link.href)}
			<a href={link.href} class="nav-tab text-night body-sm no-link-decor uppercase">
				<span>{link.title}</span>
			</a>
		{/each}
	</nav>

	<div class="grid-box player" {@attach snapBox}>
		<h1 class="tab text-night body-sm uppercase"><span>on repeat</span></h1>
		<MusicPlayer />
	</div>

	{#if scans.length}
		<ul class="scans" {@attach snapBox}>
			{#each scans as scan, i (scan.file)}
				<li class="grid-box scan">
					{#if i === 0}
						<h2 class="tab wide text-night body-sm uppercase">
							<span>cd mixes i've burned</span>
						</h2>
					{/if}
					{#if scan.mix}
						<button
							class="scan-open"
							onclick={() => openMix(scan)}
							aria-label="Show the tracklist for {scan.mix.title}"
						>
							{@render cover(scan)}
						</button>
					{:else}
						{@render cover(scan)}
					{/if}
				</li>
			{/each}
		</ul>
	{/if}

	<dialog
		bind:this={dialog}
		class="grid-box mix-dialog"
		aria-labelledby="mix-title"
		onclick={(e) => e.target === dialog && dialog.close()}
		onclose={() => (selected = null)}
	>
		{#if selected?.mix}
			<h2 id="mix-title" class="tab text-night body-sm uppercase">
				<span>{selected.mix.title}</span>
			</h2>
			<div class="mix">
				<Image
					src="music/{selected.file}"
					alt="Scan of {selected.mix.title}"
					width={640}
					class="cd mix-cover"
					lightbox={false}
				/>
				<ol class="tracklist text-night">
					{#each selected.mix.tracks as track, i (i)}
						<li class="body-sm leading-[1.25em]">
							<span class="font-mono text-xs leading-[inherit]"
								>{String(i + 1).padStart(2, '0')}</span
							>
							<span class="min-w-0">
								<span class="block">{track.title}</span>
								{#if track.artist}
									<span class="block font-body text-xs uppercase opacity-70">{track.artist}</span>
								{/if}
							</span>
						</li>
					{/each}
				</ol>
			</div>
			<button class="close" onclick={() => dialog?.close()} aria-label="Close the tracklist">
				<iconify-icon icon="mdi:close" width="16" height="16"></iconify-icon>
			</button>
		{/if}
	</dialog>

	<div class="mt-auto pt-[calc(var(--cell)*2)]">
		<footer class="grid-box site-footer text-night body-sm uppercase" {@attach snapBox}>
			<p class="tab wide text-night body-sm uppercase"><span>thanks for visiting</span></p>
			<nav class="flex flex-wrap justify-center gap-x-6 gap-y-1">
				{#each links as link (link.href)}
					<a href={link.href} class="text-night body-sm no-link-decor hover:underline"
						>{link.title}</a
					>
				{/each}
			</nav>
		</footer>
	</div>
</Section>

{#snippet cover(scan: Scan)}
	<Image
		src="music/{scan.file}"
		alt="Scan of {scan.title}"
		width={640}
		lightbox={!scan.mix}
		class="cd block max-h-full min-h-0 max-w-full min-w-0 object-contain"
	/>
{/snippet}

<style>
	@property --cell {
		syntax: '<length>';
		inherits: true;
		initial-value: 28px;
	}
	:global(body.graph-paper) {
		background:
			linear-gradient(to right, var(--color-night) 1px, transparent 1px) center 0 / var(--cell)
				var(--cell),
			linear-gradient(to bottom, var(--color-night) 1px, transparent 1px) center 0 / var(--cell)
				var(--cell),
			var(--color-white);
	}
	:global(body.graph-paper)::before,
	:global(body.graph-paper)::after {
		display: none;
	}

	.nav-tabs {
		--tab-w: 2;
		display: flex;
		justify-content: center;
		gap: var(--cell);
		height: var(--cell);
		padding-right: 1px;
	}
	.nav-tab {
		flex: none;
		display: grid;
		place-items: center;
		width: calc(var(--tab-w) * var(--cell) + 2px);
		height: calc(100% + 2px);
		margin: -1px;
		border: 2px solid var(--color-night);
		background: white;
	}
	.nav-tab:hover {
		text-decoration: underline;
	}
	:is(.nav-tab, .scan-open, .close):focus-visible {
		outline: 2px dashed var(--color-night);
		outline-offset: 3px;
	}

	.grid-box {
		border: 1px solid var(--color-night);
		background: white;
		box-shadow:
			inset 0 0 0 1px var(--color-night),
			2px 2px 0 var(--color-night);
	}

	.player {
		position: relative;
		display: flex;
		flex-direction: column;
		justify-content: center;
		max-width: 45rem;
		padding: calc(var(--cell) - 1px);
	}

	.site-footer {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		max-width: 24rem;
		padding: calc(var(--cell) / 2);
		text-align: center;
	}

	.tab {
		position: absolute;
		bottom: calc(100% + 1px);
		left: -1px;
		display: grid;
		place-items: center;
		width: calc(var(--cell) * var(--span, 4) + 1px);
		height: var(--cell);
		margin: 0;
		border: 2px solid var(--color-night);
		border-bottom: 0;
		background: white;
	}

	:is(.tab, .nav-tab) > span {
		text-box: trim-both cap alphabetic;
	}
	.tab.wide {
		--span: 6;
	}

	.scans {
		--per-row: 4;
		--box-w: 5;
		--box-h: 4;
		--pad: calc(var(--cell) / 4);
		display: grid;
		grid-template-columns: repeat(auto-fit, calc(var(--box-w) * var(--cell) + 1px));
		justify-content: center;
		gap: calc(var(--cell) - 1px);
		/* at most --per-row boxes across: their widths plus the gaps between */
		max-width: calc((var(--per-row) * (var(--box-w) + 1) - 1) * var(--cell) + 1px);
	}
	:is(.scans, .tracklist) {
		list-style: none;
	}
	:is(.scan, .tracklist li) {
		margin: 0;
	}
	.scan {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		height: calc(var(--box-h) * var(--cell) + 1px);
		padding: var(--pad);
	}

	.scan-open {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		min-height: 0;
		cursor: pointer;
		transition: transform 300ms;
	}

	.scan-open:hover {
		transform: translate(-2px, -2px);
	}
	.scan-open:active {
		transform: translate(1px, 1px);
	}

	.mix-dialog {
		width: min(48rem, calc(100vw - var(--cell) * 2));
		max-height: calc(100dvh - var(--cell) * 4);
		margin: auto;
		overflow: visible;
	}
	.mix-dialog::backdrop {
		background: rgb(255 255 255 / 0.7);
	}
	.mix-dialog .tab {
		width: auto;
		padding-inline: calc(var(--cell) / 2);
	}
	.mix {
		display: grid;
		gap: var(--cell);
		max-height: inherit;
		padding: var(--cell);
		overflow-y: auto;
	}
	/* the CD case scans, in the grid and in the tracklist */
	:is(.scans, .mix) :global(.cd) {
		border-radius: 2px;
		box-shadow:
			0 1px 2px rgb(0 0 0 / 0.5),
			0 6px 14px rgb(0 0 0 / 0.35);
	}
	.mix :global(.mix-cover) {
		width: min(100%, 14rem);
		height: auto;
		justify-self: center;
	}
	.tracklist li {
		display: flex;
		gap: 0.75rem;
		align-items: start;
		padding-block: 0.375rem;
		border-bottom: 1px solid var(--color-night);
		break-inside: avoid;
	}
	.close {
		position: absolute;
		top: -1px;
		right: -1px;
		display: grid;
		place-items: center;
		width: var(--cell);
		height: var(--cell);
		cursor: pointer;
		border: 2px solid var(--color-night);
		background: white;
		color: var(--color-night);
		transition:
			background-color 300ms,
			color 300ms;
	}
	.close:hover {
		background: var(--color-night);
		color: white;
	}
	@media (min-width: 48rem) {
		:global(:root) {
			--cell: 32px;
		}
		.nav-tabs {
			--tab-w: 3;
		}
		.scans {
			--box-w: 7;
			--box-h: 6;
			--pad: calc(var(--cell) / 2);
		}
		.mix {
			grid-template-columns: 14rem 1fr;
			align-items: start;
		}
		.tracklist {
			columns: 2;
			column-gap: var(--cell);
		}
	}
</style>
