<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	interface Props {
		options: readonly (readonly [string, string])[];
		selected: string;
		onSelect: (id: string) => void;
	}

	let { options, selected, onSelect }: Props = $props();
</script>

<div class="chip-row" role="radiogroup">
	{#each options as [id, label] (id)}
		{@const active = selected === id}
		<button
			type="button"
			role="radio"
			aria-checked={active}
			class={['m3-chip', active && 'm3-chip--selected']}
			onclick={() => onSelect(id)}
		>
			{label}
		</button>
	{/each}
</div>

<style>
	.chip-row {
		display: flex;
		flex-wrap: wrap;
		gap: var(--mibt-space-xs);
	}

	.m3-chip {
		min-height: 36px;
		padding: 0 var(--mibt-space-sm);
		border-radius: var(--md-sys-shape-corner-small);
		border: 1px solid var(--md-sys-color-outline);
		background-color: transparent;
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

	.m3-chip:active {
		transform: scale(0.96);
	}

	.m3-chip--selected {
		background-color: var(--md-sys-color-secondary-container);
		color: var(--md-sys-color-on-secondary-container);
		border-color: transparent;
		border-radius: var(--md-sys-shape-corner-full);
		font-weight: 600;
	}
</style>
