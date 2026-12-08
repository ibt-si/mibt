<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { homeDestination } from '#lib/data/entities.ts';
	import { journal } from '#lib/state/journal.svelte.ts';
	import GuideView from '#lib/ui/screens/GuideView.svelte';
	import MaintenanceView from '#lib/ui/screens/MaintenanceView.svelte';
	import WeekView from '#lib/ui/screens/WeekView.svelte';

	let dest = $derived(homeDestination(journal.ui));
</script>

{#if !journal.ready}
	<div class="loading-shell" aria-busy="true"></div>
{:else if dest === 'GUIDE'}
	<GuideView offerTest={true} />
{:else if dest === 'MAINTENANCE'}
	<MaintenanceView />
{:else if journal.week !== null}
	{#key journal.week}
		<WeekView number={journal.week} />
	{/key}
{/if}

<style>
	.loading-shell {
		min-height: 200px;
	}
</style>
