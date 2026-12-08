<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { JournalCanon } from '#lib/content/journalCanon.ts';
	import {
		emptyPositionDraft,
		emptyRingDraft,
		parseDecimal,
		positionDraftToEntity,
		positionEntityToDraft,
		positionSphereAt,
		positionWithSphere,
		ringDraftToEntity,
		ringEntityToDraft,
		type PositionDraft,
		type RingDraft
	} from '#lib/data/formDrafts.ts';
	import { formatHours } from '#lib/domain/money.ts';
	import { buildCrystalIcs, downloadTextFile } from '#lib/platform/ics.ts';
	import { journal } from '#lib/state/journal.svelte.ts';
	import ChoiceGroup from '#lib/ui/components/ChoiceGroup.svelte';
	import Field from '#lib/ui/components/Field.svelte';
	import NoCycleNotice from '#lib/ui/components/NoCycleNotice.svelte';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';

	let cycleId = $derived(journal.ui.cycle?.id ?? null);
	let savedAudit = $derived(journal.ui.position);

	let positionDraft = $state<PositionDraft>(emptyPositionDraft());
	let posSyncKey = $state('');

	$effect(() => {
		const key = `${cycleId}:${savedAudit ? JSON.stringify(savedAudit) : 'null'}`;
		if (key !== posSyncKey) {
			posSyncKey = key;
			positionDraft = savedAudit ? positionEntityToDraft(savedAudit) : emptyPositionDraft();
		}
	});

	let ring = $state(1);
	let savedRing = $derived(journal.ui.rings.find((r) => r.ring === ring) ?? null);
	let ringDraft = $state<RingDraft>(emptyRingDraft());
	let ringSyncKey = $state('');

	$effect(() => {
		const key = `${cycleId}:${ring}:${savedRing ? JSON.stringify(savedRing) : 'null'}`;
		if (key !== ringSyncKey) {
			ringSyncKey = key;
			ringDraft = savedRing ? ringEntityToDraft(savedRing) : emptyRingDraft();
		}
	});

	async function savePosition() {
		if (cycleId === null) return;
		await journal.savePosition(positionDraftToEntity(positionDraft, cycleId));
	}

	async function saveRing() {
		if (cycleId === null) return;
		await journal.saveRing(ringDraftToEntity(ringDraft, cycleId, ring));
	}

	function exportCrystalCalendar() {
		const hours = parseDecimal(ringDraft.hoursPerWeek) ?? 2.0;
		const ics = buildCrystalIcs(hours);
		downloadTextFile('mibt-crystal-hours.ics', ics, 'text/calendar;charset=utf-8');
		journal.showNotice('Файл календаря (.ics) сохранён.');
	}
</script>

{#if cycleId === null}
	<NoCycleNotice />
{:else}
	<ScreenColumn>
		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Бланк 10. Сверка позиции</h2>
		</div>
		<SectionCard>
			{#each JournalCanon.positionSpheres as label, idx (label)}
				<Field
					{label}
					value={positionSphereAt(positionDraft, idx)}
					onValue={(v) => (positionDraft = positionWithSphere(positionDraft, idx, v))}
				/>
			{/each}
			<Field
				label="Ответ в двух-трёх предложениях"
				value={positionDraft.answer}
				onValue={(v) => (positionDraft = { ...positionDraft, answer: v })}
				multiline
			/>
			<button type="button" class="m3-btn m3-btn--filled m3-btn--full" onclick={savePosition}>
				Сохранить сверку позиции
			</button>
		</SectionCard>

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Бланк 11. Чертёж трёх колец</h2>
		</div>
		<SectionCard>
			<ChoiceGroup
				options={[
					['1', 'Кольцо 1'],
					['2', 'Кольцо 2'],
					['3', 'Кольцо 3']
				]}
				selected={String(ring)}
				onSelect={(v) => (ring = Number.parseInt(v, 10))}
			/>
			<div class="m3-outlined-note">{JournalCanon.rings[ring - 1]}</div>
			<Field
				label="Что создаётся"
				value={ringDraft.what}
				onValue={(v) => (ringDraft = { ...ringDraft, what: v })}
				multiline
			/>
			<Field
				label="Доля узла Рост"
				value={ringDraft.growthShare}
				onValue={(v) => (ringDraft = { ...ringDraft, growthShare: v })}
				number
				suffix="%"
			/>
			<Field
				label="Часы в неделю"
				value={ringDraft.hoursPerWeek}
				onValue={(v) => (ringDraft = { ...ringDraft, hoursPerWeek: v })}
				number
				suffix="ч"
			/>
			<Field
				label="Первый камень за 30 дней"
				value={ringDraft.firstStone}
				onValue={(v) => (ringDraft = { ...ringDraft, firstStone: v })}
			/>
			<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={saveRing}>
				Записать кольцо
			</button>
			<button
				type="button"
				class="m3-btn m3-btn--outlined m3-btn--full"
				onclick={exportCrystalCalendar}
			>
				Поставить часы Кристалла в календарь (.ics)
			</button>
		</SectionCard>

		{#if journal.ui.rings.length > 0}
			<div class="m3-segmented-group">
				{#each journal.ui.rings as item (item.id ?? item.ring)}
					<div class="m3-segmented-item">
						<div class="m3-list-row">
							<span class="m3-badge m3-badge--primary">Кольцо {item.ring}</span>
							<div class="m3-list-row__body">
								<span class="m3-body-large">{item.what.trim() || 'Без описания'}</span>
								<span class="m3-meta-text">
									{formatHours(item.hoursPerWeek)} ч/нед. · Рост {item.growthShare.toFixed(0)}%
								</span>
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</ScreenColumn>
{/if}
