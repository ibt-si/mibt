<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import {
		allCurrencyChoices,
		currencyFromCode,
		systemDefaultCurrency
	} from '../../domain/currency';
	import { journal } from '../../state/journal.svelte';
	import SymbolIcon from '../icons/SymbolIcon.svelte';

	let query = $state('');
	const allChoices = allCurrencyChoices();

	let selected = $derived(
		currencyFromCode(journal.ui.settings?.currencyCode ?? systemDefaultCurrency().code)
	);
	let currentCycleCurrency = $derived(
		journal.ui.cycle ? currencyFromCode(journal.ui.cycle.currency) : null
	);
	let filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (!q) return allChoices;
		return allChoices.filter(
			(c) =>
				c.code.toLowerCase().includes(q) ||
				c.label.toLowerCase().includes(q) ||
				c.symbol.toLowerCase().includes(q)
		);
	});
</script>

<h3 class="m3-title-large-emphasized">Валюта новых циклов</h3>
<p class="m3-meta-text">Суммы в текущем и старых циклах сохраняют валюту, в которой записаны.</p>
{#if currentCycleCurrency}
	<p class="m3-meta-text">
		Валюта текущего цикла: {currentCycleCurrency.label} ({currentCycleCurrency.code})
	</p>
{/if}

<div class="search-pill">
	<span class="search-pill__icon">
		<SymbolIcon name="Search" size={20} />
	</span>
	<input
		type="search"
		placeholder="Поиск валюты"
		aria-label="Поиск валюты"
		class="search-pill__input"
		bind:value={query}
	/>
	{#if query.trim().length > 0}
		<button
			type="button"
			class="m3-icon-btn"
			aria-label="Очистить поиск"
			onclick={() => (query = '')}
		>
			<SymbolIcon name="Close" size={20} />
		</button>
	{/if}
</div>

<div class="currency-list m3-segmented-group" role="radiogroup" aria-label="Валюта новых циклов">
	{#each filtered as choice (choice.code)}
		{@const active = choice.code === selected.code}
		<button
			type="button"
			role="radio"
			aria-checked={active}
			class={[
				'm3-segmented-item',
				'm3-list-row',
				'm3-list-row--clickable',
				active ? 'm3-segmented-item--primary' : 'm3-segmented-item--lowest'
			]}
			onclick={() => journal.setCurrency(choice.code)}
		>
			<span class="m3-list-row__body">
				<span class="m3-body-large">{choice.label}</span>
				<span class="m3-meta-text">{choice.code} · {choice.symbol}</span>
			</span>
			{#if active}
				<SymbolIcon name="Check" label="Выбрано" />
			{/if}
		</button>
	{/each}
</div>

<style>
	.search-pill {
		display: flex;
		align-items: center;
		gap: var(--mibt-space-xs);
		background-color: var(--md-sys-color-surface-container-high);
		border-radius: var(--md-sys-shape-corner-full);
		padding: 0 var(--mibt-space-xs) 0 var(--mibt-space-sm);
		min-height: 48px;
	}

	.search-pill__icon {
		color: var(--md-sys-color-on-surface-variant);
		display: inline-flex;
	}

	.search-pill__input {
		flex: 1;
		border: none;
		background: transparent;
		font-size: 1rem;
		outline: none;
		min-width: 0;
	}

	.currency-list {
		max-height: 360px;
		overflow-y: auto;
	}
</style>
