<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { BlankCanon } from '#lib/content/blanks.ts';
	import type { IncomeSourceEntity } from '#lib/data/entities.ts';
	import { decimalInput, minorInput, parseDecimal } from '#lib/data/formDrafts.ts';
	import type { CurrencyChoice } from '#lib/domain/currency.ts';
	import { fiZone, fiZoneLabel } from '#lib/domain/formulas.ts';
	import {
		formatHours,
		formatIndex,
		formatMoney,
		formatPerHour,
		formatPoints,
		parseMoney
	} from '#lib/domain/money.ts';
	import {
		sourceIndex,
		sourceRate,
		sourceTotals,
		withDecision,
		type SourceInput
	} from '#lib/domain/sheets.ts';
	import { journal } from '#lib/state/journal.svelte.ts';
	import ColumnCard from '#lib/ui/components/ColumnCard.svelte';
	import EntryList, { type EntryLine } from '#lib/ui/components/EntryList.svelte';
	import Field from '#lib/ui/components/Field.svelte';
	import NoCycleNotice from '#lib/ui/components/NoCycleNotice.svelte';
	import ScaleSlider from '#lib/ui/components/ScaleSlider.svelte';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';

	const blank = BlankCanon.sources;

	let name = $state('');
	let income = $state('');
	let noise = $state('');
	let contract = $state('');
	let friction = $state('');
	let dShare = $state('');
	let hShare = $state('');
	let score = $state(5);
	let decision = $state('');
	let editingId = $state<number | null>(null);

	let cycleId = $derived(journal.ui.cycle?.id ?? null);
	let currency = $derived(journal.currency);

	function clearForm() {
		editingId = null;
		name = '';
		income = '';
		noise = '';
		contract = '';
		friction = '';
		dShare = '';
		hShare = '';
		score = 5;
		decision = '';
	}

	function toInput(s: IncomeSourceEntity): SourceInput {
		return {
			netIncomeKopecks: s.netIncomeKopecks,
			compensatoryNoiseKopecks: s.compensatoryNoiseKopecks,
			contractHours: s.contractHours,
			frictionHours: s.frictionHours,
			incomeShare: s.incomeShare,
			hoursShare: s.hoursShare,
			frictionScore: s.frictionScore
		};
	}

	function hoursAndShare(hours: number, share: number): string {
		return `${formatHours(hours)} ч, ${formatPoints(share)}`;
	}

	function printedShare(points: number, printedHundred: string): string {
		const actual = formatPoints(points);
		return actual === printedHundred ? printedHundred : actual;
	}

	function sourceCells(
		index: number,
		row: SourceInput,
		rowName: string,
		rowDecision: string,
		cur: CurrencyChoice
	): string[] {
		const idxVal = sourceIndex(row);
		const zone = idxVal !== null ? fiZoneLabel(fiZone(idxVal)) : '—';
		const rate = sourceRate(row);
		return [
			String(index + 1),
			rowName.trim() || '—',
			formatMoney(row.netIncomeKopecks, cur),
			formatPoints(row.incomeShare),
			hoursAndShare(row.contractHours + row.frictionHours, row.hoursShare),
			rate !== null ? formatPerHour(rate, cur) : '—',
			String(row.frictionScore),
			idxVal !== null ? formatIndex(idxVal) : '—',
			withDecision(zone, rowDecision)
		];
	}

	function sourceTotalCells(rows: SourceInput[], cur: CurrencyChoice): string[] {
		const total = sourceTotals(rows);
		return [
			blank.totalLabels[0],
			'—',
			formatMoney(total.netIncomeKopecks, cur),
			printedShare(total.incomeShare, blank.totalLabels[1]),
			hoursAndShare(total.hours, total.hoursShare),
			total.averageRateKopecks !== null
				? `${blank.totalLabels[2]} ${formatPerHour(total.averageRateKopecks, cur)}`
				: `${blank.totalLabels[2]} —`,
			'—',
			`${blank.totalLabels[3]} ${total.rowsAtLeastTwo}`,
			'—'
		];
	}

	let rows = $derived(journal.ui.sources.map(toInput));
	let entries = $derived<EntryLine[]>(
		journal.ui.sources
			.filter((s): s is IncomeSourceEntity & { id: number } => s.id !== undefined)
			.map((s, idx) => ({
				id: s.id,
				cells: sourceCells(idx, toInput(s), s.name, s.decision, currency)
			}))
	);

	async function save() {
		if (cycleId === null) return;
		await journal.saveSource({
			id: editingId ?? undefined,
			cycleId,
			name: name.trim() || 'Источник',
			netIncomeKopecks: parseMoney(income, currency) ?? 0n,
			compensatoryNoiseKopecks: parseMoney(noise, currency) ?? 0n,
			contractHours: parseDecimal(contract) ?? 0.0,
			frictionHours: parseDecimal(friction) ?? 0.0,
			incomeShare: parseDecimal(dShare) ?? 0.0,
			hoursShare: parseDecimal(hShare) ?? 0.0,
			frictionScore: score,
			decision: decision.trim()
		});
		clearForm();
	}

	function startEdit(id: number) {
		const source = journal.ui.sources.find((s) => s.id === id);
		if (!source) return;
		editingId = id;
		name = source.name;
		income = minorInput(source.netIncomeKopecks, currency);
		noise = minorInput(source.compensatoryNoiseKopecks, currency);
		contract = decimalInput(source.contractHours);
		friction = decimalInput(source.frictionHours);
		dShare = decimalInput(source.incomeShare);
		hShare = decimalInput(source.hoursShare);
		score = source.frictionScore;
		decision = source.decision;
	}
</script>

{#if cycleId === null}
	<NoCycleNotice />
{:else}
	<ScreenColumn>
		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">{blank.title}</h2>
		</div>
		{#each blank.notes as note, idx (idx)}
			<div class="m3-outlined-note">{note}</div>
		{/each}

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">
				{editingId === null ? 'Новый источник' : 'Источник'}
			</h2>
		</div>
		<SectionCard>
			<Field label="Источник" value={name} onValue={(v) => (name = v)} />
			<Field
				label="Чистый доход"
				value={income}
				onValue={(v) => (income = v)}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Компенсаторный Шум"
				value={noise}
				onValue={(v) => (noise = v)}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Часы по договору"
				value={contract}
				onValue={(v) => (contract = v)}
				number
				suffix="ч"
			/>
			<Field
				label="Часы трения"
				value={friction}
				onValue={(v) => (friction = v)}
				number
				suffix="ч"
			/>
			<Field
				label="Dᵢ, доля дохода"
				value={dShare}
				onValue={(v) => (dShare = v)}
				number
				suffix="%"
			/>
			<Field
				label="hᵢ, доля часов"
				value={hShare}
				onValue={(v) => (hShare = v)}
				number
				suffix="%"
			/>
			<ScaleSlider label="Rᵢ, сопротивление" value={score} onValueChange={(v) => (score = v)} />
			<Field label="Решение" value={decision} onValue={(v) => (decision = v)} multiline />
			<button type="button" class="m3-btn m3-btn--filled m3-btn--full" onclick={save}>
				{editingId === null ? 'Добавить источник' : 'Сохранить'}
			</button>
			{#if editingId !== null}
				<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={clearForm}>
					Отмена
				</button>
			{/if}
		</SectionCard>

		<EntryList
			columns={blank.columns}
			{entries}
			onDelete={(id) => journal.deleteSource(id)}
			onEdit={startEdit}
		/>

		{#if rows.length > 0}
			<ColumnCard
				title={blank.rowLabels[0]}
				columns={blank.columns}
				cells={sourceTotalCells(rows, currency)}
			/>
		{/if}
	</ScreenColumn>
{/if}
