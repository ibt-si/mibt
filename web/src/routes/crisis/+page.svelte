<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import {
		crisisDraftToEntity,
		crisisEntityToDraft,
		emptyCrisisDraft,
		type CrisisDraft
	} from '#lib/data/formDrafts.ts';
	import {
		profileMonths,
		runwayMonths,
		runwayZone,
		runwayZoneLabel,
		weeklyTranche,
		weeklyTrancheRemainder
	} from '#lib/domain/formulas.ts';
	import { formatMoney, parseMoney } from '#lib/domain/money.ts';
	import { journal } from '#lib/state/journal.svelte.ts';
	import Field from '#lib/ui/components/Field.svelte';
	import MetricCard from '#lib/ui/components/MetricCard.svelte';
	import NoCycleNotice from '#lib/ui/components/NoCycleNotice.svelte';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';
	import { runwayTone } from '#lib/ui/screens/liveCalculations.ts';

	let cycleId = $derived(journal.ui.cycle?.id ?? null);
	let currency = $derived(journal.currency);
	let saved = $derived(journal.ui.crisis);

	let draft = $state<CrisisDraft>(emptyCrisisDraft());
	let syncKey = $state('');

	$effect(() => {
		const key = `${cycleId}:${currency.code}:${saved ? JSON.stringify(saved, (_k, v) => (typeof v === 'bigint' ? v.toString() : v)) : 'null'}`;
		if (key !== syncKey) {
			syncKey = key;
			draft = saved ? crisisEntityToDraft(saved, currency) : emptyCrisisDraft();
		}
	});

	let tranche = $state('');
	let parsedTranche = $derived(parseMoney(tranche, currency));

	let quarantine = $derived(
		journal.ui.quarantines.find((q) => q.kind === 'H72' && q.endsAt > Date.now()) ?? null
	);
	let emergencyValue = $derived(parseMoney(draft.emergencyMinimum, currency) ?? 0n);
	let profile = $derived(profileMonths(journal.ui.rest?.profile ?? 'HIRE'));
	let runway = $derived(runwayMonths(parseMoney(draft.accessible, currency) ?? 0n, emergencyValue));
	let crisisZone = $derived(runway !== null ? runwayZone(runway, profile) : null);
	let trancheRem = $derived(weeklyTrancheRemainder(emergencyValue));
	let trancheNote = $derived(
		trancheRem === 0n ? '' : ` Остаток ${formatMoney(trancheRem, currency)} остаётся в запасе.`
	);

	async function saveCrisis() {
		if (cycleId === null) return;
		await journal.saveCrisis(crisisDraftToEntity(draft, cycleId, currency));
	}

	async function markDrillDone() {
		if (cycleId === null) return;
		const marked = { ...draft, drillDone: true };
		draft = marked;
		await journal.saveCrisis(crisisDraftToEntity(marked, cycleId, currency));
	}

	async function addTranche() {
		if (parsedTranche === null) return;
		await journal.saveTranche(parsedTranche, runway ?? 0.0);
		tranche = '';
	}
</script>

{#if cycleId === null}
	<NoCycleNotice />
{:else}
	<ScreenColumn>
		<MetricCard
			value={runway !== null ? `${Math.round(runway * 30)} дн.` : '—'}
			caption="Аварийный запас хода"
			status={`${crisisZone !== null ? `${runwayZoneLabel(crisisZone, profile)} · ` : ''}Недельный транш: ${formatMoney(weeklyTranche(emergencyValue), currency)}.${trancheNote}`}
			tone={crisisZone !== null ? runwayTone(crisisZone) : 'surface'}
		/>

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Карта кризиса</h2>
		</div>
		<SectionCard>
			<Field
				label="Масса покоя в доступе"
				value={draft.accessible}
				onValue={(v) => (draft = { ...draft, accessible: v })}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Штатный минимум"
				value={draft.staffMinimum}
				onValue={(v) => (draft = { ...draft, staffMinimum: v })}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Аварийный минимум"
				value={draft.emergencyMinimum}
				onValue={(v) => (draft = { ...draft, emergencyMinimum: v })}
				number
				suffix={currency.symbol}
			/>
			<Field
				label="Список отсечения"
				value={draft.cutList}
				onValue={(v) => (draft = { ...draft, cutList: v })}
				multiline
			/>
			<Field
				label="Кольцо опоры"
				value={draft.supportRing}
				onValue={(v) => (draft = { ...draft, supportRing: v })}
				multiline
			/>
			<Field
				label="Три предложения рынку"
				value={draft.offers}
				onValue={(v) => (draft = { ...draft, offers: v })}
				multiline
			/>
			<button type="button" class="m3-btn m3-btn--filled m3-btn--full" onclick={saveCrisis}>
				Сохранить карту
			</button>
		</SectionCard>

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Учебная тревога и карантин</h2>
		</div>
		<SectionCard>
			{#if saved?.drillDone}
				<span class="m3-badge m3-badge--primary">Учебная тревога 24 ч проведена</span>
			{/if}
			<button
				type="button"
				class="m3-btn m3-btn--outlined m3-btn--full"
				disabled={saved?.drillDone === true}
				onclick={markDrillDone}
			>
				{saved?.drillDone ? 'Учебная тревога отмечена' : 'Учебная тревога на 24 часа проведена'}
			</button>
			{#if quarantine}
				<SectionCard tone="error">
					<p class="m3-body-text">72 часа без необратимых решений. Карантин ещё идёт.</p>
				</SectionCard>
			{/if}
			<button
				type="button"
				class="m3-btn m3-btn--tonal m3-btn--full"
				onclick={() => journal.startQuarantine('H72', 72, 'Карантин на резкие решения')}
			>
				Начать карантин 72 часа
			</button>
		</SectionCard>

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Недельные транши</h2>
		</div>
		<SectionCard>
			<Field
				label="Недельный транш"
				value={tranche}
				onValue={(v) => (tranche = v)}
				number
				suffix={currency.symbol}
			/>
			<button
				type="button"
				class="m3-btn m3-btn--tonal m3-btn--full"
				disabled={parsedTranche === null}
				onclick={addTranche}
			>
				Записать транш
			</button>
		</SectionCard>

		{#if journal.ui.tranches.length > 0}
			<div class="m3-segmented-group">
				{#each journal.ui.tranches as item (item.id ?? item.atMillis)}
					<div class="m3-segmented-item">
						<div class="m3-list-row">
							<div class="m3-list-row__body">
								<span class="m3-title-medium">{formatMoney(item.amount, currency)}</span>
								<span class="m3-meta-text">Запас {item.runwayMonths.toFixed(1)} мес.</span>
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</ScreenColumn>
{/if}
