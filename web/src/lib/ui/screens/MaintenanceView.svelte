<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { JournalCanon } from '../../content/journalCanon';
	import { markerNeedsRepair } from '../../data/entities';
	import { epochMillisToIsoDate, formatIsoDateDot } from '../../domain/holter';
	import { repairWeekForMarker } from '../../domain/routePlanner';
	import { journal } from '../../state/journal.svelte';
	import CurrencyEditor from '../components/CurrencyEditor.svelte';
	import Field from '../components/Field.svelte';
	import ReminderEditor from '../components/ReminderEditor.svelte';
	import ScreenColumn from '../components/ScreenColumn.svelte';
	import SectionCard from '../components/SectionCard.svelte';
	import SymbolIcon from '../icons/SymbolIcon.svelte';
	import { m3Expand } from '../motion/transitions';
	import { navigateTo } from '../navigation';

	const HISTORY_LIMIT = 10;

	let note = $state('');
	let expandedRhythm = $state<string | null>(null);
	let now = $derived.by(() => {
		void journal.ui;
		return Date.now();
	});

	function formatDate(millis: number): string {
		return formatIsoDateDot(epochMillisToIsoDate(millis));
	}
</script>

<ScreenColumn>
	<div class="m3-section-header">
		<h2 class="m3-title-large-emphasized">Четыре ритма</h2>
	</div>

	<Field label="Заметка к отметке ритма" value={note} onValue={(v) => (note = v)} multiline />

	<div class="m3-segmented-group">
		{#each JournalCanon.rhythms as [rhythm, label] (rhythm)}
			{@const history = journal.ui.maintenance.filter((m) => m.rhythm === rhythm)}
			{@const last = history[0] ?? null}
			{@const expanded = expandedRhythm === rhythm}
			<div class="m3-segmented-item">
				<div class="m3-list-row">
					<div class="m3-list-row__body">
						<div class="m3-body-large">{label}</div>
						<div class="m3-meta-text">
							{#if !last}
								Записей пока нет
							{:else}
								Последняя отметка: {formatDate(last.atMillis)}{last.note.trim() ? `\n${last.note}` : ''}
							{/if}
						</div>
					</div>
					<div class="rhythm-trailing">
						<button
							type="button"
							class="m3-icon-btn"
							aria-label={expanded ? 'Свернуть историю' : 'История отметок'}
							aria-expanded={expanded}
							onclick={() => (expandedRhythm = expanded ? null : rhythm)}
						>
							<span class={['chevron', expanded && 'chevron--open']}>
								<SymbolIcon name="ExpandMore" />
							</span>
						</button>
						<button
							type="button"
							class="m3-btn m3-btn--tonal"
							disabled={journal.ui.cycle === null}
							onclick={() => journal.logMaintenance(rhythm, note)}
						>
							Отметить
						</button>
					</div>
				</div>

				{#if expanded}
					<div class="rhythm-history" transition:m3Expand>
						{#if history.length === 0}
							<p class="m3-meta-text">Записей пока нет.</p>
						{:else}
							{#each history.slice(0, HISTORY_LIMIT) as entry (entry.id ?? entry.atMillis)}
								<div class="rhythm-history__entry">
									<span class="m3-meta-text">{formatDate(entry.atMillis)}</span>
									<span class="m3-body-medium">{entry.note.trim() || 'Без заметки'}</span>
								</div>
							{/each}
							{#if history.length > HISTORY_LIMIT}
								<p class="m3-meta-text">Показаны последние {HISTORY_LIMIT} отметок.</p>
							{/if}
						{/if}
					</div>
				{/if}
			</div>
		{/each}
	</div>

	<div class="m3-section-header">
		<h2 class="m3-title-large-emphasized">Пять маркеров</h2>
	</div>

	<div class="m3-segmented-group">
		{#each JournalCanon.markers as label, idx (idx)}
			{@const marker = idx + 1}
			{@const last = journal.ui.markers.find((m) => m.marker === marker && m.marked) ?? null}
			{@const needsRepair = markerNeedsRepair(journal.ui, marker, now)}
			{@const repairWeek = repairWeekForMarker(marker)}
			<div class={['m3-segmented-item', needsRepair && 'm3-segmented-item--error']}>
				<div class="m3-list-row">
					<span
						class={[
							'marker-icon',
							needsRepair ? 'marker-icon--error' : last ? 'marker-icon--done' : 'marker-icon--idle'
						]}
					>
						<SymbolIcon name={last ? 'CheckCircleFilled' : 'RadioButtonUnchecked'} />
					</span>
					<div class="m3-list-row__body">
						<div class="m3-body-large">{label}</div>
						<div class="m3-meta-text">
							{last ? `Отмечен ${formatDate(last.atMillis)}` : 'Не отмечен'}
						</div>
						{#if needsRepair}
							<div class="m3-body-medium">
								Не отмечен дольше двух недель. Адрес ремонта — неделя {repairWeek}.
							</div>
							<div style:padding-top="var(--mibt-space-xs)">
								<button
									type="button"
									class="m3-btn m3-btn--tonal"
									onclick={() => navigateTo(`/week/${repairWeek}`)}
								>
									Открыть неделю {repairWeek}
								</button>
							</div>
						{/if}
					</div>
					<button
						type="button"
						class="m3-btn m3-btn--tonal"
						disabled={journal.ui.cycle === null}
						onclick={() => journal.setMarker(marker, true)}
					>
						{last ? 'Обновить' : 'Отметить'}
					</button>
				</div>
			</div>
		{/each}
	</div>

	<div class="m3-section-header">
		<h2 class="m3-title-large-emphasized">Три бесшумных напоминания</h2>
	</div>
	<SectionCard>
		<ReminderEditor showHeader={false} />
	</SectionCard>

	<div class="m3-section-header">
		<h2 class="m3-title-large-emphasized">Инструменты журнала</h2>
	</div>
	<SectionCard>
		<CurrencyEditor />
	</SectionCard>
	<SectionCard>
		<button
			type="button"
			class="m3-btn m3-btn--tonal m3-btn--full"
			onclick={() => navigateTo('/export')}
		>
			Экспорт в Markdown
		</button>
		<button
			type="button"
			class="m3-btn m3-btn--outlined m3-btn--full"
			onclick={() => navigateTo('/intake')}
		>
			Пройти тест заново
		</button>
	</SectionCard>
</ScreenColumn>

<style>
	.rhythm-trailing {
		display: flex;
		align-items: center;
		gap: var(--mibt-space-xxs);
		flex-shrink: 0;
	}

	.chevron {
		display: inline-flex;
		transition: transform var(--md-sys-motion-spring-fast-spatial-duration)
			var(--md-sys-motion-spring-fast-spatial);
	}

	.chevron--open {
		transform: rotate(180deg);
	}

	.rhythm-history {
		padding: var(--mibt-space-xs) var(--mibt-space-sm) var(--mibt-space-sm);
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-xs);
		border-top: 1px solid var(--md-sys-color-outline-variant);
	}

	.rhythm-history__entry {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-xxs);
	}

	.marker-icon {
		display: inline-flex;
		flex-shrink: 0;
	}

	.marker-icon--done {
		color: var(--md-sys-color-primary);
	}

	.marker-icon--idle {
		color: var(--md-sys-color-outline);
	}

	.marker-icon--error {
		color: var(--md-sys-color-on-error-container);
	}
</style>
