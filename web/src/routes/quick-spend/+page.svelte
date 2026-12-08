<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { journal } from '#lib/state/journal.svelte.ts';
	import NoCycleNotice from '#lib/ui/components/NoCycleNotice.svelte';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';
	import SpendForm from '#lib/ui/components/SpendForm.svelte';
</script>

{#if journal.ui.cycle === null}
	<NoCycleNotice />
{:else}
	<ScreenColumn>
		<SectionCard>
			<SpendForm cleanSheet={false} title={null} />
		</SectionCard>
	</ScreenColumn>
{/if}
