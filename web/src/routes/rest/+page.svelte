<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import {
		emptyRestDraft,
		parseDecimal,
		restDraftToEntity,
		restEntityToDraft,
		type RestDraft
	} from '#lib/data/formDrafts.ts';
	import {
		amortize,
		carryingMinimum,
		profileMonths,
		runwayMonths,
		runwayZone,
		runwayZoneLabel
	} from '#lib/domain/formulas.ts';
	import { formatMoney, parseMoney } from '#lib/domain/money.ts';
	import { journal } from '#lib/state/journal.svelte.ts';
	import ChoiceGroup from '#lib/ui/components/ChoiceGroup.svelte';
	import Field from '#lib/ui/components/Field.svelte';
	import MetricCard from '#lib/ui/components/MetricCard.svelte';
	import NoCycleNotice from '#lib/ui/components/NoCycleNotice.svelte';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';
	import SymbolIcon from '#lib/ui/icons/SymbolIcon.svelte';
	import { runwayTone } from '#lib/ui/screens/liveCalculations.ts';

	let cycleId = $derived(journal.ui.cycle?.id ?? null);
	let currency = $derived(journal.currency);
	let saved = $derived(journal.ui.rest);

	let draft = $state<RestDraft>(emptyRestDraft());
	let syncKey = $state('');

	$effect(() => {
		const key = `${cycleId}:${currency.code}:${saved ? JSON.stringify(saved, (_k, v) => (typeof v === 'bigint' ? v.toString() : v)) : 'null'}`;
		if (key !== syncKey) {
			syncKey = key;
			draft = saved ? restEntityToDraft(saved, currency) : emptyRestDraft();
		}
	});

	let income = $state('');
	let withdrawal = $state('');
	let debtName = $state('');
	let debtBalance = $state('');
	let debtRate = $state('');
	let debtMin = $state('');
	let debtExtra = $state('');

	let minimum = $derived(
		carryingMinimum(
			parseMoney(draft.support, currency) ?? 0n,
			parseMoney(draft.tool, currency) ?? 0n,
			parseMoney(draft.obligations, currency) ?? 0n
		)
	);
	let months = $derived(runwayMonths(parseMoney(draft.balance, currency) ?? 0n, minimum));
	let target = $derived(profileMonths(draft.profile));
	let zone = $derived(months !== null ? runwayZone(months, target) : null);

	let parsedIncome = $derived(parseMoney(income, currency));
	let parsedWithdrawal = $derived(parseMoney(withdrawal, currency));

	let schedule = $derived(
		amortize(
			journal.ui.debts.map((d) => ({
				name: d.name,
				balance: d.balance,
				annualRatePercent: d.ratePercent,
				minPayment: d.minPayment,
				extra: d.extra
			})),
			draft.strategy === 'SNOWBALL' ? 'SNOWBALL' : 'AVALANCHE'
		)
	);

	async function saveRest() {
		if (cycleId === null) return;
		await journal.saveRest(restDraftToEntity(draft, cycleId, saved, currency));
	}

	async function applyCut() {
		if (parsedIncome === null) return;
		await journal.applyFirstCut(parsedIncome);
		income = '';
	}

	async function doWithdraw() {
		if (parsedWithdrawal === null) return;
		await journal.withdraw(parsedWithdrawal);
		withdrawal = '';
	}

	async function addDebt() {
		if (cycleId === null) return;
		await journal.saveDebt({
			cycleId,
			name: debtName.trim() || 'Долг',
			balance: parseMoney(debtBalance, currency) ?? 0n,
			ratePercent: parseDecimal(debtRate) ?? 0.0,
			minPayment: parseMoney(debtMin, currency) ?? 0n,
			extra: parseMoney(debtExtra, currency) ?? 0n
		});
		debtName = '';
		debtBalance = '';
		debtRate = '';
		debtMin = '';
		debtExtra = '';
	}
</script>

{#if cycleId === null}
	<NoCycleNotice />
{:else}
	<ScreenColumn>
		<MetricCard
			value={months !== null ? `${months.toFixed(1)} мес.` : '—'}
			caption={`Запас хода · Emin ${formatMoney(minimum, currency)}`}
			status={zone !== null ? runwayZoneLabel(zone, target) : `Цель профиля: ${target} месяцев.`}
			tone={zone !== null ? runwayTone(zone) : 'surface'}
		/>

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Масса покоя</h2>
		</div>
		<SectionCard>
			<Field
				label="Опора U₁"
				value={draft.support}
				onValue={(v) => (draft = { ...draft, support: v })}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Инструмент U₂"
				value={draft.tool}
				onValue={(v) => (draft = { ...draft, tool: v })}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Обязательства"
				value={draft.obligations}
				onValue={(v) => (draft = { ...draft, obligations: v })}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Масса покоя B"
				value={draft.balance}
				onValue={(v) => (draft = { ...draft, balance: v })}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Первое сечение"
				value={draft.firstCutPercent}
				onValue={(v) => (draft = { ...draft, firstCutPercent: v })}
				number
				suffix="%"
				supportingText="1–5% при долгах; 10–20% без долгов."
			/>
			<ChoiceGroup
				options={[
					['HIRE', 'Найм'],
					['FREELANCE', 'Фриланс'],
					['BUSINESS', 'Бизнес']
				]}
				selected={draft.profile}
				onSelect={(v) => (draft = { ...draft, profile: v })}
			/>
			<p class="m3-meta-text">Цель профиля: {target} месяцев.</p>
			<button type="button" class="m3-btn m3-btn--filled m3-btn--full" onclick={saveRest}>
				Записать массу покоя
			</button>
		</SectionCard>

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Движение по счёту</h2>
		</div>
		<SectionCard>
			<Field
				label="Приход"
				value={income}
				onValue={(v) => (income = v)}
				number
				suffix={currency.symbol}
			/>
			<button
				type="button"
				class="m3-btn m3-btn--tonal m3-btn--full"
				disabled={parsedIncome === null}
				onclick={applyCut}
			>
				Первое сечение с этого прихода
			</button>
			<Field
				label="Изъятие"
				value={withdrawal}
				onValue={(v) => (withdrawal = v)}
				number
				suffix={currency.symbol}
			/>
			<button
				type="button"
				class="m3-btn m3-btn--outlined m3-btn--full"
				disabled={parsedWithdrawal === null}
				onclick={doWithdraw}
			>
				Изъятие из массы покоя
			</button>
		</SectionCard>

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Одна мишень</h2>
		</div>
		<ChoiceGroup
			options={[
				['AVALANCHE', 'Лавина'],
				['SNOWBALL', 'Снежный ком']
			]}
			selected={draft.strategy}
			onSelect={(v) => (draft = { ...draft, strategy: v })}
		/>

		{#if journal.ui.debts.length > 0}
			<div class="m3-segmented-group">
				{#each journal.ui.debts as debt (debt.id ?? debt.name)}
					<div class="m3-segmented-item">
						<div class="m3-list-row">
							<div class="m3-list-row__body">
								<span class="m3-title-medium">{debt.name}</span>
								<span class="m3-meta-text">
									Остаток {formatMoney(debt.balance, currency)} · {debt.ratePercent.toFixed(1)}% · мин. {formatMoney(debt.minPayment, currency)}
								</span>
							</div>
							{#if debt.id !== undefined}
								<button
									type="button"
									class="m3-icon-btn m3-icon-btn--error"
									aria-label={`Убрать ${debt.name}`}
									onclick={() => journal.deleteDebt(debt.id!)}
								>
									<SymbolIcon name="Delete" />
								</button>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		{/if}

		{#if schedule.length > 0}
			<SectionCard>
				<h3 class="m3-title-medium">График погашения (первые 6 мес.)</h3>
				{#each schedule.slice(0, 6) as row (row.month)}
					<div class="schedule-row">
						<span class="m3-meta-text">Мес. {row.month} · {row.focus}</span>
						<span class="m3-body-medium">{formatMoney(row.remaining, currency)}</span>
					</div>
				{/each}
			</SectionCard>
		{/if}

		<SectionCard>
			<Field label="Долг" value={debtName} onValue={(v) => (debtName = v)} />
			<Field
				label="Остаток"
				value={debtBalance}
				onValue={(v) => (debtBalance = v)}
				number
				suffix={currency.symbol}
			/>
			<Field label="Ставка" value={debtRate} onValue={(v) => (debtRate = v)} number suffix="%" />
			<Field
				label="Минимальный платёж"
				value={debtMin}
				onValue={(v) => (debtMin = v)}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Сверх минимума"
				value={debtExtra}
				onValue={(v) => (debtExtra = v)}
				number
				suffix={currency.symbol}
			/>
			<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={addDebt}>
				Добавить обязательство
			</button>
		</SectionCard>
	</ScreenColumn>
{/if}

<style>
	.schedule-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--mibt-space-sm);
	}
</style>
