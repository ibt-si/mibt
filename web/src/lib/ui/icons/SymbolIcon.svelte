<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { SYMBOLS, type SymbolName } from './paths';

	interface Props {
		name: SymbolName;
		size?: number;
		label?: string;
		class?: string;
	}

	let { name, size = 24, label, class: className = '' }: Props = $props();
	let spec = $derived(SYMBOLS[name]);
</script>

<svg
	width={size}
	height={size}
	viewBox={spec.viewBox}
	fill="currentColor"
	class={className}
	aria-hidden={label ? undefined : 'true'}
	aria-label={label}
	role={label ? 'img' : undefined}
>
	{#each spec.paths as d (d)}
		<path {d} />
	{/each}
</svg>
