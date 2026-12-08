<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import SymbolIcon from '../icons/SymbolIcon.svelte';

	interface Props {
		label: string;
		minuteOfDay: number;
		enabled?: boolean;
		onPick: (minuteOfDay: number) => void;
	}

	let { label, minuteOfDay, enabled = true, onPick }: Props = $props();
	const id = $props.id();

	let formatted = $derived.by(() => {
		const h = Math.floor(minuteOfDay / 60)
			.toString()
			.padStart(2, '0');
		const m = (minuteOfDay % 60).toString().padStart(2, '0');
		return `${h}:${m}`;
	});

	function handleChange(value: string) {
		const [hStr, mStr] = value.split(':');
		const h = Number.parseInt(hStr ?? '', 10);
		const m = Number.parseInt(mStr ?? '', 10);
		if (Number.isFinite(h) && Number.isFinite(m) && h >= 0 && h <= 23 && m >= 0 && m <= 59) {
			onPick(h * 60 + m);
		}
	}
</script>

<label class={['time-row', !enabled && 'time-row--disabled']} for={id}>
	<span class="m3-body-large">{label}</span>
	<span class="time-row__right">
		<input
			{id}
			type="time"
			value={formatted}
			disabled={!enabled}
			class="time-row__input m3-title-medium"
			onchange={(e) => handleChange(e.currentTarget.value)}
		/>
		<span class="time-row__icon">
			<SymbolIcon name="Schedule" size={20} />
		</span>
	</span>
</label>

<style>
	.time-row {
		width: 100%;
		min-height: var(--mibt-min-row-height);
		padding: var(--mibt-space-sm-compact) var(--mibt-space-sm);
		border-radius: var(--md-sys-shape-corner-medium);
		background-color: var(--md-sys-color-surface-container);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--mibt-space-sm);
		cursor: pointer;
	}

	.time-row--disabled {
		opacity: 0.38;
		cursor: not-allowed;
	}

	.time-row__right {
		display: inline-flex;
		align-items: center;
		gap: var(--mibt-space-xs);
	}

	.time-row__input {
		border: none;
		background: transparent;
		color: var(--md-sys-color-primary);
		font-weight: 600;
		cursor: inherit;
	}

	.time-row__icon {
		color: var(--md-sys-color-on-surface-variant);
		display: inline-flex;
	}
</style>
