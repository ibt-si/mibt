<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { BlankCanon } from '../../content/blanks';
	import { JournalCanon } from '../../content/journalCanon';
	import { journal } from '../../state/journal.svelte';
	import Field from '../components/Field.svelte';
	import ReminderEditor from '../components/ReminderEditor.svelte';
	import ScreenColumn from '../components/ScreenColumn.svelte';
	import SectionCard from '../components/SectionCard.svelte';
	import SwitchRow from '../components/SwitchRow.svelte';
	import { m3TabSlide } from '../motion/transitions';
	import { navigateTo, openInstrument } from '../navigation';
	import {
		filledEvenings,
		liveCalculation,
		liveCalculationTone,
		loggedHourDays,
		markerBlocked,
		markerReady,
		routeReason
	} from './liveCalculations';

	interface Props {
		number: number;
	}

	let { number }: Props = $props();

	const TABS = ['Шаги', 'Бланк', 'Расчёт', 'Готовность', 'Калибровка'] as const;

	let tab = $state(0);
	let tabDirection = $state(1);
	let tabTrackEl = $state<HTMLDivElement | null>(null);
	let tabButtons: (HTMLButtonElement | null)[] = [];
	let indicatorX = $state(0);
	let indicatorW = $state(0);
	let indicatorReady = $state(false);
	let indicatorAnimated = $state(false);

	function selectTab(next: number) {
		if (next === tab) return;
		tabDirection = next > tab ? 1 : -1;
		tab = next;
	}

	function measureIndicator() {
		const btn = tabButtons[tab];
		if (!btn) return;
		const inset = 16;
		const width = Math.max(24, btn.offsetWidth - inset * 2);
		const left = btn.offsetLeft + (btn.offsetWidth - width) / 2;
		indicatorX = left;
		indicatorW = width;
		if (!indicatorReady) {
			indicatorReady = true;
			requestAnimationFrame(() => {
				indicatorAnimated = true;
			});
		}
	}

	$effect(() => {
		void tab;
		void number;
		measureIndicator();
		const btn = tabButtons[tab];
		btn?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
	});

	$effect(() => {
		if (!tabTrackEl || typeof ResizeObserver === 'undefined') return;
		const ro = new ResizeObserver(() => measureIndicator());
		ro.observe(tabTrackEl);
		return () => ro.disconnect();
	});
	let canon = $derived(JournalCanon.week(number));
	let attempt = $derived(journal.activeAttemptFor(number));
	let displayAttemptId = $derived.by(() => {
		if (attempt?.id !== undefined) return attempt.id;
		const matching = journal.ui.attempts.filter((a) => a.weekNumber === number);
		if (matching.length === 0) return null;
		const latest = matching.reduce((best, cur) => (cur.attempt > best.attempt ? cur : best));
		return latest.id ?? null;
	});

	let answers = $state<[string, string, string]>(['', '', '']);
	let lastLoadedAttemptId = $state<number | null>(null);
	let answersEdited = $state(false);

	$effect(() => {
		const id = displayAttemptId;
		if (id !== lastLoadedAttemptId) {
			lastLoadedAttemptId = id;
			answersEdited = false;
			answers = loadAnswers(id);
		} else if (!answersEdited) {
			const loaded = loadAnswers(id);
			if (loaded.some((s) => s.trim().length > 0)) {
				answers = loaded;
			}
		}
	});

	// Reset active tab when week number changes
	$effect(() => {
		void number;
		tab = 0;
		tabDirection = 1;
	});

	function loadAnswers(attemptId: number | null): [string, string, string] {
		if (attemptId === null) return ['', '', ''];
		const rows = journal.ui.calibration.filter((c) => c.attemptId === attemptId);
		return [
			rows.find((r) => r.questionIndex === 0)?.text ?? '',
			rows.find((r) => r.questionIndex === 1)?.text ?? '',
			rows.find((r) => r.questionIndex === 2)?.text ?? ''
		];
	}

	function pathHint(currentTab: number): string {
		switch (currentTab) {
			case 0:
				return 'Сейчас шаги. Дальше — бланк.';
			case 1:
				return 'Сейчас бланк. Дальше — расчёт.';
			case 2:
				return 'Сейчас расчёт по формуле журнала. Дальше — критерий готовности.';
			case 3:
				return 'Сейчас критерий готовности. Подтвердите маркер и перейдите к Точке калибровки.';
			default:
				return 'Сейчас Точка калибровки: три письменных ответа, затем переход к следующей неделе.';
		}
	}

	let filledCount = $derived(answers.filter((a) => a.trim().length > 0).length);
	let ready = $derived(markerReady(journal.ui, number));
	let reason = $derived(journal.week === number ? routeReason(journal.ui) : null);

	function updateAnswer(index: 0 | 1 | 2, text: string) {
		answersEdited = true;
		const next: [string, string, string] = [...answers];
		next[index] = text;
		answers = next;
		if (attempt?.id !== undefined) {
			void journal.saveCalibration(attempt.id, index, text);
		}
	}
</script>

<div class="week-tabs" role="tablist" aria-label="Разделы недели">
	<div class="week-tabs__track" bind:this={tabTrackEl}>
		{#each TABS as label, idx (label)}
			<button
				type="button"
				role="tab"
				aria-selected={tab === idx}
				class={['week-tab', tab === idx && 'week-tab--active']}
				bind:this={tabButtons[idx]}
				onclick={() => selectTab(idx)}
			>
				{label}
			</button>
		{/each}
		{#if indicatorReady}
			<span
				class={['week-tabs__indicator', indicatorAnimated && 'week-tabs__indicator--animated']}
				style:transform={`translateX(${indicatorX}px)`}
				style:width={`${indicatorW}px`}
				aria-hidden="true"
			></span>
		{/if}
	</div>
</div>

{#snippet blankLinks(includeInlineEditor: boolean)}
	{#if number === 1}
		{#if includeInlineEditor}
			<p class="m3-body-text">
				Бланк 1. Дневник фазы. Запись паузы — кнопка «Пауза». Она не проходит через минуту тишины.
			</p>
		{/if}
		<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={() => navigateTo('/pause')}>
			{BlankCanon.phaseDiary.title}
		</button>
	{:else if number === 2}
		{#if includeInlineEditor}
			<p class="m3-body-text">
				Бланк 2а. Колодец или Точка C. Три напоминания ставятся здесь и остаются тихими.
			</p>
		{/if}
		<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={() => navigateTo('/pointc')}>
			{BlankCanon.pointC.title}
		</button>
		{#if includeInlineEditor}
			<ReminderEditor />
		{/if}
	{:else if number === 3}
		<button
			type="button"
			class="m3-btn m3-btn--tonal m3-btn--full"
			onclick={() => openInstrument('/holter')}
		>
			{BlankCanon.holter.title}
		</button>
	{:else if number === 4}
		<button
			type="button"
			class="m3-btn m3-btn--tonal m3-btn--full"
			onclick={() => openInstrument('/sources')}
		>
			{BlankCanon.sources.title}
		</button>
		<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={() => navigateTo('/price')}>
			Тренажёр цены
		</button>
	{:else if number === 5}
		<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={() => navigateTo('/work')}>
			{BlankCanon.work.title}
		</button>
		<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={() => navigateTo('/price')}>
			Тренажёр цены
		</button>
	{:else if number === 6}
		<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={() => navigateTo('/family')}>
			Бланк 4. Два контура
		</button>
	{:else if number === 7}
		<button
			type="button"
			class="m3-btn m3-btn--tonal m3-btn--full"
			onclick={() => openInstrument('/rest')}
		>
			Бланк 5. Масса покоя
		</button>
	{:else if number === 8}
		<button
			type="button"
			class="m3-btn m3-btn--tonal m3-btn--full"
			onclick={() => openInstrument('/crisis')}
		>
			Бланк 6. Карта кризиса
		</button>
	{:else if number === 9}
		<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={() => navigateTo('/fan')}>
			Бланк 7. Карта веера
		</button>
	{:else if number === 10}
		<button
			type="button"
			class="m3-btn m3-btn--tonal m3-btn--full"
			onclick={() => openInstrument('/capital')}
		>
			Бланк 8. Инвестиционный паспорт
		</button>
	{:else if number === 11}
		<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={() => navigateTo('/cluster')}>
			Бланк 9. Карта кластера
		</button>
	{:else if number === 12}
		<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={() => navigateTo('/crystal')}>
			Бланки 10 и 11. Кристалл смысла
		</button>
	{/if}
{/snippet}

<ScreenColumn>
	<p class="m3-meta-text">Неделя {number}. {pathHint(tab)}</p>

	{#key tab}
		<div class="week-panel" in:m3TabSlide={{ direction: tabDirection }}>
			{#if tab === 0}
				{#if reason}
					<div class="m3-outlined-note">{reason}</div>
				{/if}
				{#if canon.lead}
					<div class="m3-accent-callout">
						<span class="m3-accent-callout__bar"></span>
						<span class="m3-accent-callout__text m3-body-large">{canon.lead}</span>
					</div>
				{/if}
				<SectionCard>
					{#each canon.steps as step, idx (idx)}
						<div class="step-row">
							<span class="m3-badge m3-badge--secondary">{idx + 1}</span>
							<p class="m3-body-text step-row__text">{step}</p>
						</div>
					{/each}
				</SectionCard>
				<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={() => selectTab(1)}>
					Дальше: бланк
				</button>
			{:else if tab === 1}
				<SectionCard>
					<p class="m3-body-text">
						Рабочий бланк этой недели. Свои цифры, не пример из главы. После записи откройте расчёт.
					</p>
					{@render blankLinks(true)}
				</SectionCard>
				<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={() => selectTab(2)}>
					Дальше: расчёт
				</button>
			{:else if tab === 2}
				<div class="m3-outlined-note">{canon.calculation}</div>
				<SectionCard tone={liveCalculationTone(journal.ui, number)}>
					<p class="m3-body-text">{liveCalculation(journal.ui, number)}</p>
				</SectionCard>
				<SectionCard>
					<p class="m3-meta-text">Чтобы обновить цифры, вернитесь к рабочему бланку недели.</p>
					{@render blankLinks(false)}
				</SectionCard>
				<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={() => selectTab(3)}>
					Дальше: готовность
				</button>
			{:else if tab === 3}
				<SectionCard>
					{#each canon.readiness as item, idx (idx)}
						<div class="bullet-row">
							<span class="bullet-row__dot" aria-hidden="true">•</span>
							<p class="m3-body-text bullet-row__text">{item}</p>
						</div>
					{/each}
				</SectionCard>

				{#if number === 3}
					{@const evenings = filledEvenings(journal.ui)}
					{@const threshold = journal.ui.cycle?.vacation ? 21 : 14}
					{@const pct = Math.min(100, (evenings / 12) * 100)}
					<SectionCard>
						<SwitchRow
							label="На холтер выпал отпуск"
							checked={journal.ui.cycle?.vacation === true}
							enabled={attempt !== null}
							onCheckedChange={(v) => journal.setVacation(v)}
						/>
						<p class="m3-meta-text">
							Заполненных дней: {evenings}. Порог: {threshold} дней, готовность — 12 из 14 вечеров.
						</p>
						<div class="m3-progress-track" role="progressbar" aria-valuenow={evenings} aria-valuemax={12}>
							<div class="m3-progress-fill" style:width={`${pct}%`}></div>
						</div>
					</SectionCard>
				{/if}

				{#if number === 5}
					{@const days = loggedHourDays(journal.ui)}
					{@const pct = Math.min(100, (days / 14) * 100)}
					<SectionCard>
						<p class="m3-meta-text">Дней с записанными часами: {days} из 14.</p>
						<div class="m3-progress-track" role="progressbar" aria-valuenow={days} aria-valuemax={14}>
							<div class="m3-progress-fill" style:width={`${pct}%`}></div>
						</div>
					</SectionCard>
				{/if}

				{#if !ready}
					<SectionCard tone="error">
						<p class="m3-body-text">{markerBlocked(journal.ui, number)}</p>
					</SectionCard>
				{/if}

				{#if attempt !== null}
					<SectionCard>
						<button
							type="button"
							class="m3-btn m3-btn--tonal m3-btn--full"
							disabled={!ready || attempt.markerConfirmed}
							onclick={() => attempt.id !== undefined && journal.confirmMarker(attempt.id)}
						>
							{attempt.markerConfirmed ? 'Маркер подтверждён' : 'Маркер готовности есть'}
						</button>
						<button
							type="button"
							class={['m3-btn', 'm3-btn--full', attempt.markerConfirmed ? 'm3-btn--filled' : 'm3-btn--tonal']}
							onclick={() => selectTab(4)}
						>
							Дальше: калибровка
						</button>
						<button
							type="button"
							class="m3-btn m3-btn--outlined m3-btn--full"
							onclick={() => journal.repeatWeek(attempt)}
						>
							Повторить
						</button>
						<p class="m3-meta-text">Повторить неделю — это штатный режим.</p>
					</SectionCard>
				{/if}
			{:else}
				<p class="m3-meta-text">Заполнено ответов: {filledCount} из 3.</p>
				{#each canon.calibration as question, idx (idx)}
					<SectionCard>
						<h3 class="m3-title-medium">{idx + 1}. {question}</h3>
						<Field
							label={`Ответ ${idx + 1}`}
							value={answers[idx] ?? ''}
							onValue={(t) => updateAnswer(idx as 0 | 1 | 2, t)}
							multiline
							disabled={attempt === null}
						/>
					</SectionCard>
				{/each}

				{#if attempt !== null}
					<SectionCard>
						{#if !attempt.markerConfirmed}
							<p class="m3-meta-text">Маркер готовности ещё не подтверждён.</p>
							<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={() => selectTab(3)}>
								Перейти к готовности
							</button>
						{/if}
						{#if filledCount < 3}
							<p class="m3-meta-text">
								Для перехода дальше нужны все три письменных ответа ({filledCount} из 3).
							</p>
						{/if}
						<button
							type="button"
							class="m3-btn m3-btn--filled m3-btn--full"
							disabled={!attempt.markerConfirmed || filledCount < 3}
							onclick={() => journal.advance(attempt, answers)}
						>
							Дальше по маршруту
						</button>
					</SectionCard>
				{/if}
			{/if}
		</div>
	{/key}
</ScreenColumn>

<style>
	.week-tabs {
		display: flex;
		overflow-x: auto;
		scrollbar-width: none;
		border-bottom: 1px solid var(--md-sys-color-outline-variant);
		background-color: var(--md-sys-color-surface);
		padding: 0 var(--mibt-space-sm);
		position: sticky;
		top: 64px;
		z-index: 15;
	}

	.week-tabs::-webkit-scrollbar {
		display: none;
	}

	.week-tabs__track {
		position: relative;
		display: flex;
		min-width: max-content;
	}

	.week-tab {
		position: relative;
		flex-shrink: 0;
		min-height: 48px;
		padding: 0 var(--mibt-space-sm);
		border: none;
		background: transparent;
		color: var(--md-sys-color-on-surface-variant);
		font-size: 0.875rem;
		font-weight: 500;
		cursor: pointer;
		transition: color var(--md-sys-motion-spring-fast-effects-duration)
			var(--md-sys-motion-spring-fast-effects);
	}

	.week-tab--active {
		color: var(--md-sys-color-primary);
		font-weight: 600;
	}

	.week-tabs__indicator {
		position: absolute;
		left: 0;
		bottom: 0;
		height: 3px;
		border-radius: 3px 3px 0 0;
		background-color: var(--md-sys-color-primary);
		pointer-events: none;
	}

	.week-tabs__indicator--animated {
		transition:
			transform var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial),
			width var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial);
	}

	.week-panel {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-sm-compact);
		width: 100%;
	}

	.step-row,
	.bullet-row {
		display: flex;
		align-items: flex-start;
		gap: var(--mibt-space-sm-compact);
	}

	.bullet-row {
		gap: var(--mibt-space-xs);
	}

	.bullet-row__dot {
		color: var(--md-sys-color-primary);
		font-weight: 700;
	}

	.step-row__text,
	.bullet-row__text {
		flex: 1;
	}
</style>
