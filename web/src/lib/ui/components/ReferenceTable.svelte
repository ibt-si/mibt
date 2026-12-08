<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import type { ReferenceTable as ReferenceTableData } from '../../content/blanks';
	import SymbolIcon from '../icons/SymbolIcon.svelte';
	import { m3Expand } from '../motion/transitions';
	import SectionCard from './SectionCard.svelte';

	interface Props {
		table: ReferenceTableData;
	}

	let { table }: Props = $props();
	let expanded = $state(true);
	let heading = $derived(table.title ?? table.header.join(' · '));
</script>

<div class="ref-table">
	<button
		type="button"
		class="ref-table__toggle"
		aria-expanded={expanded}
		onclick={() => (expanded = !expanded)}
	>
		<span class="m3-title-large-emphasized ref-table__title">{heading}</span>
		<span class={['ref-table__chevron', expanded && 'ref-table__chevron--open']}>
			<SymbolIcon name="ExpandMore" />
		</span>
	</button>

	{#if expanded}
		<div class="ref-table__rows" transition:m3Expand>
			{#each table.rows as row, rowIdx (rowIdx)}
				<SectionCard>
					{#each table.header as col, colIdx (colIdx)}
						<div class="field-line">
							{#if col}
								<span class="m3-label-medium field-line__label">{col}</span>
							{/if}
							<span class="m3-body-large">{row[colIdx] ?? ''}</span>
						</div>
					{/each}
				</SectionCard>
			{/each}
		</div>
	{/if}
</div>

<style>
	.ref-table {
		width: 100%;
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-sm-compact);
	}

	.ref-table__toggle {
		width: 100%;
		min-height: var(--mibt-min-touch-target);
		background: transparent;
		border: none;
		padding: var(--mibt-space-xs) 0;
		display: flex;
		align-items: center;
		gap: var(--mibt-space-xs);
		text-align: left;
		cursor: pointer;
	}

	.ref-table__title {
		flex: 1;
	}

	.ref-table__chevron {
		display: inline-flex;
		transition: transform var(--md-sys-motion-spring-fast-spatial-duration)
			var(--md-sys-motion-spring-fast-spatial);
	}

	.ref-table__chevron--open {
		transform: rotate(180deg);
	}

	.ref-table__rows {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-sm-compact);
	}

	.field-line {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-xxs);
	}

	.field-line__label {
		color: var(--md-sys-color-on-surface-variant);
	}
</style>
