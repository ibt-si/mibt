<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	interface Props {
		label: string;
		selected: number | null;
		onSelect: (val: number) => void;
		min?: number;
		max?: number;
	}

	let { label, selected, onSelect, min = 1, max = 10 }: Props = $props();
	let numbers = $derived(Array.from({ length: max - min + 1 }, (_, i) => min + i));
</script>

<div class="unsettable-scale">
	<div class="unsettable-scale__head">
		<span class="m3-body-large">{label}</span>
		<span class="m3-meta-text">{selected !== null ? `${selected} / ${max}` : 'не выбрано'}</span>
	</div>
	<div class="unsettable-scale__chips" role="radiogroup" aria-label={label}>
		{#each numbers as num (num)}
			{@const active = selected === num}
			<button
				type="button"
				role="radio"
				aria-checked={active}
				class={['scale-chip', active && 'scale-chip--selected']}
				onclick={() => onSelect(num)}
			>
				{num}
			</button>
		{/each}
	</div>
</div>

<style>
	.unsettable-scale {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-xs);
		width: 100%;
	}

	.unsettable-scale__head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--mibt-space-xs);
	}

	.unsettable-scale__chips {
		display: flex;
		flex-wrap: wrap;
		gap: var(--mibt-space-xs);
	}

	.scale-chip {
		min-width: 40px;
		min-height: 36px;
		padding: 0 var(--mibt-space-sm-compact);
		border-radius: var(--md-sys-shape-corner-small);
		border: 1px solid var(--md-sys-color-outline);
		background: transparent;
		color: var(--md-sys-color-on-surface-variant);
		font-size: 0.875rem;
		font-weight: 500;
		cursor: pointer;
		transition:
			background-color var(--md-sys-motion-spring-fast-effects-duration)
				var(--md-sys-motion-spring-fast-effects),
			border-color var(--md-sys-motion-spring-fast-effects-duration)
				var(--md-sys-motion-spring-fast-effects),
			color var(--md-sys-motion-spring-fast-effects-duration)
				var(--md-sys-motion-spring-fast-effects),
			border-radius var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial),
			transform var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial);
	}

	.scale-chip:active {
		transform: scale(0.95);
	}

	.scale-chip--selected {
		background-color: var(--md-sys-color-secondary-container);
		color: var(--md-sys-color-on-secondary-container);
		border-color: transparent;
		border-radius: var(--md-sys-shape-corner-full);
		font-weight: 600;
	}
</style>
