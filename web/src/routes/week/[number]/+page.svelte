<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { page } from '$app/state';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import WeekView from '#lib/ui/screens/WeekView.svelte';

	let number = $derived.by(() => {
		const n = Number.parseInt(page.params.number ?? '', 10);
		return Number.isFinite(n) && n >= 1 && n <= 12 ? n : null;
	});
</script>

{#if number !== null}
	<WeekView {number} />
{:else}
	<ScreenColumn>
		<div class="m3-outlined-note">Неделя не найдена.</div>
	</ScreenColumn>
{/if}
