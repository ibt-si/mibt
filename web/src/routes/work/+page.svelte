<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { BlankCanon } from '#lib/content/blanks.ts';
	import type { HourLogEntity, WorkItemEntity } from '#lib/data/entities.ts';
	import { decimalInput, parseDecimal } from '#lib/data/formDrafts.ts';
	import { quadrant, quadrantLabel } from '#lib/domain/formulas.ts';
	import { epochMillisToIsoDate, formatIsoDateDot } from '#lib/domain/holter.ts';
	import { formatHours, formatIndex, formatPoints, formatYield } from '#lib/domain/money.ts';
	import {
		withDecision,
		workIndex,
		workTotals,
		workYieldRatio,
		type WorkInput
	} from '#lib/domain/sheets.ts';
	import { journal } from '#lib/state/journal.svelte.ts';
	import ChoiceGroup from '#lib/ui/components/ChoiceGroup.svelte';
	import ColumnCard from '#lib/ui/components/ColumnCard.svelte';
	import DatePickerField from '#lib/ui/components/DatePickerField.svelte';
	import EntryList, { type EntryLine } from '#lib/ui/components/EntryList.svelte';
	import Field from '#lib/ui/components/Field.svelte';
	import NoCycleNotice from '#lib/ui/components/NoCycleNotice.svelte';
	import ReferenceTable from '#lib/ui/components/ReferenceTable.svelte';
	import ScaleSlider from '#lib/ui/components/ScaleSlider.svelte';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';

	const blank = BlankCanon.work;

	let name = $state('');
	let result = $state('');
	let hours = $state('');
	let share = $state('');
	let score = $state(5);
	let mark = $state('FRICTION');
	let decision = $state('');
	let editingId = $state<number | null>(null);

	let day = $state(epochMillisToIsoDate(Date.now()));
	let dayHours = $state('');

	let cycleId = $derived(journal.ui.cycle?.id ?? null);
	let uniqueHourDays = $derived(new Set(journal.ui.hours.map((h) => h.day)).size);
	let parsedDayHours = $derived(parseDecimal(dayHours));

	function clearForm() {
		editingId = null;
		name = '';
		result = '';
		hours = '';
		share = '';
		score = 5;
		mark = 'FRICTION';
		decision = '';
	}

	function toInput(item: WorkItemEntity): WorkInput {
		return {
			resultShare: item.resultShare,
			hours: item.hours,
			hoursShare: item.hoursShare,
			frictionScore: item.frictionScore
		};
	}

	function markLabel(m: string): string {
		if (m === 'CREATE') return 'Созидание';
		if (m === 'FRICTION') return 'Трение';
		return m;
	}

	function hoursAndShare(h: number, sh: number): string {
		return `${formatHours(h)} ч, ${formatPoints(sh)}`;
	}

	function printedShare(points: number, printedHundred: string): string {
		const actual = formatPoints(points);
		return actual === printedHundred ? printedHundred : actual;
	}

	function workCells(
		item: WorkInput,
		itemName: string,
		itemMark: string,
		itemDecision: string
	): string[] {
		const yieldRatio = workYieldRatio(item);
		const idx = workIndex(item);
		const place = quadrant(yieldRatio, item.frictionScore, idx);
		return [
			itemName.trim() || '—',
			formatPoints(item.resultShare),
			hoursAndShare(item.hours, item.hoursShare),
			String(item.frictionScore),
			formatYield(yieldRatio),
			formatIndex(idx),
			markLabel(itemMark),
			withDecision(quadrantLabel(place), itemDecision)
		];
	}

	function workTotalCells(rows: WorkInput[]): string[] {
		const total = workTotals(rows);
		return [
			blank.totalLabels[0],
			printedShare(total.resultShare, blank.totalLabels[1]),
			hoursAndShare(total.hours, total.hoursShare),
			'—',
			'—',
			'—',
			'—',
			'—'
		];
	}

	function hourColumns(entry: HourLogEntity): string[] {
		return entry.note.trim() ? ['Часы за день', 'Заметка'] : ['Часы за день'];
	}

	function hourCells(entry: HourLogEntity): string[] {
		return entry.note.trim()
			? [`${formatHours(entry.hours)} ч`, entry.note]
			: [`${formatHours(entry.hours)} ч`];
	}

	let rows = $derived(journal.ui.work.map(toInput));
	let entries = $derived<EntryLine[]>(
		journal.ui.work
			.filter((w): w is WorkItemEntity & { id: number } => w.id !== undefined)
			.map((w) => ({
				id: w.id,
				cells: workCells(toInput(w), w.name, w.mark, w.decision)
			}))
	);

	async function saveHours() {
		if (parsedDayHours === null) return;
		await journal.saveHour(day, parsedDayHours, '');
		dayHours = '';
	}

	async function saveWork() {
		if (cycleId === null) return;
		await journal.saveWork({
			id: editingId ?? undefined,
			cycleId,
			name: name.trim() || 'Дело',
			resultShare: parseDecimal(result) ?? 0.0,
			hours: parseDecimal(hours) ?? 0.0,
			hoursShare: parseDecimal(share) ?? 0.0,
			frictionScore: score,
			mark,
			decision: decision.trim()
		});
		clearForm();
	}

	function startEdit(id: number) {
		const item = journal.ui.work.find((w) => w.id === id);
		if (!item) return;
		editingId = id;
		name = item.name;
		result = decimalInput(item.resultShare);
		hours = decimalInput(item.hours);
		share = decimalInput(item.hoursShare);
		score = item.frictionScore;
		mark = item.mark;
		decision = item.decision;
	}
</script>

{#if cycleId === null}
	<NoCycleNotice />
{:else}
	<ScreenColumn>
		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">{blank.title}</h2>
		</div>

		{#each blank.referenceTables as table, idx (idx)}
			<ReferenceTable {table} />
		{/each}

		{#each blank.notes as note, idx (idx)}
			<div class="m3-outlined-note">{note}</div>
		{/each}

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Учёт часов</h2>
			<p class="m3-meta-text">Записано дней с часами: {uniqueHourDays} из 14.</p>
		</div>
		<SectionCard>
			<DatePickerField label="День" isoDate={day} onDateChange={(d) => (day = d)} />
			<Field
				label="Часы за день"
				value={dayHours}
				onValue={(v) => (dayHours = v)}
				number
				suffix="ч"
			/>
			<button
				type="button"
				class="m3-btn m3-btn--filled m3-btn--full"
				disabled={parsedDayHours === null}
				onclick={saveHours}
			>
				Записать часы
			</button>
		</SectionCard>

		{#each journal.ui.hours as entry (entry.id ?? `${entry.day}-${entry.hours}`)}
			<ColumnCard
				title={formatIsoDateDot(entry.day)}
				columns={hourColumns(entry)}
				cells={hourCells(entry)}
			/>
		{/each}

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">
				{editingId === null ? 'Дело' : name.trim() || 'Дело'}
			</h2>
		</div>
		<SectionCard>
			<Field label="Дело" value={name} onValue={(v) => (name = v)} />
			<Field
				label="Dᵢ, доля результата"
				value={result}
				onValue={(v) => (result = v)}
				number
				suffix="%"
			/>
			<Field
				label="Часы в месяц"
				value={hours}
				onValue={(v) => (hours = v)}
				number
				suffix="ч"
			/>
			<Field
				label="hᵢ, доля часов"
				value={share}
				onValue={(v) => (share = v)}
				number
				suffix="%"
			/>
			<ScaleSlider label="Rᵢ, сопротивление" value={score} onValueChange={(v) => (score = v)} />
			<ChoiceGroup
				options={[
					['CREATE', 'Созидание'],
					['FRICTION', 'Трение']
				]}
				selected={mark}
				onSelect={(v) => (mark = v)}
			/>
			<Field label="Решение" value={decision} onValue={(v) => (decision = v)} multiline />
			<button type="button" class="m3-btn m3-btn--filled m3-btn--full" onclick={saveWork}>
				{editingId === null ? 'Добавить дело' : 'Сохранить'}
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
			onDelete={(id) => journal.deleteWork(id)}
			onEdit={startEdit}
		/>

		{#if rows.length > 0}
			<ColumnCard
				title={blank.rowLabels[0]}
				columns={blank.columns}
				cells={workTotalCells(rows)}
			/>
		{/if}
	</ScreenColumn>
{/if}
