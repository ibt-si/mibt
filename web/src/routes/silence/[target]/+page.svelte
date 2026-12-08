<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { page } from '$app/state';
	import { POINT_C } from '#lib/content/journalCanon.ts';
	import { decodeGateRoute, navigateTo } from '#lib/ui/navigation.ts';

	const DURATION_MS = 60_000;
	const RADIUS = 72;
	const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

	let elapsedMs = $state(0);

	$effect(() => {
		void page.params.target;
		const startedAt = performance.now();
		elapsedMs = 0;
		let raf = 0;
		const tick = () => {
			const next = Math.min(DURATION_MS, performance.now() - startedAt);
			elapsedMs = next;
			if (next < DURATION_MS) {
				raf = requestAnimationFrame(tick);
			}
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});

	let left = $derived(Math.max(0, 60 - Math.floor(elapsedMs / 1000)));
	let progress = $derived(elapsedMs / DURATION_MS);
	let dashOffset = $derived(CIRCUMFERENCE * (1 - progress));
	let targetPath = $derived(decodeGateRoute(page.params.target ?? ''));
</script>

<div class="silence-wrap">
	<div class="silence-inner">
		<div class="ring" role="timer" aria-label={`Осталось ${left} секунд`}>
			<svg width="160" height="160" viewBox="0 0 160 160" aria-hidden="true">
				<circle
					cx="80"
					cy="80"
					r={RADIUS}
					fill="none"
					stroke="var(--md-sys-color-surface-container-highest)"
					stroke-width="8"
				/>
				<circle
					cx="80"
					cy="80"
					r={RADIUS}
					fill="none"
					stroke="var(--md-sys-color-primary)"
					stroke-width="8"
					stroke-linecap="round"
					stroke-dasharray={CIRCUMFERENCE}
					stroke-dashoffset={dashOffset}
					transform="rotate(-90 80 80)"
				/>
			</svg>
			<div class="ring__center">
				<span class="m3-display-medium-emphasized ring__seconds">{left}</span>
				<span class="m3-label-large ring__caption">секунд</span>
			</div>
		</div>

		<p class="m3-title-large-emphasized silence-text">{POINT_C}</p>
		<p class="m3-body-large silence-hint">
			Вес в стопах. Выдох длиннее вдоха. Расчёт откроется, когда минута пройдёт.
		</p>

		<button
			type="button"
			class="m3-btn m3-btn--filled m3-btn--full"
			disabled={left > 0}
			onclick={() => navigateTo(targetPath, { replaceState: true })}
		>
			{left === 0 ? 'Открыть расчёт' : 'Минута тишины'}
		</button>
	</div>
</div>

<style>
	.silence-wrap {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: var(--mibt-space-md);
	}

	.silence-inner {
		width: 100%;
		max-width: var(--mibt-max-focus-width);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--mibt-space-md);
		text-align: center;
	}

	.ring {
		position: relative;
		width: 160px;
		height: 160px;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.ring__center {
		position: absolute;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.ring__seconds {
		color: var(--md-sys-color-primary);
	}

	.ring__caption {
		color: var(--md-sys-color-on-surface-variant);
	}

	.silence-text {
		margin: 0;
	}

	.silence-hint {
		color: var(--md-sys-color-on-surface-variant);
		margin: 0;
	}
</style>
