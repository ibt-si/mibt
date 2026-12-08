<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	interface Props {
		label: string;
		value: string;
		onValue: (value: string) => void;
		number?: boolean;
		integer?: boolean;
		multiline?: boolean;
		suffix?: string;
		supportingText?: string;
		disabled?: boolean;
		rows?: number;
	}

	let {
		label,
		value,
		onValue,
		number = false,
		integer = false,
		multiline = false,
		suffix,
		supportingText,
		disabled = false,
		rows = 3
	}: Props = $props();

	const id = $props.id();
	let inputMode = $derived<'decimal' | 'numeric' | 'text'>(
		integer ? 'numeric' : number ? 'decimal' : 'text'
	);
</script>

<div class="m3-field" class:m3-field--disabled={disabled}>
	<label class="m3-field__label m3-label-medium" for={id}>{label}</label>
	<div class="m3-field__box">
		{#if multiline}
			<textarea
				{id}
				{rows}
				{disabled}
				class="m3-field__input m3-field__textarea"
				{value}
				oninput={(e) => onValue(e.currentTarget.value)}
			></textarea>
		{:else}
			<input
				{id}
				type="text"
				inputmode={inputMode}
				{disabled}
				class="m3-field__input"
				{value}
				oninput={(e) => onValue(e.currentTarget.value)}
			/>
		{/if}
		{#if suffix}
			<span class="m3-field__suffix m3-body-large" aria-hidden="true">{suffix}</span>
		{/if}
	</div>
	{#if supportingText}
		<span class="m3-field__supporting m3-label-medium">{supportingText}</span>
	{/if}
</div>

<style>
	.m3-field {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-xxs);
		width: 100%;
	}

	.m3-field--disabled {
		opacity: 0.48;
	}

	.m3-field__label {
		color: var(--md-sys-color-on-surface-variant);
		padding-left: var(--mibt-space-xxs);
	}

	.m3-field__box {
		display: flex;
		align-items: center;
		gap: var(--mibt-space-xs);
		background-color: var(--md-sys-color-surface);
		border: 1px solid var(--md-sys-color-outline);
		border-radius: var(--md-sys-shape-corner-small);
		padding: 0 var(--mibt-space-sm-compact);
		min-height: 52px;
		transition: border-color var(--md-sys-motion-duration-short) var(--md-sys-motion-standard);
	}

	.m3-field__box:focus-within {
		border-color: var(--md-sys-color-primary);
		box-shadow: inset 0 0 0 1px var(--md-sys-color-primary);
	}

	.m3-field__input {
		flex: 1;
		width: 100%;
		min-width: 0;
		border: none;
		background: transparent;
		color: var(--md-sys-color-on-surface);
		font-size: 1rem;
		line-height: 1.5rem;
		padding: var(--mibt-space-sm-compact) 0;
		outline: none;
	}

	.m3-field__textarea {
		resize: vertical;
		min-height: 76px;
	}

	.m3-field__suffix {
		color: var(--md-sys-color-on-surface-variant);
		flex-shrink: 0;
	}

	.m3-field__supporting {
		color: var(--md-sys-color-on-surface-variant);
		padding-left: var(--mibt-space-xxs);
	}
</style>
