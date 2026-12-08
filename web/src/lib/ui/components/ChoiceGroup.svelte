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

<div class="choice-group" role="radiogroup">
	{#each options as [id, label] (id)}
		{@const checked = selected === id}
		<button
			type="button"
			role="radio"
			aria-checked={checked}
			class={['choice-btn', checked && 'choice-btn--checked']}
			onclick={() => onSelect(id)}
		>
			<span class="choice-btn__label">{label}</span>
		</button>
	{/each}
</div>

<style>
	.choice-group {
		display: flex;
		width: 100%;
		gap: 2px;
	}

	.choice-btn {
		flex: 1;
		min-width: 0;
		min-height: var(--mibt-min-touch-target);
		padding: 0 var(--mibt-space-sm-compact);
		border: none;
		background-color: var(--md-sys-color-surface-container-high);
		color: var(--md-sys-color-on-surface);
		border-radius: var(--md-sys-shape-corner-small);
		cursor: pointer;
		font-size: 0.875rem;
		font-weight: 500;
		transition:
			background-color var(--md-sys-motion-spring-fast-effects-duration)
				var(--md-sys-motion-spring-fast-effects),
			color var(--md-sys-motion-spring-fast-effects-duration)
				var(--md-sys-motion-spring-fast-effects),
			border-radius var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial),
			transform var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial);
	}

	.choice-btn:active {
		transform: scale(0.97);
	}

	.choice-btn:first-child {
		border-top-left-radius: var(--md-sys-shape-corner-full);
		border-bottom-left-radius: var(--md-sys-shape-corner-full);
	}

	.choice-btn:last-child {
		border-top-right-radius: var(--md-sys-shape-corner-full);
		border-bottom-right-radius: var(--md-sys-shape-corner-full);
	}

	.choice-btn--checked {
		background-color: var(--md-sys-color-secondary-container);
		color: var(--md-sys-color-on-secondary-container);
		border-radius: var(--md-sys-shape-corner-full);
		font-weight: 600;
	}

	.choice-btn__label {
		display: block;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
