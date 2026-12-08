<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { epochMillisToIsoDate } from '#lib/domain/holter.ts';
	import { downloadTextFile } from '#lib/platform/ics.ts';
	import { journal } from '#lib/state/journal.svelte.ts';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';

	let busy = $state(false);
	let canShare = $derived(
		typeof navigator !== 'undefined' && typeof navigator.share === 'function'
	);

	function triggerMarkdownDownload(text: string) {
		const filename = `mibt-telemetry-${epochMillisToIsoDate(Date.now())}.md`;
		downloadTextFile(filename, text, 'text/markdown;charset=utf-8');
		journal.showNotice('Файл сохранён.');
	}

	async function exportDownload() {
		if (busy) return;
		busy = true;
		try {
			const text = await journal.exportMarkdown();
			if (!text) {
				journal.showNotice('Активного цикла нет.');
				return;
			}
			triggerMarkdownDownload(text);
		} finally {
			busy = false;
		}
	}

	async function exportShare() {
		if (busy || !canShare) return;
		busy = true;
		let text: string | null = null;
		try {
			text = await journal.exportMarkdown();
			if (!text) {
				journal.showNotice('Активного цикла нет.');
				return;
			}
			const filename = `mibt-telemetry-${epochMillisToIsoDate(Date.now())}.md`;
			const file = new File([text], filename, { type: 'text/markdown;charset=utf-8' });
			if (navigator.canShare?.({ files: [file] })) {
				await navigator.share({ files: [file], title: 'Бортовой журнал — телеметрия' });
			} else {
				await navigator.share({ text, title: 'Бортовой журнал — телеметрия' });
			}
			journal.showNotice('Файл отправлен.');
		} catch (err) {
			if ((err as { name?: string })?.name !== 'AbortError' && text) {
				triggerMarkdownDownload(text);
			}
		} finally {
			busy = false;
		}
	}
</script>

<ScreenColumn>
	<SectionCard>
		<p class="m3-body-text">
			Файл Markdown содержит суммы открытым текстом. Его можно сохранить или отправить через системное меню.
		</p>
		<button
			type="button"
			class="m3-btn m3-btn--filled m3-btn--full"
			disabled={busy || journal.ui.cycle === null}
			onclick={exportDownload}
		>
			Создать файл
		</button>
		{#if canShare}
			<button
				type="button"
				class="m3-btn m3-btn--tonal m3-btn--full"
				disabled={busy || journal.ui.cycle === null}
				onclick={exportShare}
			>
				Поделиться
			</button>
		{/if}
	</SectionCard>
</ScreenColumn>
