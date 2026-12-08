<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import SectionCard from './SectionCard.svelte';

	interface Props {
		columns: readonly string[];
		examples: readonly (readonly string[])[];
	}

	let { columns, examples }: Props = $props();
</script>

{#if examples.length > 0}
	<div class="examples">
		{#each examples as row, rIdx (rIdx)}
			<div class="example-block">
				<span class="m3-badge m3-badge--secondary">Пример</span>
				<SectionCard>
					{#each columns as label, cIdx (cIdx)}
						<div class="ex-line">
							<span class="m3-label-medium ex-line__label">{label}</span>
							<span class="m3-body-medium ex-line__cell">{row[cIdx] ?? ''}</span>
						</div>
					{/each}
				</SectionCard>
			</div>
		{/each}
	</div>
{/if}

<style>
	.examples {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-sm-compact);
		width: 100%;
	}

	.example-block {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-xs);
	}

	.ex-line {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-xxs);
	}

	.ex-line__label,
	.ex-line__cell {
		color: var(--md-sys-color-on-surface-variant);
	}
</style>
