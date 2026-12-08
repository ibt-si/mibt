<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		clearFab?: boolean;
		children: Snippet;
	}

	let { clearFab = true, children }: Props = $props();
</script>

<div class={['screen-column', clearFab && 'screen-column--clear-fab']}>
	{@render children()}
</div>

<style>
	.screen-column {
		width: 100%;
		max-width: var(--mibt-max-readable-width);
		margin: 0 auto;
		padding: var(--mibt-space-sm-compact) var(--mibt-space-sm) var(--mibt-space-md);
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-sm-compact);
	}

	.screen-column--clear-fab {
		padding-bottom: calc(var(--mibt-space-xl) + var(--mibt-space-md) + var(--mibt-space-sm));
	}

	@media (min-width: 600px) {
		.screen-column {
			padding-left: var(--mibt-space-md);
			padding-right: var(--mibt-space-md);
		}
	}
</style>
