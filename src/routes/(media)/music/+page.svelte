<script lang="ts">
	import Casette from '$lib/components/home/Casette.svelte';
	import Section from '$lib/helpers/Section.svelte';
	import Image from '$lib/helpers/Image.svelte';
	import { page } from '$app/state';

	const scans: { file: string; title: string }[] = page.data.scans ?? [];
</script>

<Section class="flex flex-col gap-14 pt-8 md:pt-12">
	<Casette class="mx-auto w-full max-w-[60rem]" />

	{#if scans.length}
		<ul class="grid list-none grid-cols-3 gap-x-4 gap-y-8 p-0 lg:grid-cols-5 lg:gap-x-6">
			{#each scans as scan, i (scan.file)}
				<li class="scan m-0" style="--tilt: {i % 2 ? 1 : -1}deg">
					<figure class="m-0 flex flex-col gap-2">
						<Image
							src="music/{scan.file}"
							alt="Scan of {scan.title}"
							width={500}
							class="block w-full shadow-[0_1px_2px_rgb(0_0_0/0.5),0_6px_14px_rgb(0_0_0/0.35)]"
						/>
					</figure>
				</li>
			{/each}
		</ul>
	{/if}
</Section>
