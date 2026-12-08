// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { POINT_C } from '../content/journalCanon';
import { echelonHours } from '../domain/formulas';

function pad2(n: number): string {
	return String(n).padStart(2, '0');
}

function formatLocalStamp(date: Date): string {
	return (
		`${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}` +
		`T${pad2(date.getHours())}${pad2(date.getMinutes())}${pad2(date.getSeconds())}`
	);
}

function formatUtcStamp(date: Date): string {
	return (
		`${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}` +
		`T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`
	);
}

function escapeIcsText(text: string): string {
	return text
		.replace(/\\/g, '\\\\')
		.replace(/;/g, '\\;')
		.replace(/,/g, '\\,')
		.replace(/\r?\n/g, '\\n');
}

function buildCalendar(events: string[]): string {
	return [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		'PRODID:-//MiBT//Bortovoy Zhurnal//RU',
		'CALSCALE:GREGORIAN',
		...events,
		'END:VCALENDAR',
		''
	].join('\r\n');
}

function buildEvent(opts: {
	uid: string;
	stamp: Date;
	start: Date;
	end: Date;
	summary: string;
	description?: string;
	rrule?: string;
	withAlarm?: boolean;
}): string {
	const lines = [
		'BEGIN:VEVENT',
		`UID:${opts.uid}`,
		`DTSTAMP:${formatUtcStamp(opts.stamp)}`,
		`DTSTART:${formatLocalStamp(opts.start)}`,
		`DTEND:${formatLocalStamp(opts.end)}`,
		`SUMMARY:${escapeIcsText(opts.summary)}`
	];
	if (opts.description) {
		lines.push(`DESCRIPTION:${escapeIcsText(opts.description)}`);
	}
	if (opts.rrule) {
		lines.push(`RRULE:${opts.rrule}`);
	}
	if (opts.withAlarm) {
		lines.push(
			'BEGIN:VALARM',
			'TRIGGER:PT0S',
			'ACTION:DISPLAY',
			`DESCRIPTION:${escapeIcsText(opts.description ?? opts.summary)}`,
			'END:VALARM'
		);
	}
	lines.push('END:VEVENT');
	return lines.join('\r\n');
}

/** Tomorrow at 09:00 local time: 3 blocks for 60% Ядро / 30% Рост / 10% Поиск. */
export function buildFanIcs(weekHours: number, now: Date = new Date()): string {
	const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0, 0, 0);
	const items: readonly [string, string, number][] = [
		['core', 'MiBT ядро', echelonHours(weekHours, 0.6)],
		['growth', 'MiBT рост', echelonHours(weekHours, 0.3)],
		['search', 'MiBT поиск', echelonHours(weekHours, 0.1)]
	];
	const events = items.map(([slug, summary, hours]) => {
		const durationMs = Math.max(15 * 60_000, Math.round(hours * 3_600_000));
		const end = new Date(start.getTime() + durationMs);
		return buildEvent({
			uid: `mibt-fan-${slug}-${start.getTime()}@mibt.local`,
			stamp: now,
			start,
			end,
			summary
		});
	});
	return buildCalendar(events);
}

/** Next Monday at 09:00 local time: protected hours for Кристалл смысла. */
export function buildCrystalIcs(hours: number, now: Date = new Date()): string {
	// JS getDay(): 0 = Sun, 1 = Mon, ..., 6 = Sat -> ISO 1..7 (Mon..Sun)
	const isoDow = now.getDay() === 0 ? 7 : now.getDay();
	const daysUntilNextMonday = 8 - isoDow;
	const start = new Date(
		now.getFullYear(),
		now.getMonth(),
		now.getDate() + daysUntilNextMonday,
		9,
		0,
		0,
		0
	);
	const durationMs = Math.max(15 * 60_000, Math.round((hours > 0 ? hours : 2) * 3_600_000));
	const end = new Date(start.getTime() + durationMs);
	const event = buildEvent({
		uid: `mibt-crystal-${start.getTime()}@mibt.local`,
		stamp: now,
		start,
		end,
		summary: 'MiBT Кристалл смысла'
	});
	return buildCalendar([event]);
}

/** Daily recurring Point C reminders (3 silent VALARM entries). */
export function buildPointCRemindersIcs(
	minutes: readonly [number, number, number],
	now: Date = new Date()
): string {
	const events = minutes.map((minuteOfDay, idx) => {
		const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.trunc(minuteOfDay)));
		const hour = Math.floor(clamped / 60);
		const minute = clamped % 60;
		const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0);
		const end = new Date(start.getTime() + 5 * 60_000);
		return buildEvent({
			uid: `mibt-pointc-${idx + 1}@mibt.local`,
			stamp: now,
			start,
			end,
			summary: 'Точка C',
			description: POINT_C,
			rrule: 'FREQ=DAILY',
			withAlarm: true
		});
	});
	return buildCalendar(events);
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
	const blob = new Blob([content], { type: mimeType });
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = filename;
	document.body.appendChild(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
