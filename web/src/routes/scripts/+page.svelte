<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { JournalCanon } from '#lib/content/journalCanon.ts';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';
</script>

<ScreenColumn>
	<p class="m3-meta-text">Реплики приведены дословно по главам книги.</p>
	{#each JournalCanon.scripts as card (card.title)}
		<SectionCard>
			<h2 class="m3-title-medium">{card.title}</h2>
			{#if card.intro}
				<p class="m3-meta-text">{card.intro}</p>
			{/if}
			{#if card.quoted}
				<div class="m3-accent-callout">
					<span class="m3-accent-callout__bar"></span>
					<span class="m3-accent-callout__text m3-body-large">{card.body}</span>
				</div>
			{:else}
				<p class="m3-body-text">{card.body}</p>
			{/if}
			{#if card.marker}
				<div class="m3-outlined-note">{card.marker}</div>
			{/if}
			<p class="m3-meta-text">{card.where}</p>
		</SectionCard>
	{/each}
</ScreenColumn>
