<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { JournalCanon } from '#lib/content/journalCanon.ts';
	import {
		emptyFamilyDraft,
		familyDraftToEntity,
		familyEntityToDraft,
		type FamilyDraft
	} from '#lib/data/formDrafts.ts';
	import { familyRemainder } from '#lib/domain/formulas.ts';
	import { formatMoney, parseMoney } from '#lib/domain/money.ts';
	import { journal } from '#lib/state/journal.svelte.ts';
	import Field from '#lib/ui/components/Field.svelte';
	import MetricCard from '#lib/ui/components/MetricCard.svelte';
	import NoCycleNotice from '#lib/ui/components/NoCycleNotice.svelte';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';

	let cycleId = $derived(journal.ui.cycle?.id ?? null);
	let currency = $derived(journal.currency);
	let saved = $derived(journal.ui.family);

	let draft = $state<FamilyDraft>(emptyFamilyDraft());
	let syncKey = $state('');

	$effect(() => {
		const key = `${cycleId}:${currency.code}:${saved ? JSON.stringify(saved, (_k, v) => (typeof v === 'bigint' ? v.toString() : v)) : 'null'}`;
		if (key !== syncKey) {
			syncKey = key;
			draft = saved ? familyEntityToDraft(saved, currency) : emptyFamilyDraft();
		}
	});

	// 15-minute timestamp-driven Saturday check timer
	let timerEndAt = $state<number | null>(null);
	let left = $state(0);

	$effect(() => {
		const end = timerEndAt;
		if (end === null) return;
		const tick = () => {
			const rem = Math.max(0, Math.ceil((end - Date.now()) / 1000));
			left = rem;
			if (rem === 0) timerEndAt = null;
		};
		tick();
		const id = setInterval(tick, 500);
		return () => clearInterval(id);
	});

	let purchase = $state('');
	let parsedPurchase = $derived(parseMoney(purchase, currency));
	let quarantine = $derived(
		journal.ui.quarantines.find((q) => q.kind === 'H24' && q.endsAt > Date.now()) ?? null
	);

	let anyMoney = $derived(
		[
			draft.income1,
			draft.income2,
			draft.foundation,
			draft.targetFund,
			draft.personal1,
			draft.personal2
		].some((s) => s.trim().length > 0)
	);

	let fVal = $derived(parseMoney(draft.foundation, currency) ?? 0n);
	let remainder = $derived(
		familyRemainder(
			parseMoney(draft.income1, currency) ?? 0n,
			parseMoney(draft.income2, currency) ?? 0n,
			fVal
		)
	);
	let sumCheck = $derived(
		fVal +
			(parseMoney(draft.targetFund, currency) ?? 0n) +
			(parseMoney(draft.personal1, currency) ?? 0n) +
			(parseMoney(draft.personal2, currency) ?? 0n)
	);

	async function save() {
		if (cycleId === null) return;
		await journal.saveFamily(familyDraftToEntity(draft, cycleId, currency));
	}

	async function checkThreshold() {
		if (parsedPurchase === null) return;
		const limit = parseMoney(draft.threshold, currency) ?? journal.ui.family?.threshold ?? 0n;
		if (parsedPurchase > limit && quarantine === null) {
			await journal.startQuarantine(
				'H24',
				24,
				`Общая трата ${formatMoney(parsedPurchase, currency)}`
			);
		}
	}
</script>

{#if cycleId === null}
	<NoCycleNotice />
{:else}
	<ScreenColumn>
		<div class="m3-accent-callout">
			<span class="m3-accent-callout__bar"></span>
			<span class="m3-accent-callout__text m3-body-large">{JournalCanon.week(6).lead}</span>
		</div>
		<p class="m3-meta-text">
			Обмен между двумя устройствами в эту версию не входит. Запись остаётся на этом устройстве.
		</p>

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Поле боя или приборная панель</h2>
		</div>
		<div class="m3-segmented-group">
			{#each JournalCanon.battlefield as row (row.parameter)}
				<div class="m3-segmented-item">
					<div class="m3-list-row">
						<div class="m3-list-row__body">
							<span class="m3-title-medium">{row.parameter}</span>
							<span class="m3-meta-text">Поле боя: {row.battle}</span>
							<span class="m3-body-medium">Приборная панель: {row.panel}</span>
						</div>
					</div>
				</div>
			{/each}
		</div>

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Два контура</h2>
			<p class="m3-meta-text">
				Общая Опора и обязательства не урезаются ни в одном споре. Общий Инструмент сверх порога ждёт 24 часа. Целевой фонд меняется только через спокойный разговор. Личные доли — без отчётов.
			</p>
		</div>
		<SectionCard>
			<Field
				label="Доход 1"
				value={draft.income1}
				onValue={(v) => (draft = { ...draft, income1: v })}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Доход 2"
				value={draft.income2}
				onValue={(v) => (draft = { ...draft, income2: v })}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Фундамент Ф"
				value={draft.foundation}
				onValue={(v) => (draft = { ...draft, foundation: v })}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Целевой фонд"
				value={draft.targetFund}
				onValue={(v) => (draft = { ...draft, targetFund: v })}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Личная доля 1"
				value={draft.personal1}
				onValue={(v) => (draft = { ...draft, personal1: v })}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Личная доля 2"
				value={draft.personal2}
				onValue={(v) => (draft = { ...draft, personal2: v })}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Порог общей траты"
				value={draft.threshold}
				onValue={(v) => (draft = { ...draft, threshold: v })}
				number
				suffix={currency.symbol}
			/>
			{#if anyMoney}
				<MetricCard
					value={formatMoney(remainder, currency)}
					caption="Свободный остаток С"
					status={`Проверка: Ф + Ц + Л₁ + Л₂ = ${formatMoney(sumCheck, currency)}`}
					tone={remainder < 0n ? 'error' : 'primary'}
				/>
			{:else}
				<p class="m3-meta-text">
					Свободный остаток С появится, когда будут вписаны свои суммы. Пример из главы в поля не подставлен.
				</p>
			{/if}
			<button type="button" class="m3-btn m3-btn--filled m3-btn--full" onclick={save}>
				Сохранить контуры
			</button>
		</SectionCard>

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Субботняя сверка</h2>
		</div>
		<SectionCard>
			<button
				type="button"
				class="m3-btn m3-btn--tonal m3-btn--full"
				onclick={() => {
					timerEndAt = Date.now() + 15 * 60 * 1000;
					left = 15 * 60;
				}}
			>
				{left > 0
					? `Сверка: ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
					: 'Субботняя сверка, 15 минут'}
			</button>
			{#each JournalCanon.saturdayQuestions as q, idx (idx)}
				<p class="m3-body-text">{idx + 1}. {q}</p>
			{/each}
			<Field
				label="Запись сверки"
				value={draft.saturdayNote}
				onValue={(v) => (draft = { ...draft, saturdayNote: v })}
				multiline
			/>
			<div class="m3-outlined-note">Фраза стоп-сигнала: «Я сейчас в сжатии».</div>
		</SectionCard>

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Порог общей траты (24 часа)</h2>
		</div>
		<SectionCard>
			<Field
				label="Общая трата сверх порога"
				value={purchase}
				onValue={(v) => (purchase = v)}
				number
				suffix={currency.symbol}
			/>
			{#if quarantine}
				<SectionCard tone="error">
					<p class="m3-body-text">
						Карантин 24 часа ещё идёт. Общая покупка сверх порога подождёт.
					</p>
				</SectionCard>
			{/if}
			<button
				type="button"
				class="m3-btn m3-btn--tonal m3-btn--full"
				disabled={parsedPurchase === null}
				onclick={checkThreshold}
			>
				Проверить порог
			</button>
		</SectionCard>
	</ScreenColumn>
{/if}
