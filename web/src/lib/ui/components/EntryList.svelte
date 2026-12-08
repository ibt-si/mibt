<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { flip } from 'svelte/animate';
	import SymbolIcon from '../icons/SymbolIcon.svelte';
	import { M3E_SPRINGS, prefersReducedMotion, springEasing } from '../motion/springs';
	import { m3Dialog, m3Expand, m3Fade } from '../motion/transitions';
	import SectionCard from './SectionCard.svelte';

	export interface EntryLine {
		readonly id: number;
		readonly cells: readonly string[];
	}

	interface Props {
		columns: readonly string[];
		entries: readonly EntryLine[];
		onDelete: (id: number) => void;
		onEdit?: (id: number) => void;
	}

	let { columns, entries, onDelete, onEdit }: Props = $props();
	let pendingId = $state<number | null>(null);
	let dialogEl = $state<HTMLDivElement | null>(null);

	$effect(() => {
		if (pendingId !== null && dialogEl) {
			dialogEl.focus();
		}
	});
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape' && pendingId !== null) {
			pendingId = null;
		}
	}}
/>

<div class="entry-list">
	{#if entries.length === 0}
		<p class="m3-meta-text">Записей пока нет.</p>
	{/if}
	{#each entries as entry (entry.id)}
		<div
			class="entry-item"
			animate:flip={{
				duration: () => (prefersReducedMotion() ? 0 : M3E_SPRINGS.defaultSpatial.durationMs),
				easing: springEasing('defaultSpatial')
			}}
			out:m3Expand={{ speed: 'fast' }}
		>
			<SectionCard>
				<div class="entry-row">
					<div class="entry-row__fields">
						{#each columns as label, idx (idx)}
							<div class="entry-field">
								<span class="m3-label-medium entry-field__label">{label}</span>
								<span class="m3-body-large entry-field__cell">{entry.cells[idx] ?? '—'}</span>
							</div>
						{/each}
					</div>
					<div class="entry-row__actions">
						{#if onEdit}
							<button
								type="button"
								class="m3-icon-btn"
								aria-label="Править"
								onclick={() => onEdit(entry.id)}
							>
								<SymbolIcon name="Edit" />
							</button>
						{/if}
						<button
							type="button"
							class="m3-icon-btn m3-icon-btn--error"
							aria-label="Убрать запись"
							onclick={() => (pendingId = entry.id)}
						>
							<SymbolIcon name="Delete" />
						</button>
					</div>
				</div>
			</SectionCard>
		</div>
	{/each}
</div>

{#if pendingId !== null}
	<div
		class="dialog-scrim"
		role="presentation"
		onclick={() => (pendingId = null)}
		transition:m3Fade
	>
		<div
			bind:this={dialogEl}
			class="dialog-surface"
			role="alertdialog"
			aria-modal="true"
			aria-labelledby="delete-dialog-title"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => {
				if (e.key === 'Escape') pendingId = null;
			}}
			tabindex="-1"
			transition:m3Dialog
		>
			<h2 id="delete-dialog-title" class="m3-headline-small-emphasized">Убрать запись?</h2>
			<p class="m3-body-medium dialog-body">Строка исчезнет из журнала.</p>
			<div class="dialog-actions">
				<button type="button" class="m3-btn m3-btn--text" onclick={() => (pendingId = null)}>
					Оставить
				</button>
				<button
					type="button"
					class="m3-btn m3-btn--text-error"
					onclick={() => {
						const id = pendingId;
						pendingId = null;
						if (id !== null) onDelete(id);
					}}
				>
					Убрать
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.entry-list {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-sm-compact);
		width: 100%;
	}

	.entry-item {
		width: 100%;
	}

	.entry-row {
		display: flex;
		align-items: flex-start;
		gap: var(--mibt-space-xs);
		width: 100%;
	}

	.entry-row__fields {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-sm-compact);
	}

	.entry-row__actions {
		display: flex;
		align-items: center;
		flex-shrink: 0;
	}

	.entry-field {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-xxs);
	}

	.entry-field__label {
		color: var(--md-sys-color-on-surface-variant);
	}

	.entry-field__cell {
		white-space: pre-line;
		word-break: break-word;
	}

	.dialog-scrim {
		position: fixed;
		inset: 0;
		z-index: 60;
		background-color: color-mix(in srgb, var(--md-sys-color-scrim) 40%, transparent);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: var(--mibt-space-md);
	}

	.dialog-surface {
		width: 100%;
		max-width: 340px;
		background-color: var(--md-sys-color-surface-container-high);
		color: var(--md-sys-color-on-surface);
		border-radius: var(--md-sys-shape-corner-extra-large);
		padding: var(--mibt-space-md);
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-sm);
	}

	.dialog-body {
		color: var(--md-sys-color-on-surface-variant);
	}

	.dialog-actions {
		display: flex;
		justify-content: flex-end;
		gap: var(--mibt-space-xs);
		padding-top: var(--mibt-space-xs);
	}
</style>
