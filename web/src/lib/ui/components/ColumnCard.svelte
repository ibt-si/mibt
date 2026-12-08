<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import SectionCard from './SectionCard.svelte';

	interface Props {
		title: string;
		columns: readonly string[];
		cells: readonly string[];
	}

	let { title, columns, cells }: Props = $props();
</script>

<SectionCard>
	<h3 class="m3-title-medium">{title}</h3>
	{#each columns as label, idx (idx)}
		<div class="col-field">
			<span class="m3-label-medium col-field__label">{label}</span>
			<span class="m3-body-large col-field__cell">{cells[idx] ?? '—'}</span>
		</div>
	{/each}
</SectionCard>

<style>
	.col-field {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-xxs);
	}

	.col-field__label {
		color: var(--md-sys-color-on-surface-variant);
	}

	.col-field__cell {
		white-space: pre-line;
	}
</style>
