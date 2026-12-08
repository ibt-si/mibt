<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { parseMoney } from '../../domain/money';
	import { journal } from '../../state/journal.svelte';
	import { m3Expand } from '../motion/transitions';
	import Field from './Field.svelte';
	import SectionCard from './SectionCard.svelte';

	interface Props {
		cleanSheet?: boolean;
		title?: string | null;
	}

	let { cleanSheet = false, title = null }: Props = $props();

	let currency = $derived(journal.currency);
	let amount = $state('');
	let note = $state('');
	let node = $state('U1');
	let askMirror = $state(false);

	let parsedAmount = $derived(parseMoney(amount, currency));

	const NODE_ROWS: readonly (readonly (readonly [string, string])[])[] = [
		[
			['U1', 'Опора'],
			['U2', 'Инструмент']
		],
		[
			['U3', 'Рост'],
			['U4', 'Шум']
		],
		[
			['OBZ', 'Обязательства'],
			['INCOME', 'Доход']
		]
	];

	async function handlePrimarySubmit() {
		if (parsedAmount === null) return;
		if (node === 'U4' && !cleanSheet) {
			askMirror = true;
			return;
		}
		await journal.saveSpend(node, parsedAmount, note, cleanSheet, false);
		amount = '';
		note = '';
	}

	async function handleMirrorConfirm() {
		if (parsedAmount === null) return;
		await journal.saveSpend(node, parsedAmount, note, false, true);
		askMirror = false;
		amount = '';
		note = '';
	}

	async function handleMirrorDecline() {
		if (parsedAmount === null) return;
		await journal.saveSpend(node, parsedAmount, note, false, false);
		askMirror = false;
	}
</script>

{#if title}
	<h3 class="m3-title-large-emphasized">{title}</h3>
{/if}

<Field
	label="Сумма"
	value={amount}
	onValue={(v) => (amount = v)}
	number
	suffix={currency.symbol}
/>
<Field label="Заметка" value={note} onValue={(v) => (note = v)} />

<div class="node-grid" role="radiogroup" aria-label="Узел траты">
	{#each NODE_ROWS as row, rIdx (rIdx)}
		<div class="node-row">
			{#each row as [id, label] (id)}
				{@const active = node === id}
				<button
					type="button"
					role="radio"
					aria-checked={active}
					class={['node-chip', active && 'node-chip--selected']}
					onclick={() => (node = id)}
				>
					{label}
				</button>
			{/each}
		</div>
	{/each}
</div>

<button
	type="button"
	class="m3-btn m3-btn--filled m3-btn--full"
	disabled={parsedAmount === null}
	onclick={handlePrimarySubmit}
>
	Записать
</button>

{#if askMirror}
	<div class="mirror-prompt" transition:m3Expand>
		<SectionCard tone="tertiary">
			<p class="m3-body-text">
				Трата в Шум открывает зеркальный счёт на ту же сумму в Рост. Если двойной цены сейчас нет, покупка не записывается.
			</p>
			<button type="button" class="m3-btn m3-btn--filled m3-btn--full" onclick={handleMirrorConfirm}>
				Перевести столько же
			</button>
			<button type="button" class="m3-btn m3-btn--outlined m3-btn--full" onclick={handleMirrorDecline}>
				Покупки не будет
			</button>
		</SectionCard>
	</div>
{/if}

<style>
	.node-grid {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-xs);
		width: 100%;
	}

	.node-row {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--mibt-space-xs);
	}

	.mirror-prompt {
		width: 100%;
	}

	.node-chip {
		min-height: 40px;
		padding: 0 var(--mibt-space-sm-compact);
		border-radius: var(--md-sys-shape-corner-small);
		border: 1px solid var(--md-sys-color-outline);
		background: transparent;
		color: var(--md-sys-color-on-surface-variant);
		font-size: 0.875rem;
		font-weight: 500;
		cursor: pointer;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		transition:
			background-color var(--md-sys-motion-spring-fast-effects-duration)
				var(--md-sys-motion-spring-fast-effects),
			border-color var(--md-sys-motion-spring-fast-effects-duration)
				var(--md-sys-motion-spring-fast-effects),
			color var(--md-sys-motion-spring-fast-effects-duration)
				var(--md-sys-motion-spring-fast-effects),
			border-radius var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial),
			transform var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial);
	}

	.node-chip:active {
		transform: scale(0.97);
	}

	.node-chip--selected {
		background-color: var(--md-sys-color-secondary-container);
		color: var(--md-sys-color-on-secondary-container);
		border-color: transparent;
		border-radius: var(--md-sys-shape-corner-full);
		font-weight: 600;
	}
</style>
