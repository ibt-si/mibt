<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { BlankCanon } from '#lib/content/blanks.ts';
	import type { PhaseDiaryEntryEntity } from '#lib/data/entities.ts';
	import type { CurrencyChoice } from '#lib/domain/currency.ts';
	import { formatMoney, parseMoney } from '#lib/domain/money.ts';
	import { journal } from '#lib/state/journal.svelte.ts';
	import EntryList, { type EntryLine } from '#lib/ui/components/EntryList.svelte';
	import ExampleRows from '#lib/ui/components/ExampleRows.svelte';
	import Field from '#lib/ui/components/Field.svelte';
	import NoCycleNotice from '#lib/ui/components/NoCycleNotice.svelte';
	import ReferenceTable from '#lib/ui/components/ReferenceTable.svelte';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';
	import { impulseShareLine } from '#lib/ui/screens/liveCalculations.ts';

	const blank = BlankCanon.phaseDiary;

	let amount = $state('');
	let context = $state('');
	let body = $state('');
	let fact = $state('');

	let currency = $derived(journal.currency);
	let shareLine = $derived(
		impulseShareLine(
			journal.ui.diary.length,
			journal.ui.diary.filter((d) => d.impulse === 'EMPTY').length
		)
	);

	function formatEntryTime(millis: number): string {
		const d = new Date(millis);
		const pad = (n: number) => String(n).padStart(2, '0');
		return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
	}

	function withAmount(text: string, minor: bigint | null, cur: CurrencyChoice): string {
		const parts = [text.trim(), minor !== null ? formatMoney(minor, cur) : ''].filter(
			(s) => s.length > 0
		);
		return parts.length > 0 ? parts.join(', ') : '—';
	}

	function diaryCells(entry: PhaseDiaryEntryEntity, cur: CurrencyChoice): string[] {
		return [
			formatEntryTime(entry.atMillis),
			withAmount(entry.context, entry.amountKopecks, cur),
			entry.bodyMarker.trim() || '—',
			entry.impulse === 'EMPTY' ? 'П' : entry.impulse === 'FULL' ? 'Н' : entry.impulse,
			entry.fact.trim() || '—'
		];
	}

	let entries = $derived<EntryLine[]>(
		journal.ui.diary
			.filter((d): d is PhaseDiaryEntryEntity & { id: number } => d.id !== undefined)
			.map((d) => ({ id: d.id, cells: diaryCells(d, currency) }))
	);

	async function submit(impulse: 'EMPTY' | 'FULL') {
		await journal.saveDiary(parseMoney(amount, currency), context, body, impulse, fact);
		amount = '';
		context = '';
		body = '';
		fact = '';
	}
</script>

{#if journal.ui.cycle === null}
	<NoCycleNotice />
{:else}
	<ScreenColumn>
		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">{blank.title}</h2>
		</div>
		<div class="m3-outlined-note">
			Время запишется в момент выбора. Минута тишины здесь не нужна.
		</div>
		<SectionCard>
			<Field
				label="Сумма"
				value={amount}
				onValue={(v) => (amount = v)}
				number
				suffix={currency.symbol}
			/>
			<Field label="Контекст" value={context} onValue={(v) => (context = v)} />
			<Field label="Телесный маркер" value={body} onValue={(v) => (body = v)} />
			<Field label="Факт без оценки" value={fact} onValue={(v) => (fact = v)} multiline />
			<div class="m3-action-group">
				<button type="button" class="m3-btn m3-btn--filled" onclick={() => submit('EMPTY')}>
					Из пустоты
				</button>
				<button type="button" class="m3-btn m3-btn--tonal" onclick={() => submit('FULL')}>
					Из наполненности
				</button>
			</div>
		</SectionCard>

		{#each blank.referenceTables as table, idx (idx)}
			<ReferenceTable {table} />
		{/each}

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">{blank.entriesTitle}</h2>
		</div>
		<ExampleRows columns={blank.columns} examples={blank.examples} />
		{#if shareLine}
			<p class="m3-meta-text">{shareLine}</p>
		{/if}
		<EntryList
			columns={blank.columns}
			{entries}
			onDelete={(id) => journal.deleteDiary(id)}
		/>
	</ScreenColumn>
{/if}
