<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { CALC_DISCLAIMER, JournalCanon } from '#lib/content/journalCanon.ts';
	import {
		emptyPassportDraft,
		parseDecimal,
		parseIntStrict,
		passportDraftToEntity,
		passportEntityToDraft,
		passportTextAt,
		passportWithText,
		type PassportDraft
	} from '#lib/data/formDrafts.ts';
	import { futureValue, splitCoupon } from '#lib/domain/formulas.ts';
	import { formatMoney, parseMoney, safeTruncBigInt } from '#lib/domain/money.ts';
	import { journal } from '#lib/state/journal.svelte.ts';
	import Field from '#lib/ui/components/Field.svelte';
	import MetricCard from '#lib/ui/components/MetricCard.svelte';
	import NoCycleNotice from '#lib/ui/components/NoCycleNotice.svelte';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';
	import SwitchRow from '#lib/ui/components/SwitchRow.svelte';

	let cycleId = $derived(journal.ui.cycle?.id ?? null);
	let currency = $derived(journal.currency);
	let saved = $derived(journal.ui.passport);

	let draft = $state<PassportDraft>(emptyPassportDraft());
	let syncKey = $state('');

	$effect(() => {
		const key = `${cycleId}:${currency.code}:${saved ? JSON.stringify(saved, (_k, v) => (typeof v === 'bigint' ? v.toString() : v)) : 'null'}`;
		if (key !== syncKey) {
			syncKey = key;
			draft = saved ? passportEntityToDraft(saved, currency) : emptyPassportDraft();
		}
	});

	let coupon = $state('');

	let paymentKop = $derived(parseMoney(draft.monthlyContribution, currency));
	let rateValue = $derived(parseDecimal(draft.annualRatePercent));
	let yearValue = $derived(parseIntStrict(draft.years));
	let illustratedValue = $derived.by(() => {
		if (
			draft.monthlyContribution.trim() &&
			draft.annualRatePercent.trim() &&
			draft.years.trim() &&
			paymentKop !== null &&
			rateValue !== null &&
			yearValue !== null &&
			yearValue > 0
		) {
			const val = futureValue(paymentKop, rateValue / 100.0, yearValue * 12);
			return Number.isFinite(val) ? val : null;
		}
		return null;
	});

	let halfAccount = $derived((parseMoney(draft.accountBalance, currency) ?? 0n) / 2n);

	let couponSplit = $derived.by(() => {
		const couponKop = parseMoney(coupon, currency);
		if (
			coupon.trim() &&
			couponKop !== null &&
			draft.reinvestPercent.trim() &&
			draft.supportPercent.trim() &&
			draft.crystalPercent.trim()
		) {
			return splitCoupon(
				couponKop,
				parseDecimal(draft.reinvestPercent) ?? 0,
				parseDecimal(draft.supportPercent) ?? 0,
				parseDecimal(draft.crystalPercent) ?? 0
			);
		}
		return null;
	});

	async function save() {
		if (cycleId === null) return;
		await journal.savePassport(passportDraftToEntity(draft, cycleId, currency));
	}
</script>

{#if cycleId === null}
	<NoCycleNotice />
{:else}
	<ScreenColumn>
		<div class="m3-outlined-note">{CALC_DISCLAIMER}</div>
		<div class="m3-outlined-note">{JournalCanon.passportExample}</div>
		<p class="m3-meta-text">
			Поля ниже пустые до первой записи. Пример из главы в них не подставляется и прогнозом не является.
		</p>

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Семь полей паспорта</h2>
		</div>
		<SectionCard>
			{#each JournalCanon.passportFields as label, idx (label)}
				<Field
					{label}
					value={passportTextAt(draft, idx)}
					onValue={(v) => (draft = passportWithText(draft, idx, v))}
					multiline
				/>
			{/each}
		</SectionCard>

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Иллюстрация сложного процента</h2>
		</div>
		<SectionCard>
			<Field
				label="Счёт"
				value={draft.accountBalance}
				onValue={(v) => (draft = { ...draft, accountBalance: v })}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Взнос в месяц"
				value={draft.monthlyContribution}
				onValue={(v) => (draft = { ...draft, monthlyContribution: v })}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Доходность в год"
				value={draft.annualRatePercent}
				onValue={(v) => (draft = { ...draft, annualRatePercent: v })}
				number
				suffix="%"
			/>
			<Field
				label="Срок"
				value={draft.years}
				onValue={(v) => (draft = { ...draft, years: v })}
				integer
				suffix="лет"
			/>
			{#if illustratedValue !== null}
				<MetricCard
					value={formatMoney(safeTruncBigInt(illustratedValue), currency)}
					caption="Иллюстрация счёта к концу срока по введённым полям"
					status="Иллюстрация расчёта, не прогноз и не рекомендация."
					tone="primary"
				/>
			{:else}
				<p class="m3-meta-text">
					Впишите взнос, доходность и срок — тогда появится иллюстрация по вашим полям. Пока они пустые, крупной цифры нет.
				</p>
			{/if}
		</SectionCard>

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Стресс-тест переборки</h2>
		</div>
		<SectionCard>
			{#if draft.accountBalance.trim()}
				<p class="m3-body-text">
					Просадка 50% оставляет на счёте {formatMoney(halfAccount, currency)}. Опора, рабочие инструменты и сон при этом остаются отдельной Массой покоя.
				</p>
			{/if}
			<SwitchRow
				label="Переборка выдержала стресс-тест"
				checked={draft.drawdownOk}
				onCheckedChange={(v) => (draft = { ...draft, drawdownOk: v })}
			/>
		</SectionCard>

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Правило купонного притока</h2>
			<p class="m3-meta-text">
				Доли реинвеста, Опоры и Кристалла журнал числами не задаёт. Впишите своё правило.
			</p>
		</div>
		<SectionCard>
			<Field
				label="Купонный приток"
				value={coupon}
				onValue={(v) => (coupon = v)}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Реинвест"
				value={draft.reinvestPercent}
				onValue={(v) => (draft = { ...draft, reinvestPercent: v })}
				number
				suffix="%"
			/>
			<Field
				label="В Опору"
				value={draft.supportPercent}
				onValue={(v) => (draft = { ...draft, supportPercent: v })}
				number
				suffix="%"
			/>
			<Field
				label="В Кристалл"
				value={draft.crystalPercent}
				onValue={(v) => (draft = { ...draft, crystalPercent: v })}
				number
				suffix="%"
			/>
			{#if couponSplit}
				<div class="m3-accent-callout">
					<span class="m3-accent-callout__bar"></span>
					<span class="m3-accent-callout__text m3-body-large">
						Реинвест {formatMoney(couponSplit[0], currency)}, Опора {formatMoney(couponSplit[1], currency)}, Кристалл {formatMoney(couponSplit[2], currency)}.
					</span>
				</div>
			{/if}
		</SectionCard>

		<button type="button" class="m3-btn m3-btn--filled m3-btn--full" onclick={save}>
			Сохранить паспорт
		</button>
	</ScreenColumn>
{/if}
