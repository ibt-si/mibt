<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	interface Props {
		label: string;
		value: number;
		onValueChange: (val: number) => void;
		min?: number;
		max?: number;
	}

	let { label, value, onValueChange, min = 1, max = 10 }: Props = $props();
	const id = $props.id();
</script>

<div class="scale-slider">
	<div class="scale-slider__head">
		<label class="m3-body-large" for={id}>{label}</label>
		<span class="m3-badge m3-badge--secondary">{value} / {max}</span>
	</div>
	<input
		{id}
		type="range"
		{min}
		{max}
		step="1"
		{value}
		aria-valuetext={`${value} из ${max}`}
		oninput={(e) => onValueChange(Number.parseInt(e.currentTarget.value, 10))}
		class="scale-slider__input"
	/>
</div>

<style>
	.scale-slider {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-xxs);
		width: 100%;
	}

	.scale-slider__head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--mibt-space-xs);
	}

	.scale-slider__input {
		width: 100%;
		accent-color: var(--md-sys-color-primary);
		min-height: 36px;
		cursor: pointer;
	}
</style>
