// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { POINT_C } from '../content/journalCanon';
import type { ReminderPlanEntity } from '../data/entities';

export function notificationsSupported(): boolean {
	return typeof window !== 'undefined' && 'Notification' in window;
}

export function hasNotificationPermission(): boolean {
	if (!notificationsSupported()) return false;
	return Notification.permission === 'granted';
}

export async function requestNotificationPermission(): Promise<boolean> {
	if (!notificationsSupported()) return false;
	if (Notification.permission === 'granted') return true;
	if (Notification.permission === 'denied') return false;
	try {
		const result = await Notification.requestPermission();
		return result === 'granted';
	} catch {
		return false;
	}
}

async function showSilentPointCNotification(): Promise<void> {
	if (!hasNotificationPermission()) return;
	const options: NotificationOptions = {
		body: POINT_C,
		silent: true,
		tag: 'mibt-point-c',
		data: { open: 'pointc' }
	};
	try {
		if ('serviceWorker' in navigator) {
			const reg = await navigator.serviceWorker.getRegistration();
			if (reg) {
				await reg.showNotification('Точка C', options);
				return;
			}
		}
		new Notification('Точка C', options);
	} catch {
		// Ignore notification dispatch failures when browser blocks background notifications.
	}
}

export function nextOccurrenceDelayMs(minuteOfDay: number, now: Date = new Date()): number {
	const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.trunc(minuteOfDay)));
	const target = new Date(
		now.getFullYear(),
		now.getMonth(),
		now.getDate(),
		Math.floor(clamped / 60),
		clamped % 60,
		0,
		0
	);
	if (target.getTime() <= now.getTime()) {
		target.setDate(target.getDate() + 1);
	}
	return target.getTime() - now.getTime();
}

/**
 * Schedules in-app silent Point C notifications while the PWA window stays open.
 * Returns a cleanup function that cancels all pending timers.
 */
export function startInAppReminderScheduler(plan: ReminderPlanEntity | null): () => void {
	if (typeof window === 'undefined' || !plan || !plan.enabled || !hasNotificationPermission()) {
		return () => {};
	}
	const timers = new Set<ReturnType<typeof setTimeout>>();
	let cancelled = false;

	const scheduleSlot = (minuteOfDay: number) => {
		if (cancelled) return;
		const delay = nextOccurrenceDelayMs(minuteOfDay);
		const id = setTimeout(() => {
			timers.delete(id);
			if (cancelled) return;
			void showSilentPointCNotification();
			scheduleSlot(minuteOfDay);
		}, delay);
		timers.add(id);
	};

	for (const minute of [plan.minute1, plan.minute2, plan.minute3]) {
		scheduleSlot(minute);
	}

	return () => {
		cancelled = true;
		for (const id of timers) clearTimeout(id);
		timers.clear();
	};
}
