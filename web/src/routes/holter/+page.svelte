<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { BlankCanon } from '#lib/content/blanks.ts';
	import type { SpendEntryEntity } from '#lib/data/entities.ts';
	import type { CurrencyChoice } from '#lib/domain/currency.ts';
	import { etaBand, etaBandLabel } from '#lib/domain/formulas.ts';
	import {
		addIsoDays,
		epochMillisToIsoDate,
		formatIsoDateDot,
		holterWeeks,
		type HolterDayFigures
	} from '#lib/domain/holter.ts';
	import { formatMoney, formatRatio, parseMoney } from '#lib/domain/money.ts';
	import { journal } from '#lib/state/journal.svelte.ts';
	import ColumnCard from '#lib/ui/components/ColumnCard.svelte';
	import EntryList, { type EntryLine } from '#lib/ui/components/EntryList.svelte';
	import Field from '#lib/ui/components/Field.svelte';
	import MetricCard from '#lib/ui/components/MetricCard.svelte';
	import NoCycleNotice from '#lib/ui/components/NoCycleNotice.svelte';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';
	import SpendForm from '#lib/ui/components/SpendForm.svelte';
	import SymbolIcon from '#lib/ui/icons/SymbolIcon.svelte';
	import { currentEta, etaTone } from '#lib/ui/screens/liveCalculations.ts';

	const blank = BlankCanon.holter;
	const TIMER_SECONDS = 240;

	let left = $state(TIMER_SECONDS);
	let cleanSheetAmount = $state('');

	// Timestamp-driven 4-minute non-blocking timer
	$effect(() => {
		const endAt = Date.now() + TIMER_SECONDS * 1000;
		const timer = setInterval(() => {
			const remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
			left = remaining;
			if (remaining === 0) clearInterval(timer);
		}, 500);
		return () => clearInterval(timer);
	});

	let currency = $derived(journal.currency);
	let ratio = $derived(currentEta(journal.ui));
	let obz = $derived(
		journal.ui.spends.reduce((acc, s) => (s.node === 'OBZ' ? acc + s.amountKopecks : acc), 0n)
	);

	let missed = $derived.by(() => {
		if (journal.ui.spends.length === 0) return 0;
		const days = new Set(journal.ui.spends.map((s) => epochMillisToIsoDate(s.atMillis)));
		const today = epochMillisToIsoDate(Date.now());
		let min = today;
		for (const d of days) {
			if (d < min) min = d;
		}
		let cursor = min;
		let count = 0;
		while (cursor < today) {
			if (!days.has(cursor)) count += 1;
			cursor = addIsoDays(cursor, 1);
		}
		return count;
	});

	let weeks = $derived(
		holterWeeks({
			movements: journal.ui.spends.map((s) => ({
				atMillis: s.atMillis,
				node: s.node,
				amountKopecks: s.amountKopecks
			})),
			mirrors: journal.ui.bills.map((b) => ({
				openedAtMillis: b.openedAt,
				amountKopecks: b.amountKopecks
			})),
			today: epochMillisToIsoDate(Date.now()),
			dayLabels: blank.rowLabels.slice(0, -1),
			totalLabel: blank.rowLabels[blank.rowLabels.length - 1]
		})
	);

	function moneyOrDash(minor: bigint, cur: CurrencyChoice): string {
		return minor === 0n ? '—' : formatMoney(minor, cur);
	}

	function incomeAndObligations(income: bigint, obligations: bigint, cur: CurrencyChoice): string {
		if (income === 0n && obligations === 0n) return '—';
		if (obligations === 0n) return formatMoney(income, cur);
		if (income === 0n) return `Обз ${formatMoney(obligations, cur)}`;
		return `${formatMoney(income, cur)}; Обз ${formatMoney(obligations, cur)}`;
	}

	function holterCells(day: HolterDayFigures, cur: CurrencyChoice): string[] {
		return [
			day.date ? formatIsoDateDot(day.date) : '—',
			incomeAndObligations(day.incomeKopecks, day.obligationsKopecks, cur),
			moneyOrDash(day.supportKopecks, cur),
			moneyOrDash(day.toolKopecks, cur),
			moneyOrDash(day.growthKopecks, cur),
			moneyOrDash(day.noiseKopecks, cur),
			moneyOrDash(day.doubleTariffKopecks, cur),
			day.etaRatio !== null ? formatRatio(day.etaRatio) : '—'
		];
	}

	function formatEntryTime(millis: number): string {
		const d = new Date(millis);
		const pad = (n: number) => String(n).padStart(2, '0');
		return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
	}

	function spendNodeLabel(node: string): string {
		switch (node) {
			case 'U1':
				return 'U₁ Опора';
			case 'U2':
				return 'U₂ Инструмент';
			case 'U3':
				return 'U₃ Рост';
			case 'U4':
				return 'U₄ Шум';
			case 'OBZ':
				return 'Обз';
			case 'INCOME':
				return 'Доход';
			default:
				return node;
		}
	}

	let spendEntries = $derived<EntryLine[]>(
		journal.ui.spends
			.filter((s): s is SpendEntryEntity & { id: number } => s.id !== undefined)
			.map((s) => ({
				id: s.id,
				cells: [
					formatEntryTime(s.atMillis),
					spendNodeLabel(s.node),
					formatMoney(s.amountKopecks, currency),
					s.note.trim() || '—'
				]
			}))
	);

	let parsedCleanSheet = $derived(parseMoney(cleanSheetAmount, currency));

	async function submitCleanSheet() {
		if (parsedCleanSheet === null) return;
		await journal.saveSpend('U4', parsedCleanSheet, 'Чистый лист', true, false);
		cleanSheetAmount = '';
	}

	let timerBadge = $derived(
		`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
	);
	let timerPct = $derived(((TIMER_SECONDS - left) / TIMER_SECONDS) * 100);
</script>

{#if journal.ui.cycle === null}
	<NoCycleNotice />
{:else}
	<ScreenColumn>
		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">{blank.title}</h2>
		</div>

		{#each blank.notes as note, idx (idx)}
			<div class="m3-outlined-note">{note}</div>
		{/each}

		<MetricCard
			value={ratio !== null ? formatRatio(ratio) : '—'}
			caption="Индекс η"
			status={ratio === null
				? 'Появится после первой траты вне обязательств.'
				: `${etaBandLabel(etaBand(ratio))}. Обязательства ${formatMoney(obz, currency)} в формулу не входят.`}
			tone={ratio !== null ? etaTone(etaBand(ratio)) : 'surface'}
		/>

		<SectionCard>
			<div class="timer-head">
				<span class="m3-title-medium">Разметка дня (4 минуты)</span>
				<span class="m3-badge m3-badge--secondary">{timerBadge}</span>
			</div>
			<div
				class="m3-progress-track"
				role="progressbar"
				aria-label={`Таймер разметки дня, осталось ${Math.floor(left / 60)} мин ${left % 60} сек`}
				aria-valuenow={TIMER_SECONDS - left}
				aria-valuemax={TIMER_SECONDS}
			>
				<div class="m3-progress-fill" style:width={`${timerPct}%`}></div>
			</div>
			<p class="m3-meta-text">Таймер не закрывает запись.</p>
		</SectionCard>

		{#if missed > 0}
			<SectionCard tone="tertiary">
				<p class="m3-meta-text">Пропущено дней: {missed}.</p>
				<Field
					label="Забытая разница"
					value={cleanSheetAmount}
					onValue={(v) => (cleanSheetAmount = v)}
					number
					suffix={currency.symbol}
				/>
				<button
					type="button"
					class="m3-btn m3-btn--tonal m3-btn--full"
					disabled={parsedCleanSheet === null}
					onclick={submitCleanSheet}
				>
					Закрыть пропуск одной строкой
				</button>
			</SectionCard>
		{/if}

		<SectionCard>
			<SpendForm cleanSheet={false} title="Трата дня" />
		</SectionCard>

		{#if journal.ui.bills.length > 0}
			<div class="m3-section-header">
				<h2 class="m3-title-large-emphasized">Зеркальные счета</h2>
			</div>
			<div class="m3-segmented-group">
				{#each journal.ui.bills as bill (bill.id ?? bill.openedAt)}
					{@const settled = bill.settledAt !== null}
					<div class="m3-segmented-item">
						<div class="m3-list-row">
							{#if settled}
								<span style:color="var(--md-sys-color-primary)" style:display="inline-flex">
									<SymbolIcon name="CheckCircleFilled" />
								</span>
							{/if}
							<div class="m3-list-row__body">
								<span class="m3-title-medium">{formatMoney(bill.amountKopecks, currency)}</span>
								<span class="m3-meta-text">
									{settled ? 'Перевод сделан' : 'К переводу в Рост'}
								</span>
							</div>
							{#if !settled}
								<button
									type="button"
									class="m3-btn m3-btn--tonal"
									onclick={() => journal.settleBill(bill)}
								>
									Сделан
								</button>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		{/if}

		{#each weeks as week, wIdx (wIdx)}
			{#if weeks.length > 1 && week.days[0]?.date && week.days[week.days.length - 1]?.date}
				<div class="m3-section-header">
					<h2 class="m3-title-large-emphasized">
						{formatIsoDateDot(week.days[0].date)} — {formatIsoDateDot(
							week.days[week.days.length - 1].date!
						)}
					</h2>
				</div>
			{/if}
			{#each week.days as day (day.date ?? day.label)}
				<ColumnCard title={day.label} columns={blank.columns} cells={holterCells(day, currency)} />
			{/each}
			<ColumnCard
				title={week.total.label}
				columns={blank.columns}
				cells={holterCells(week.total, currency)}
			/>
		{/each}

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Записи трат</h2>
		</div>
		<EntryList
			columns={['Дата', 'Узел', 'Сумма', 'Заметка']}
			entries={spendEntries}
			onDelete={(id) => journal.deleteSpend(id)}
		/>
	</ScreenColumn>
{/if}

<style>
	.timer-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--mibt-space-xs);
	}
</style>
