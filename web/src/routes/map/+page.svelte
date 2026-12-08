<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { JournalCanon } from '#lib/content/journalCanon.ts';
	import { parseWeekOrder } from '#lib/data/entities.ts';
	import { isRouteKind, routeTitle } from '#lib/domain/routePlanner.ts';
	import { journal } from '#lib/state/journal.svelte.ts';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';
	import SymbolIcon from '#lib/ui/icons/SymbolIcon.svelte';
	import { navigateTo } from '#lib/ui/navigation.ts';
	import { routeReason } from '#lib/ui/screens/liveCalculations.ts';

	let cycle = $derived(journal.ui.cycle);
	let order = $derived(cycle ? parseWeekOrder(cycle.weekOrder) : []);
	let done = $derived(
		new Set(journal.ui.attempts.filter((a) => a.status === 'COMPLETED').map((a) => a.weekNumber))
	);
	let current = $derived(journal.week);
	let completedCount = $derived(order.filter((n) => done.has(n)).length);
	let progressPct = $derived(order.length === 0 ? 0 : (completedCount / order.length) * 100);
	let reason = $derived(routeReason(journal.ui));
</script>

<ScreenColumn>
	{#if !cycle}
		<SectionCard>
			<p class="m3-body-text">
				Маршрут появится после входного теста. Порядок: тест → маршрут → неделя → бланк → расчёт.
			</p>
			<button
				type="button"
				class="m3-btn m3-btn--filled m3-btn--full"
				onclick={() => navigateTo('/intake')}
			>
				К тесту
			</button>
		</SectionCard>
	{:else}
		<SectionCard>
			<h2 class="m3-headline-small-emphasized">
				{isRouteKind(cycle.routeKind) ? routeTitle(cycle.routeKind) : cycle.routeKind}
			</h2>
			{#if reason}
				<p class="m3-meta-text">{reason}</p>
			{/if}
			<div class="route-progress">
				<div class="route-progress__head">
					<span class="m3-label-large">Прогресс маршрута</span>
					<span class="m3-meta-text">{completedCount} из {order.length}</span>
				</div>
				<div
					class="m3-progress-track"
					role="progressbar"
					aria-label={`Прогресс маршрута, пройдено ${completedCount} из ${order.length}`}
					aria-valuenow={completedCount}
					aria-valuemax={order.length}
				>
					<div class="m3-progress-fill" style:width={`${progressPct}%`}></div>
				</div>
			</div>
			{#if current === null}
				<p class="m3-body-text">
					Все недели этого маршрута пройдены. Дальше — штатное обслуживание: четыре ритма и пять маркеров.
				</p>
				<button
					type="button"
					class="m3-btn m3-btn--filled m3-btn--full"
					onclick={() => navigateTo('/maintenance')}
				>
					К штатному обслуживанию
				</button>
			{:else}
				<p class="m3-body-text">Сейчас неделя {current}. {JournalCanon.week(current).title}.</p>
				<button
					type="button"
					class="m3-btn m3-btn--filled m3-btn--full"
					onclick={() => navigateTo('/')}
				>
					Открыть неделю {current}
				</button>
			{/if}
		</SectionCard>

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Недели маршрута</h2>
		</div>

		<div class="m3-segmented-group">
			{#each order as number (number)}
				{@const title = JournalCanon.week(number).title}
				{@const passed = done.has(number)}
				{@const isCurrent = number === current}
				<button
					type="button"
					class={[
						'm3-segmented-item',
						'm3-list-row',
						'm3-list-row--clickable',
						isCurrent
							? 'm3-segmented-item--primary'
							: passed
								? ''
								: 'm3-segmented-item--lowest'
					]}
					onclick={() => navigateTo(isCurrent ? '/' : `/week/${number}`)}
				>
					<span
						class={[
							'week-icon',
							isCurrent ? 'week-icon--current' : passed ? 'week-icon--passed' : 'week-icon--upcoming'
						]}
					>
						<SymbolIcon
							name={isCurrent
								? 'PlayArrowFilled'
								: passed
									? 'CheckCircleFilled'
									: 'RadioButtonUnchecked'}
						/>
					</span>
					<span class="m3-list-row__body">
						<span class="m3-body-large">Неделя {number}. {title}</span>
						<span class="m3-meta-text">
							{isCurrent
								? 'Сейчас. Дальше — шаги, бланк и расчёт'
								: passed
									? 'Пройдена'
									: 'Впереди'}
						</span>
					</span>
				</button>
			{/each}
		</div>
	{/if}
</ScreenColumn>

<style>
	.route-progress {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-xs);
	}

	.route-progress__head {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.week-icon {
		display: inline-flex;
		flex-shrink: 0;
	}

	.week-icon--current {
		color: var(--md-sys-color-on-primary-container);
	}

	.week-icon--passed {
		color: var(--md-sys-color-primary);
	}

	.week-icon--upcoming {
		color: var(--md-sys-color-outline);
	}
</style>
