<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { SYMBOLS, type SymbolName } from './paths';

	interface Props {
		outlined: SymbolName;
		filled: SymbolName;
		selected: boolean;
		size?: number;
	}

	let { outlined, filled, selected, size = 24 }: Props = $props();
	let outSpec = $derived(SYMBOLS[outlined]);
	let fillSpec = $derived(SYMBOLS[filled]);
</script>

<span class="symbol-stack" style:width={`${size}px`} style:height={`${size}px`} aria-hidden="true">
	<svg
		class={['symbol-layer', !selected && 'symbol-layer--visible']}
		width={size}
		height={size}
		viewBox={outSpec.viewBox}
		fill="currentColor"
	>
		{#each outSpec.paths as d (d)}
			<path {d} />
		{/each}
	</svg>
	<svg
		class={['symbol-layer', selected && 'symbol-layer--visible']}
		width={size}
		height={size}
		viewBox={fillSpec.viewBox}
		fill="currentColor"
	>
		{#each fillSpec.paths as d (d)}
			<path {d} />
		{/each}
	</svg>
</span>

<style>
	.symbol-stack {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.symbol-layer {
		position: absolute;
		inset: 0;
		opacity: 0;
		transform: scale(0.85);
		transition:
			opacity var(--md-sys-motion-spring-default-effects-duration)
				var(--md-sys-motion-spring-default-effects),
			transform var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial);
	}

	.symbol-layer--visible {
		opacity: 1;
		transform: scale(1);
	}
</style>
