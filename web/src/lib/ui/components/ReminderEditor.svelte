<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { buildPointCRemindersIcs, downloadTextFile } from '../../platform/ics';
	import {
		hasNotificationPermission,
		notificationsSupported,
		requestNotificationPermission
	} from '../../platform/reminders';
	import { journal } from '../../state/journal.svelte';
	import SwitchRow from './SwitchRow.svelte';
	import TimePickerField from './TimePickerField.svelte';

	interface Props {
		showHeader?: boolean;
	}

	let { showHeader = true }: Props = $props();

	let saved = $derived(journal.ui.reminders);
	let enabled = $state(false);
	let first = $state(9 * 60);
	let second = $state(14 * 60);
	let third = $state(20 * 60);
	let syncKey = $state('');

	$effect(() => {
		const key = saved
			? `${saved.enabled}:${saved.minute1}:${saved.minute2}:${saved.minute3}`
			: 'null';
		if (key !== syncKey) {
			syncKey = key;
			enabled = saved?.enabled ?? false;
			first = saved?.minute1 ?? 9 * 60;
			second = saved?.minute2 ?? 14 * 60;
			third = saved?.minute3 ?? 20 * 60;
		}
	});

	async function handleToggle(on: boolean) {
		if (!on) {
			enabled = false;
			return;
		}
		if (!notificationsSupported()) {
			enabled = true;
			return;
		}
		if (!hasNotificationPermission()) {
			const granted = await requestNotificationPermission();
			if (granted) {
				enabled = true;
			} else {
				journal.showNotice('Нет разрешения на уведомления. Можно добавить напоминания в календарь (.ics).');
			}
			return;
		}
		enabled = true;
	}

	async function save() {
		await journal.saveReminders({
			id: 1,
			enabled,
			minute1: first,
			minute2: second,
			minute3: third
		});
	}

	function exportIcs() {
		const content = buildPointCRemindersIcs([first, second, third]);
		downloadTextFile('mibt-point-c-reminders.ics', content, 'text/calendar;charset=utf-8');
		journal.showNotice('Файл календаря (.ics) сохранён.');
	}
</script>

{#if showHeader}
	<h3 class="m3-title-large-emphasized" style:padding-top="var(--mibt-space-sm-compact)">
		Три бесшумных напоминания
	</h3>
{/if}
<p class="m3-meta-text">По сигналу — вес в стопах, выдох и вопрос Точки C.</p>
<SwitchRow label="Напоминания включены" checked={enabled} onCheckedChange={handleToggle} />
<TimePickerField
	label="Первое напоминание"
	minuteOfDay={first}
	{enabled}
	onPick={(m) => (first = m)}
/>
<TimePickerField
	label="Второе напоминание"
	minuteOfDay={second}
	{enabled}
	onPick={(m) => (second = m)}
/>
<TimePickerField
	label="Третье напоминание"
	minuteOfDay={third}
	{enabled}
	onPick={(m) => (third = m)}
/>
<!-- Android parity: Save button stays disabled while reminders are switched off. -->
<button type="button" class="m3-btn m3-btn--tonal m3-btn--full" disabled={!enabled} onclick={save}>
	Сохранить напоминания
</button>
<button type="button" class="m3-btn m3-btn--outlined m3-btn--full" onclick={exportIcs}>
	Добавить напоминания в календарь (.ics)
</button>
<p class="m3-meta-text">
	В браузере уведомления работают, пока приложение открыто; для фоновых напоминаний ОС используйте файл календаря.
</p>
