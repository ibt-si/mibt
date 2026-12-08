// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { eta } from './formulas';

export interface HolterMovement {
	readonly atMillis: number;
	readonly node: string;
	readonly amountKopecks: bigint;
}

export interface HolterMirror {
	readonly openedAtMillis: number;
	readonly amountKopecks: bigint;
}

/**
 * One row of the weekly Holter table.
 * `etaRatio` uses only U₁–U₄. Income and obligations stay in their own fields
 * and never enter the ratio.
 */
export interface HolterDayFigures {
	readonly label: string;
	/** ISO calendar date (YYYY-MM-DD), or null for the weekly total row. */
	readonly date: string | null;
	readonly incomeKopecks: bigint;
	readonly obligationsKopecks: bigint;
	readonly supportKopecks: bigint;
	readonly toolKopecks: bigint;
	readonly growthKopecks: bigint;
	readonly noiseKopecks: bigint;
	readonly doubleTariffKopecks: bigint;
	readonly etaRatio: number | null;
}

export interface HolterWeekFigures {
	readonly days: readonly HolterDayFigures[];
	readonly total: HolterDayFigures;
}

/** Converts epoch ms to YYYY-MM-DD in the given IANA timeZone (or local system zone if omitted). */
export function epochMillisToIsoDate(millis: number, timeZone?: string): string {
	const d = new Date(millis);
	if (timeZone) {
		const parts = new Intl.DateTimeFormat('en-CA', {
			timeZone,
			year: 'numeric',
			month: '2-digit',
			day: '2-digit'
		}).formatToParts(d);
		const y = parts.find((p) => p.type === 'year')?.value ?? '1970';
		const m = parts.find((p) => p.type === 'month')?.value ?? '01';
		const day = parts.find((p) => p.type === 'day')?.value ?? '01';
		return `${y}-${m}-${day}`;
	}
	const y = d.getFullYear().toString().padStart(4, '0');
	const m = (d.getMonth() + 1).toString().padStart(2, '0');
	const day = d.getDate().toString().padStart(2, '0');
	return `${y}-${m}-${day}`;
}

export function addIsoDays(isoDate: string, days: number): string {
	const [y, m, d] = isoDate.split('-').map(Number);
	const dt = new Date(Date.UTC(y, m - 1, d + days));
	const yy = dt.getUTCFullYear().toString().padStart(4, '0');
	const mm = (dt.getUTCMonth() + 1).toString().padStart(2, '0');
	const dd = dt.getUTCDate().toString().padStart(2, '0');
	return `${yy}-${mm}-${dd}`;
}

export function formatIsoDateDot(isoDate: string): string {
	const [y, m, d] = isoDate.split('-');
	if (!y || !m || !d) return isoDate;
	return `${d}.${m}.${y}`;
}

/**
 * Groups movements into consecutive weeks of seven calendar days.
 * The first day is the earliest movement or mirror bill, or `today` when the log is empty.
 * Weeks continue through `today`. η of a week is the ratio of the summed nodes, not an average of daily ratios.
 */
export function holterWeeks(params: {
	movements: readonly HolterMovement[];
	mirrors: readonly HolterMirror[];
	timeZone?: string;
	today: string;
	dayLabels: readonly string[];
	totalLabel: string;
}): HolterWeekFigures[] {
	const { movements, mirrors, timeZone, today, dayLabels, totalLabel } = params;
	if (dayLabels.length !== 7) {
		throw new Error('The journal week has seven day rows.');
	}

	const onDate = (millis: number) => epochMillisToIsoDate(millis, timeZone);

	const moveByDate = new Map<string, HolterMovement[]>();
	let minDate: string | null = null;
	let maxDate: string | null = null;

	for (const m of movements) {
		const d = onDate(m.atMillis);
		if (minDate === null || d < minDate) minDate = d;
		if (maxDate === null || d > maxDate) maxDate = d;
		const arr = moveByDate.get(d);
		if (arr) arr.push(m);
		else moveByDate.set(d, [m]);
	}

	const mirrorSumByDate = new Map<string, bigint>();
	for (const b of mirrors) {
		const d = onDate(b.openedAtMillis);
		if (minDate === null || d < minDate) minDate = d;
		if (maxDate === null || d > maxDate) maxDate = d;
		mirrorSumByDate.set(d, (mirrorSumByDate.get(d) ?? 0n) + b.amountKopecks);
	}

	const anchor = minDate ?? today;
	const last = maxDate !== null && maxDate > today ? maxDate : today;

	const weeks: HolterWeekFigures[] = [];
	let start = anchor;
	while (start <= last) {
		const days: HolterDayFigures[] = dayLabels.map((label, index) => {
			const date = addIsoDays(start, index);
			const dayMoves = moveByDate.get(date) ?? [];
			const sum = (node: string) =>
				dayMoves.reduce((acc, m) => (m.node === node ? acc + m.amountKopecks : acc), 0n);

			const support = sum('U1');
			const tool = sum('U2');
			const growth = sum('U3');
			const noise = sum('U4');

			return {
				label,
				date,
				incomeKopecks: sum('INCOME'),
				obligationsKopecks: sum('OBZ'),
				supportKopecks: support,
				toolKopecks: tool,
				growthKopecks: growth,
				noiseKopecks: noise,
				doubleTariffKopecks: mirrorSumByDate.get(date) ?? 0n,
				etaRatio: eta(support, tool, growth, noise)
			};
		});

		const incomeKopecks = days.reduce((a, d) => a + d.incomeKopecks, 0n);
		const obligationsKopecks = days.reduce((a, d) => a + d.obligationsKopecks, 0n);
		const supportKopecks = days.reduce((a, d) => a + d.supportKopecks, 0n);
		const toolKopecks = days.reduce((a, d) => a + d.toolKopecks, 0n);
		const growthKopecks = days.reduce((a, d) => a + d.growthKopecks, 0n);
		const noiseKopecks = days.reduce((a, d) => a + d.noiseKopecks, 0n);
		const doubleTariffKopecks = days.reduce((a, d) => a + d.doubleTariffKopecks, 0n);

		const total: HolterDayFigures = {
			label: totalLabel,
			date: null,
			incomeKopecks,
			obligationsKopecks,
			supportKopecks,
			toolKopecks,
			growthKopecks,
			noiseKopecks,
			doubleTariffKopecks,
			etaRatio: eta(supportKopecks, toolKopecks, growthKopecks, noiseKopecks)
		};

		weeks.push({ days, total });
		start = addIsoDays(start, 7);
	}
	return weeks;
}
