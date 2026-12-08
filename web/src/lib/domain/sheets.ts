// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { hourlyRate, resistanceByShares } from './formulas';

export interface SourceInput {
	readonly netIncomeKopecks: bigint;
	readonly compensatoryNoiseKopecks: bigint;
	readonly contractHours: number;
	readonly frictionHours: number;
	readonly incomeShare: number;
	readonly hoursShare: number;
	readonly frictionScore: number;
}

export function sourceRate(source: SourceInput): number | null {
	return hourlyRate(
		source.netIncomeKopecks,
		source.compensatoryNoiseKopecks,
		source.contractHours,
		source.frictionHours
	);
}

export function sourceIndex(source: SourceInput): number | null {
	return resistanceByShares(source.frictionScore, source.hoursShare, source.incomeShare);
}

export interface SourceTotals {
	readonly netIncomeKopecks: bigint;
	readonly incomeShare: number;
	readonly hours: number;
	readonly hoursShare: number;
	readonly averageRateKopecks: number | null;
	readonly rowsAtLeastTwo: number;
}

/**
 * Portfolio rate is total clean money divided by total hours.
 * `rowsAtLeastTwo` counts sources whose Fᵢ is at least 2.
 */
export function sourceTotals(rows: readonly SourceInput[]): SourceTotals {
	const hours = rows.reduce((acc, r) => acc + r.contractHours + r.frictionHours, 0);
	const clean = rows.reduce((acc, r) => acc + (r.netIncomeKopecks - r.compensatoryNoiseKopecks), 0n);
	const netIncomeKopecks = rows.reduce((acc, r) => acc + r.netIncomeKopecks, 0n);
	const incomeShare = rows.reduce((acc, r) => acc + r.incomeShare, 0);
	const hoursShare = rows.reduce((acc, r) => acc + r.hoursShare, 0);
	const rowsAtLeastTwo = rows.filter((r) => (sourceIndex(r) ?? -Infinity) >= 2.0).length;
	return {
		netIncomeKopecks,
		incomeShare,
		hours,
		hoursShare,
		averageRateKopecks: hours <= 0.0 ? null : Number(clean) / hours,
		rowsAtLeastTwo
	};
}

export interface WorkInput {
	readonly resultShare: number;
	readonly hours: number;
	readonly hoursShare: number;
	readonly frictionScore: number;
}

export function workYieldRatio(item: WorkInput): number {
	return item.hoursShare === 0.0 ? 0.0 : item.resultShare / item.hoursShare;
}

export function workIndex(item: WorkInput): number {
	return resistanceByShares(item.frictionScore, item.hoursShare, item.resultShare) ?? 0.0;
}

export interface WorkTotals {
	readonly resultShare: number;
	readonly hours: number;
	readonly hoursShare: number;
}

export function workTotals(rows: readonly WorkInput[]): WorkTotals {
	return {
		resultShare: rows.reduce((acc, r) => acc + r.resultShare, 0),
		hours: rows.reduce((acc, r) => acc + r.hours, 0),
		hoursShare: rows.reduce((acc, r) => acc + r.hoursShare, 0)
	};
}

export function withDecision(label: string, decision: string): string {
	const own = decision.trim();
	return own.length === 0 ? label : `${label}\n${own}`;
}
