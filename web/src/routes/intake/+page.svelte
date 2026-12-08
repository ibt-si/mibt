<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { JournalCanon } from '#lib/content/journalCanon.ts';
	import { LETTERS, type Letter } from '#lib/domain/routePlanner.ts';
	import { journal } from '#lib/state/journal.svelte.ts';
	import ChoiceGroup from '#lib/ui/components/ChoiceGroup.svelte';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';
	import { navigateTo } from '#lib/ui/navigation.ts';

	const startedAt = Date.now();

	let money = $state<boolean | null>(null);
	let clear = $state<boolean | null>(null);
	let answers = $state<(Letter | null)[]>([null, null, null, null, null, null, null]);
	let elapsedMs = $state(0);
	let submitting = $state(false);

	$effect(() => {
		const timer = setInterval(() => {
			elapsedMs = Math.max(0, Date.now() - startedAt);
		}, 1000);
		return () => clearInterval(timer);
	});

	let answered = $derived(
		(money !== null ? 1 : 0) +
			(clear !== null ? 1 : 0) +
			answers.filter((a) => a !== null).length
	);
	let complete = $derived(
		money !== null && clear !== null && answers.every((a) => a !== null)
	);
	let elapsedLabel = $derived.by(() => {
		const sec = Math.floor(elapsedMs / 1000);
		const m = Math.floor(sec / 60);
		const s = (sec % 60).toString().padStart(2, '0');
		return `${m}:${s}`;
	});

	async function submit() {
		if (!complete || submitting || money === null || clear === null) return;
		const letters = answers.filter((a): a is Letter => a !== null);
		if (letters.length !== 7) return;
		submitting = true;
		try {
			await journal.submitIntake(money, clear, letters, Math.max(0, Date.now() - startedAt));
			await navigateTo('/', { replaceState: true });
		} finally {
			submitting = false;
		}
	}
</script>

<ScreenColumn>
	<SectionCard>
		{#each JournalCanon.testPreamble as line, idx (idx)}
			<p class="m3-body-text">{line}</p>
		{/each}
		{#if journal.priorFullCycle}
			<div class="m3-outlined-note">
				Полный цикл уже был пройден. Этот тест может открыть точечный ремонт.
			</div>
		{/if}
		<div class="intake-progress">
			<div class="intake-progress__row">
				<span class="m3-title-medium">Отвечено {answered} из 9</span>
				<span class="m3-meta-text">Время {elapsedLabel}</span>
			</div>
			<div
				class="m3-progress-track"
				role="progressbar"
				aria-label={`Прогресс теста, отвечено ${answered} из 9`}
				aria-valuenow={answered}
				aria-valuemax={9}
			>
				<div class="m3-progress-fill" style:width={`${(answered / 9) * 100}%`}></div>
			</div>
		</div>
	</SectionCard>

	<div class="m3-section-header">
		<h2 class="m3-title-large-emphasized">Часть 1. Признаки маршрута</h2>
		<p class="m3-meta-text">
			Выбор по факту, не по желанию. Пока ответ не отмечен, он никуда не засчитывается.
		</p>
	</div>

	{#each JournalCanon.partOne as prompt, idx (idx)}
		{@const value = idx === 0 ? money : clear}
		<SectionCard>
			<p class="m3-title-medium">{prompt}</p>
			<ChoiceGroup
				options={[
					['YES', 'Да'],
					['NO', 'Нет']
				]}
				selected={value === true ? 'YES' : value === false ? 'NO' : ''}
				onSelect={(picked) => {
					const ans = picked === 'YES';
					if (idx === 0) money = ans;
					else clear = ans;
				}}
			/>
		</SectionCard>
	{/each}

	<div class="m3-section-header">
		<h2 class="m3-title-large-emphasized">Часть 2. Пункты теста</h2>
	</div>

	{#each JournalCanon.items as item, idx (item.number)}
		<SectionCard>
			<p class="m3-title-medium">{item.number}. {item.prompt}</p>
			<div class="m3-segmented-group" role="radiogroup" aria-label={`Пункт ${item.number}`}>
				{#each LETTERS as letter (letter)}
					{@const label =
						letter === 'A'
							? `А. ${item.a}`
							: letter === 'B'
								? `Б. ${item.b}`
								: `В. ${item.v}`}
					{@const picked = answers[idx] === letter}
					<button
						type="button"
						role="radio"
						aria-checked={picked}
						class={[
							'm3-segmented-item',
							'm3-list-row',
							'm3-list-row--clickable',
							picked ? 'm3-segmented-item--secondary' : 'm3-segmented-item--lowest'
						]}
						onclick={() => {
							const next = [...answers];
							next[idx] = letter;
							answers = next;
						}}
					>
						<span class={['radio-dot', picked && 'radio-dot--checked']} aria-hidden="true"></span>
						<span class="m3-body-large" style:flex="1">{label}</span>
					</button>
				{/each}
			</div>
		</SectionCard>
	{/each}

	{#if !complete}
		<p class="m3-meta-text">
			Кнопка откроется, когда отмечены оба признака части 1 и один вариант в каждом из семи пунктов.
		</p>
	{/if}

	<button
		type="button"
		class="m3-btn m3-btn--filled m3-btn--full"
		disabled={!complete || submitting}
		onclick={submit}
	>
		Записать маршрут
	</button>
</ScreenColumn>

<style>
	.intake-progress {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-xs);
	}

	.intake-progress__row {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.radio-dot {
		width: 20px;
		height: 20px;
		border-radius: 50%;
		border: 2px solid var(--md-sys-color-outline);
		flex-shrink: 0;
		position: relative;
		transition: border-color var(--md-sys-motion-spring-fast-effects-duration)
			var(--md-sys-motion-spring-fast-effects);
	}

	.radio-dot::after {
		content: '';
		position: absolute;
		inset: 3px;
		border-radius: 50%;
		background-color: var(--md-sys-color-primary);
		transform: scale(0);
		opacity: 0;
		transition:
			transform var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial),
			opacity var(--md-sys-motion-spring-fast-effects-duration)
				var(--md-sys-motion-spring-fast-effects);
	}

	.radio-dot--checked {
		border-color: var(--md-sys-color-primary);
	}

	.radio-dot--checked::after {
		transform: scale(1);
		opacity: 1;
	}
</style>
