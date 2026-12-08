<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { BlankCanon } from '#lib/content/blanks.ts';
	import { JournalCanon, POINT_C } from '#lib/content/journalCanon.ts';
	import type { WellEntryEntity } from '#lib/data/entities.ts';
	import type { CurrencyChoice } from '#lib/domain/currency.ts';
	import { formatMoney, parseMoney } from '#lib/domain/money.ts';
	import { journal } from '#lib/state/journal.svelte.ts';
	import ChoiceChips from '#lib/ui/components/ChoiceChips.svelte';
	import ChoiceGroup from '#lib/ui/components/ChoiceGroup.svelte';
	import EntryList, { type EntryLine } from '#lib/ui/components/EntryList.svelte';
	import ExampleRows from '#lib/ui/components/ExampleRows.svelte';
	import Field from '#lib/ui/components/Field.svelte';
	import NoCycleNotice from '#lib/ui/components/NoCycleNotice.svelte';
	import ReferenceTable from '#lib/ui/components/ReferenceTable.svelte';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';

	const blank = BlankCanon.pointC;

	let situation = $state('');
	let amount = $state('');
	let question = $state('POINT_C');
	let spasm = $state(JournalCanon.spasms[0]);
	let effect = $state('');

	let currency = $derived(journal.currency);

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

	function wellCells(entry: WellEntryEntity, cur: CurrencyChoice): string[] {
		return [
			formatEntryTime(entry.atMillis),
			withAmount(entry.situation, entry.amountKopecks, cur),
			entry.question === 'WELL'
				? 'Колодец'
				: entry.question === 'POINT_C'
					? 'Точка C'
					: entry.question,
			entry.spasm.trim() || '—',
			entry.pauseEffect.trim() || '—'
		];
	}

	let entries = $derived<EntryLine[]>(
		journal.ui.wells
			.filter((w): w is WellEntryEntity & { id: number } => w.id !== undefined)
			.map((w) => ({ id: w.id, cells: wellCells(w, currency) }))
	);

	async function submit() {
		await journal.saveWell(situation, parseMoney(amount, currency), question, spasm, effect);
		situation = '';
		amount = '';
		effect = '';
	}
</script>

{#if journal.ui.cycle === null}
	<NoCycleNotice />
{:else}
	<ScreenColumn>
		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">{blank.title}</h2>
		</div>
		<div class="m3-accent-callout">
			<span class="m3-accent-callout__bar"></span>
			<span class="m3-accent-callout__text m3-title-medium">{POINT_C}</span>
		</div>

		<SectionCard>
			<Field label="Ситуация" value={situation} onValue={(v) => (situation = v)} />
			<Field
				label="Сумма"
				value={amount}
				onValue={(v) => (amount = v)}
				number
				suffix={currency.symbol}
			/>
			<ChoiceGroup
				options={[
					['WELL', 'Колодец'],
					['POINT_C', 'Точка C']
				]}
				selected={question}
				onSelect={(v) => (question = v)}
			/>
			<div class="spasm-group">
				<span class="m3-label-large">Спазм колодца</span>
				<ChoiceChips
					options={JournalCanon.spasms.map((s) => [s, s] as const)}
					selected={spasm}
					onSelect={(v) => (spasm = v)}
				/>
			</div>
			<Field
				label="Что изменила пауза"
				value={effect}
				onValue={(v) => (effect = v)}
				multiline
			/>
			<button type="button" class="m3-btn m3-btn--filled m3-btn--full" onclick={submit}>
				Записать
			</button>
		</SectionCard>

		{#each blank.referenceTables as table, idx (idx)}
			<ReferenceTable {table} />
		{/each}

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">{blank.entriesTitle}</h2>
		</div>
		<ExampleRows columns={blank.columns} examples={blank.examples} />
		<EntryList
			columns={blank.columns}
			{entries}
			onDelete={(id) => journal.deleteWell(id)}
		/>
	</ScreenColumn>
{/if}

<style>
	.spasm-group {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-xs);
	}
</style>
