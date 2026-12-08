<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { CALC_DISCLAIMER, JournalCanon } from '../../content/journalCanon';
	import ScreenColumn from '../components/ScreenColumn.svelte';
	import SectionCard from '../components/SectionCard.svelte';
	import { navigateTo } from '../navigation';

	interface Props {
		offerTest: boolean;
	}

	let { offerTest }: Props = $props();
	const lines = JournalCanon.howToUse;
</script>

<ScreenColumn>
	<SectionCard>
		<p class="m3-body-text">Основано на книге «Физика денег по ТИС», автор Вадим Н. Черашев</p>
		<a class="m3-btn m3-btn--filled m3-btn--full" href="mailto:interferolog@gmail.com">
			Заказать (interferolog@gmail.com)
		</a>
	</SectionCard>

	{#if lines.length > 0}
		<p class="m3-body-text">{lines[0]}</p>
	{/if}

	{#if lines.length >= 6}
		<SectionCard>
			<h2 class="m3-title-medium">{lines[1]}</h2>
			{#each lines.slice(2, 6) as step, idx (idx)}
				<div class="numbered-step">
					<span class="m3-badge m3-badge--secondary">{idx + 1}</span>
					<p class="m3-body-text numbered-step__body">{step}</p>
				</div>
			{/each}
		</SectionCard>
	{/if}

	{#if lines.length >= 7}
		<div class="m3-outlined-note">{lines[6]}</div>
	{/if}

	<div class="m3-outlined-note">{CALC_DISCLAIMER}</div>
	<p class="m3-meta-text">В приложении тот же порядок: тест → маршрут → неделя → бланк → расчёт.</p>

	{#if offerTest}
		<button
			type="button"
			class="m3-btn m3-btn--filled m3-btn--full"
			onclick={() => navigateTo('/intake')}
		>
			Пройти входной тест
		</button>
	{/if}
</ScreenColumn>

<style>
	.numbered-step {
		display: flex;
		align-items: flex-start;
		gap: var(--mibt-space-sm-compact);
	}

	.numbered-step__body {
		flex: 1;
	}
</style>
