<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import type { CardTone } from './SectionCard.svelte';

	interface Props {
		value: string;
		caption: string;
		status?: string | null;
		tone?: CardTone;
	}

	let { value, caption, status = null, tone = 'primary' }: Props = $props();
</script>

<section class={['metric-card', `metric-card--${tone}`]}>
	<div class="m3-display-small-emphasized">{value}</div>
	<div class="m3-title-medium">{caption}</div>
	{#if status}
		<p class="metric-card__status m3-body-medium">{status}</p>
	{/if}
</section>

<style>
	.metric-card {
		width: 100%;
		border-radius: var(--md-sys-shape-corner-large);
		padding: var(--mibt-space-sm);
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-xxs);
	}

	.metric-card__status {
		padding-top: var(--mibt-space-xxs);
		white-space: pre-line;
	}

	.metric-card--surface {
		background-color: var(--md-sys-color-surface-container-low);
		color: var(--md-sys-color-on-surface);
	}

	.metric-card--primary {
		background-color: var(--md-sys-color-primary-container);
		color: var(--md-sys-color-on-primary-container);
	}

	.metric-card--secondary {
		background-color: var(--md-sys-color-secondary-container);
		color: var(--md-sys-color-on-secondary-container);
	}

	.metric-card--tertiary {
		background-color: var(--md-sys-color-tertiary-container);
		color: var(--md-sys-color-on-tertiary-container);
	}

	.metric-card--error {
		background-color: var(--md-sys-color-error-container);
		color: var(--md-sys-color-on-error-container);
	}
</style>
