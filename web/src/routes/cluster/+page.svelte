<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { circleLabel, circleOf, cohesion, type Circle } from '#lib/domain/formulas.ts';
	import { journal } from '#lib/state/journal.svelte.ts';
	import Field from '#lib/ui/components/Field.svelte';
	import NoCycleNotice from '#lib/ui/components/NoCycleNotice.svelte';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';
	import UnsettableScaleSelector from '#lib/ui/components/UnsettableScaleSelector.svelte';

	let cycleId = $derived(journal.ui.cycle?.id ?? null);

	let name = $state('');
	let role = $state('');
	let transparency = $state<number | null>(null);
	let word = $state<number | null>(null);
	let gain = $state<number | null>(null);
	let action = $state('');

	let axesReady = $derived(transparency !== null && word !== null && gain !== null);

	function circleBadgeClass(c: Circle): string {
		if (c === 'UPPER') return 'm3-badge--primary';
		if (c === 'MIDDLE') return 'm3-badge--tertiary';
		return 'm3-badge--error';
	}

	async function addPerson() {
		if (cycleId === null || transparency === null || word === null || gain === null) return;
		await journal.savePerson({
			cycleId,
			name: name.trim() || 'Человек',
			role,
			transparency,
			word,
			coherence: gain,
			action
		});
		name = '';
		role = '';
		transparency = null;
		word = null;
		gain = null;
		action = '';
	}
</script>

{#if cycleId === null}
	<NoCycleNotice />
{:else}
	<ScreenColumn>
		{#if journal.ui.people.length > 0}
			<div class="m3-section-header">
				<h2 class="m3-title-large-emphasized">Люди контура</h2>
			</div>
			<div class="m3-segmented-group">
				{#each journal.ui.people as person (person.id ?? person.name)}
					{@const ki = cohesion(person.transparency, person.word, person.coherence)}
					{@const circle = circleOf(ki, person.transparency, person.word, person.coherence)}
					<div class="m3-segmented-item">
						<div class="m3-list-row">
							<div class="m3-list-row__body">
								<span class="m3-title-medium">
									{person.role.trim() ? `${person.name} · ${person.role}` : person.name}
								</span>
								<div class="person-metrics">
									<span class={['m3-badge', circleBadgeClass(circle)]}>{circleLabel(circle)}</span>
									<span class="m3-meta-text">Kᵢ {ki.toFixed(1)}</span>
								</div>
								{#if person.action.trim()}
									<span class="m3-meta-text">{person.action}</span>
								{/if}
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}

		<div class="m3-section-header">
			<h2 class="m3-title-large-emphasized">Добавить человека</h2>
			<p class="m3-meta-text">
				Оси 1–10 пустые, пока не выбраны свои оценки. Семёрка по умолчанию не ставится.
			</p>
		</div>
		<SectionCard>
			<Field label="Человек" value={name} onValue={(v) => (name = v)} />
			<Field label="Роль" value={role} onValue={(v) => (role = v)} />
			<UnsettableScaleSelector
				label="Прозрачность"
				selected={transparency}
				onSelect={(v) => (transparency = v)}
			/>
			<UnsettableScaleSelector label="Слово" selected={word} onSelect={(v) => (word = v)} />
			<UnsettableScaleSelector
				label="Прирост связности"
				selected={gain}
				onSelect={(v) => (gain = v)}
			/>
			<Field label="Одно действие" value={action} onValue={(v) => (action = v)} />
			<button
				type="button"
				class="m3-btn m3-btn--filled m3-btn--full"
				disabled={!axesReady}
				onclick={addPerson}
			>
				Добавить
			</button>
		</SectionCard>
	</ScreenColumn>
{/if}

<style>
	.person-metrics {
		display: flex;
		align-items: center;
		gap: var(--mibt-space-xs);
		flex-wrap: wrap;
	}
</style>
