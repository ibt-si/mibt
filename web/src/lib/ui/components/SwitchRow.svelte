<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	interface Props {
		label: string;
		checked: boolean;
		enabled?: boolean;
		onCheckedChange: (checked: boolean) => void;
	}

	let { label, checked, enabled = true, onCheckedChange }: Props = $props();
</script>

<button
	type="button"
	role="switch"
	aria-checked={checked}
	disabled={!enabled}
	class={['switch-row', !enabled && 'switch-row--disabled']}
	onclick={() => enabled && onCheckedChange(!checked)}
>
	<span class="switch-row__label m3-body-large">{label}</span>
	<span class={['m3-switch', checked && 'm3-switch--checked']} aria-hidden="true">
		<span class="m3-switch__thumb"></span>
	</span>
</button>

<style>
	.switch-row {
		width: 100%;
		min-height: var(--mibt-min-touch-target);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--mibt-space-sm);
		background: transparent;
		border: none;
		padding: var(--mibt-space-xs) 0;
		text-align: left;
		cursor: pointer;
	}

	.switch-row--disabled {
		opacity: 0.38;
		cursor: not-allowed;
	}

	.switch-row__label {
		flex: 1;
	}

	.m3-switch {
		width: 52px;
		height: 32px;
		border-radius: var(--md-sys-shape-corner-full);
		background-color: var(--md-sys-color-surface-container-highest);
		border: 2px solid var(--md-sys-color-outline);
		position: relative;
		flex-shrink: 0;
		transition:
			background-color var(--md-sys-motion-spring-fast-effects-duration)
				var(--md-sys-motion-spring-fast-effects),
			border-color var(--md-sys-motion-spring-fast-effects-duration)
				var(--md-sys-motion-spring-fast-effects);
	}

	.m3-switch__thumb {
		position: absolute;
		top: 50%;
		left: 6px;
		width: 16px;
		height: 16px;
		border-radius: var(--md-sys-shape-corner-full);
		background-color: var(--md-sys-color-outline);
		transform: translateY(-50%);
		transition:
			transform var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial),
			width var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial),
			height var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial),
			background-color var(--md-sys-motion-spring-fast-effects-duration)
				var(--md-sys-motion-spring-fast-effects);
	}

	.switch-row:active:not(:disabled) .m3-switch__thumb {
		width: 28px;
		height: 28px;
	}

	.m3-switch--checked {
		background-color: var(--md-sys-color-primary);
		border-color: var(--md-sys-color-primary);
	}

	.m3-switch--checked .m3-switch__thumb {
		width: 24px;
		height: 24px;
		transform: translate(16px, -50%);
		background-color: var(--md-sys-color-on-primary);
	}

	.switch-row:active:not(:disabled) .m3-switch--checked .m3-switch__thumb {
		width: 28px;
		height: 28px;
		transform: translate(14px, -50%);
	}
</style>
