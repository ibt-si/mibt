<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { addIsoDays, formatIsoDateDot } from '../../domain/holter';
	import SymbolIcon from '../icons/SymbolIcon.svelte';

	interface Props {
		label: string;
		isoDate: string;
		onDateChange: (isoDate: string) => void;
	}

	let { label, isoDate, onDateChange }: Props = $props();
	const id = $props.id();
	let formatted = $derived(formatIsoDateDot(isoDate));
</script>

<div class="date-row">
	<label class="date-row__pick" for={id}>
		<span class="date-row__icon">
			<SymbolIcon name="CalendarToday" />
		</span>
		<span class="date-row__text">
			<span class="m3-meta-text">{label}</span>
			<span class="m3-title-medium">{formatted}</span>
		</span>
		<input
			{id}
			type="date"
			value={isoDate}
			class="date-row__native"
			aria-label={label}
			onclick={(e) => {
				try {
					e.currentTarget.showPicker?.();
				} catch {
					// Browser blocked or does not support showPicker()
				}
			}}
			onchange={(e) => {
				if (e.currentTarget.value) onDateChange(e.currentTarget.value);
			}}
		/>
	</label>
	<div class="date-row__arrows">
		<button
			type="button"
			class="m3-icon-btn"
			aria-label="Предыдущий день"
			onclick={() => onDateChange(addIsoDays(isoDate, -1))}
		>
			<SymbolIcon name="KeyboardArrowLeft" />
		</button>
		<button
			type="button"
			class="m3-icon-btn"
			aria-label="Следующий день"
			onclick={() => onDateChange(addIsoDays(isoDate, 1))}
		>
			<SymbolIcon name="KeyboardArrowRight" />
		</button>
	</div>
</div>

<style>
	.date-row {
		width: 100%;
		min-height: var(--mibt-min-row-height);
		border-radius: var(--md-sys-shape-corner-medium);
		background-color: var(--md-sys-color-surface-container);
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-right: var(--mibt-space-xxs);
	}

	.date-row__pick {
		position: relative;
		flex: 1;
		min-height: var(--mibt-min-row-height);
		padding: var(--mibt-space-xs) var(--mibt-space-sm);
		display: flex;
		align-items: center;
		gap: var(--mibt-space-sm-compact);
		cursor: pointer;
	}

	.date-row__icon {
		color: var(--md-sys-color-on-surface-variant);
		display: inline-flex;
	}

	.date-row__text {
		display: flex;
		flex-direction: column;
	}

	.date-row__native {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}

	.date-row__arrows {
		display: flex;
		align-items: center;
	}
</style>
