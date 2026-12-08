<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	export type CardTone = 'surface' | 'primary' | 'secondary' | 'tertiary' | 'error';

	interface Props {
		tone?: CardTone;
		children: Snippet;
	}

	let { tone = 'surface', children }: Props = $props();
</script>

<section class={['section-card', `section-card--${tone}`]}>
	{@render children()}
</section>

<style>
	.section-card {
		width: 100%;
		border-radius: var(--md-sys-shape-corner-large);
		padding: var(--mibt-space-sm);
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-sm-compact);
	}

	.section-card--surface {
		background-color: var(--md-sys-color-surface-container-low);
		color: var(--md-sys-color-on-surface);
		--mibt-meta-color: var(--md-sys-color-on-surface-variant);
	}

	.section-card--primary {
		background-color: var(--md-sys-color-primary-container);
		color: var(--md-sys-color-on-primary-container);
		--mibt-meta-color: var(--md-sys-color-on-primary-container);
	}

	.section-card--secondary {
		background-color: var(--md-sys-color-secondary-container);
		color: var(--md-sys-color-on-secondary-container);
		--mibt-meta-color: var(--md-sys-color-on-secondary-container);
	}

	.section-card--tertiary {
		background-color: var(--md-sys-color-tertiary-container);
		color: var(--md-sys-color-on-tertiary-container);
		--mibt-meta-color: var(--md-sys-color-on-tertiary-container);
	}

	.section-card--error {
		background-color: var(--md-sys-color-error-container);
		color: var(--md-sys-color-on-error-container);
		--mibt-meta-color: var(--md-sys-color-on-error-container);
	}
</style>
