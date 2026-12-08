<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { parseDecimal, parseIntStrict } from '#lib/data/formDrafts.ts';
	import { echelonHours } from '#lib/domain/formulas.ts';
	import { formatHours } from '#lib/domain/money.ts';
	import { buildFanIcs, downloadTextFile } from '#lib/platform/ics.ts';
	import { journal } from '#lib/state/journal.svelte.ts';
	import ChoiceGroup from '#lib/ui/components/ChoiceGroup.svelte';
	import Field from '#lib/ui/components/Field.svelte';
	import NoCycleNotice from '#lib/ui/components/NoCycleNotice.svelte';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';

	let cycleId = $derived(journal.ui.cycle?.id ?? null);

	let weekHours = $state('40');
	let name = $state('');
	let echelon = $state('CORE');
	let hours = $state('');
	let horizon = $state('60');
	let signals = $state('');
	let failure = $state('');
	let slot = $state('1');

	let totalHours = $derived(parseDecimal(weekHours) ?? 0.0);

	function echelonLabel(code: string): string {
		if (code === 'CORE') return 'Ядро';
		if (code === 'GROWTH') return 'Рост';
		if (code === 'SEARCH') return 'Поиск';
		return code;
	}

	let duplicatedFailurePoints = $derived.by(() => {
		const counts = new Map<string, number>();
		for (const ch of journal.ui.channels) {
			const key = ch.failurePoint.trim().toLowerCase();
			if (!key) continue;
			counts.set(key, (counts.get(key) ?? 0) + 1);
		}
		const dup = new Set<string>();
		for (const [k, v] of counts) {
			if (v > 1) dup.add(k);
		}
		return dup;
	});

	function exportFanCalendar() {
		const ics = buildFanIcs(totalHours > 0 ? totalHours : 40);
		downloadTextFile('mibt-fan-hours.ics', ics, 'text/calendar;charset=utf-8');
		journal.showNotice('Файл календаря (.ics) сохранён.');
	}

	async function addBranch() {
		if (cycleId === null) return;
		const days = parseIntStrict(horizon);
		const review = days !== null ? Date.now() + days * 86_400_000 : null;
		await journal.saveBranch({
			cycleId,
			echelon,
			name: name.trim() || 'Ветвь',
			hoursPerWeek: parseDecimal(hours) ?? 0.0,
			horizonDays: echelon === 'CORE' ? null : days,
			reviewAt: echelon === 'CORE' ? null : review,
			signals,
			closed: false
		});
		name = '';
		hours = '';
		signals = '';
	}

	async function addChannel() {
		if (cycleId === null) return;
		await journal.saveChannel({
			cycleId,
			echelon,
			slot: parseIntStrict(slot) ?? 1,
			failurePoint: failure
		});
		failure = '';
	}
</script>

{#if cycleId === null}
	<NoCycleNotice />
{:else}
	<ScreenColumn>
		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Эшелоны недели</h2>
		</div>
		<SectionCard>
			<Field
				label="Рабочие часы недели"
				value={weekHours}
				onValue={(v) => (weekHours = v)}
				number
				suffix="ч"
			/>
			<p class="m3-meta-text">
				Ядро {formatHours(echelonHours(totalHours, 0.6))} ч · Рост {formatHours(echelonHours(totalHours, 0.3))} ч · Поиск {formatHours(echelonHours(totalHours, 0.1))} ч
			</p>
			<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={exportFanCalendar}>
				Поставить часы веера в календарь (.ics)
			</button>
		</SectionCard>

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Ветви дохода</h2>
		</div>
		<SectionCard>
			<ChoiceGroup
				options={[
					['CORE', 'Ядро'],
					['GROWTH', 'Рост'],
					['SEARCH', 'Поиск']
				]}
				selected={echelon}
				onSelect={(v) => (echelon = v)}
			/>
			<Field label="Направление" value={name} onValue={(v) => (name = v)} />
			<Field
				label="Часы в неделю"
				value={hours}
				onValue={(v) => (hours = v)}
				number
				suffix="ч"
			/>
			{#if echelon !== 'CORE'}
				<div class="sub-group">
					<span class="m3-label-large">Горизонт тишины, суток</span>
					<ChoiceGroup
						options={[
							['30', '30 сут.'],
							['60', '60 сут.'],
							['90', '90 сут.']
						]}
						selected={horizon}
						onSelect={(v) => (horizon = v)}
					/>
				</div>
			{/if}
			<Field
				label="Три опережающих сигнала"
				value={signals}
				onValue={(v) => (signals = v)}
				multiline
			/>
			<button type="button" class="m3-btn m3-btn--filled m3-btn--full" onclick={addBranch}>
				Добавить ветвь
			</button>
		</SectionCard>

		{#if journal.ui.branches.length > 0}
			<div class="m3-segmented-group">
				{#each journal.ui.branches as branch (branch.id ?? branch.name)}
					{@const locked = branch.reviewAt !== null && branch.reviewAt > Date.now() && !branch.closed}
					<div class="m3-segmented-item">
						<div class="m3-list-row">
							<span class="m3-badge m3-badge--secondary">{echelonLabel(branch.echelon)}</span>
							<div class="m3-list-row__body">
								<span class="m3-title-medium">{branch.name}</span>
								<span class="m3-meta-text">
									{formatHours(branch.hoursPerWeek)} ч/нед.{branch.closed
										? ' · закрыта'
										: locked
											? ' · ревизия впереди'
											: ''}
								</span>
							</div>
							{#if !branch.closed && branch.id !== undefined}
								<button
									type="button"
									class="m3-btn m3-btn--outlined"
									disabled={locked}
									onclick={() => journal.closeBranch(branch.id!)}
								>
									Закрыть
								</button>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		{/if}

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Каналы и точки отказа</h2>
		</div>
		<SectionCard>
			<Field label="Точка отказа канала" value={failure} onValue={(v) => (failure = v)} />
			<div class="sub-group">
				<span class="m3-label-large">Номер канала</span>
				<ChoiceGroup
					options={[
						['1', 'Канал 1'],
						['2', 'Канал 2'],
						['3', 'Канал 3']
					]}
					selected={slot}
					onSelect={(v) => (slot = v)}
				/>
			</div>
			<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" onclick={addChannel}>
				Добавить канал
			</button>
		</SectionCard>

		{#if journal.ui.channels.length > 0}
			<div class="m3-segmented-group">
				{#each journal.ui.channels as channel (channel.id ?? `${channel.echelon}-${channel.slot}-${channel.failurePoint}`)}
					{@const same = duplicatedFailurePoints.has(channel.failurePoint.trim().toLowerCase())}
					<div class={['m3-segmented-item', same && 'm3-segmented-item--error']}>
						<div class="m3-list-row">
							<span class={['m3-badge', same ? 'm3-badge--solid-error' : 'm3-badge--secondary']}>
								{echelonLabel(channel.echelon)} {channel.slot}
							</span>
							<div class="m3-list-row__body">
								<span class="m3-body-large">
									{channel.failurePoint.trim() || 'Без точки отказа'}
								</span>
								{#if same}
									<span class="m3-meta-text">Совпадает с другим каналом — это один канал.</span>
								{/if}
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</ScreenColumn>
{/if}

<style>
	.sub-group {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-xs);
	}
</style>
