// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { safeTruncBigInt } from './money';

export type EtaBand = 'OVERHEATED' | 'WORKING' | 'PINCH';
export type FiZone = 'GREEN' | 'YELLOW' | 'RED';
export type Quadrant = 'CORE' | 'GROWTH_POINT' | 'HYGIENE' | 'FRICTION';
export type RunwayZone = 'CRITICAL' | 'VULNERABLE' | 'BELOW_NORM' | 'HIRE' | 'FREELANCE' | 'BUSINESS';
export type Circle = 'LOWER' | 'MIDDLE' | 'UPPER';
export type DebtStrategy = 'AVALANCHE' | 'SNOWBALL';

export interface NoiseBooking {
	readonly savePurchase: boolean;
	readonly openMirror: boolean;
}

export function bookNoise(cleanSheet: boolean, canFundMirror: boolean): NoiseBooking {
	if (cleanSheet) return { savePurchase: true, openMirror: true };
	return canFundMirror
		? { savePurchase: true, openMirror: true }
		: { savePurchase: false, openMirror: false };
}

export function chosenSpend(u1: bigint, u2: bigint, u3: bigint, u4: bigint): bigint {
	return u1 + u2 + u3 + u4;
}

export function eta(u1: bigint, u2: bigint, u3: bigint, u4: bigint): number | null {
	const total = chosenSpend(u1, u2, u3, u4);
	if (total === 0n) return null;
	return Number(u1 + u2 + u3) / Number(total);
}

export function etaBand(ratio: number): EtaBand {
	if (ratio < 0.7) return 'OVERHEATED';
	if (ratio <= 0.9) return 'WORKING';
	return 'PINCH';
}

export function etaBandLabel(band: EtaBand): string {
	switch (band) {
		case 'OVERHEATED':
			return 'меньше 70% — перегретый проводник';
		case 'WORKING':
			return '70–90% — рабочий режим, норма от 80%';
		case 'PINCH':
			return 'больше 90% — проверка на зажим Опоры';
	}
}

export function hourlyRate(
	netIncome: bigint,
	compensatoryNoise: bigint,
	contractHours: number,
	frictionHours: number
): number | null {
	const hours = contractHours + frictionHours;
	if (hours <= 0.0) return null;
	return Number(netIncome - compensatoryNoise) / hours;
}

export function resistanceByShares(
	friction: number,
	hoursShare: number,
	incomeShare: number
): number | null {
	if (incomeShare === 0.0) return null;
	return (friction * hoursShare) / (5.0 * incomeShare);
}

export function resistanceByRates(
	friction: number,
	averageRate: number,
	sourceRate: number
): number | null {
	if (sourceRate === 0.0) return null;
	return (friction / 5.0) * (averageRate / sourceRate);
}

export function fiZone(index: number): FiZone {
	if (index <= 1.0) return 'GREEN';
	if (index < 2.0) return 'YELLOW';
	return 'RED';
}

export function fiZoneLabel(zone: FiZone): string {
	switch (zone) {
		case 'GREEN':
			return 'Зелёная: оберегать';
		case 'YELLOW':
			return 'Жёлтая: снизить трение или поднять ставку';
		case 'RED':
			return 'Красная: пересобрать условия или спланировать выход';
	}
}

export function quadrant(yieldRatio: number, friction: number, index: number): Quadrant {
	if (index >= 2.0) return 'FRICTION';
	const tense = friction >= 6;
	const productive = yieldRatio >= 1.0;
	if (productive && !tense) return 'CORE';
	if (productive && tense) return 'GROWTH_POINT';
	if (!productive && !tense) return 'HYGIENE';
	return 'FRICTION';
}

export function quadrantLabel(q: Quadrant): string {
	switch (q) {
		case 'CORE':
			return 'I. Ядро';
		case 'GROWTH_POINT':
			return 'II. Точка роста';
		case 'HYGIENE':
			return 'III. Обязательная гигиена';
		case 'FRICTION':
			return 'IV. Трение';
	}
}

export function familyFoundation(
	sharedSupport: bigint,
	sharedTool: bigint,
	obligations: bigint
): bigint {
	return sharedSupport + sharedTool + obligations;
}

export function familyRemainder(income1: bigint, income2: bigint, foundation: bigint): bigint {
	return income1 + income2 - foundation;
}

export function carryingMinimum(support: bigint, tool: bigint, obligations: bigint): bigint {
	return support + tool + obligations;
}

export function runwayMonths(balance: bigint, minimum: bigint): number | null {
	if (minimum <= 0n) return null;
	return Number(balance) / Number(minimum);
}

export function runwayZone(months: number, profile: number): RunwayZone {
	if (months <= 0.0) return 'CRITICAL';
	if (months <= 3.0) return 'VULNERABLE';
	if (months >= profile && profile >= 24) return 'BUSINESS';
	if (months >= profile && profile >= 12) return 'FREELANCE';
	if (months >= profile && profile >= 6) return 'HIRE';
	return 'BELOW_NORM';
}

export function runwayZoneLabel(zone: RunwayZone, profile: number): string {
	switch (zone) {
		case 'CRITICAL':
			return '0 — критическая: любой сбой пробивает контур';
		case 'VULNERABLE':
			return 'До 3 месяцев — уязвимая: защищает от мелких аварий, не от потери дохода';
		case 'HIRE':
			return '6 месяцев — рабочая норма для найма';
		case 'FREELANCE':
			return '12 месяцев — норма для фриланса и независимых специалистов';
		case 'BUSINESS':
			return '24 месяца — норма для владельца бизнеса';
		case 'BELOW_NORM': {
			const norm =
				profile >= 24
					? '24 месяца — норма для владельца бизнеса'
					: profile >= 12
						? '12 месяцев — норма для фриланса и независимых специалистов'
						: '6 месяцев — рабочая норма для найма';
			return `Выше уязвимой зоны (до 3 месяцев), до нормы профиля ещё не дошло: ${norm}`;
		}
	}
}

export function weeklyTranche(emergencyMinimum: bigint): bigint {
	return emergencyMinimum / 4n;
}

export function weeklyTrancheRemainder(emergencyMinimum: bigint): bigint {
	return emergencyMinimum % 4n;
}

export function echelonHours(weekHours: number, share: number): number {
	return weekHours * share;
}

export function futureValue(payment: bigint, annualRate: number, periods: number): number {
	if (periods <= 0 || payment === 0n) return 0.0;
	if (annualRate === 0.0) return Number(payment) * periods;
	const periodRate = annualRate / 12.0;
	return Number(payment) * ((Math.pow(1.0 + periodRate, periods) - 1.0) / periodRate);
}

export function cohesion(transparency: number, word: number, gain: number): number {
	return (transparency + word + gain) / 3.0;
}

export function circleOf(
	index: number,
	transparency: number,
	word: number,
	gain: number
): Circle {
	if (index >= 7.5 && transparency >= 7 && word >= 7 && gain >= 7) return 'UPPER';
	if (index >= 5.0) return 'MIDDLE';
	return 'LOWER';
}

export function circleLabel(circle: Circle): string {
	switch (circle) {
		case 'LOWER':
			return 'Нижний круг';
		case 'MIDDLE':
			return 'Средний круг';
		case 'UPPER':
			return 'Верхний круг';
	}
}

export interface DebtInput {
	readonly name: string;
	readonly balance: bigint;
	readonly annualRatePercent: number;
	readonly minPayment: bigint;
	readonly extra: bigint;
}

export interface DebtMonth {
	readonly month: number;
	readonly focus: string;
	readonly payment: bigint;
	readonly remaining: bigint;
}

function minBigInt(a: bigint, b: bigint): bigint {
	return a < b ? a : b;
}

function targetDebt(debts: DebtInput[], strategy: DebtStrategy): DebtInput | null {
	const open = debts.filter((d) => d.balance > 0n);
	if (open.length === 0) return null;
	if (strategy === 'AVALANCHE') {
		return open.reduce((best, cur) =>
			cur.annualRatePercent > best.annualRatePercent ? cur : best
		);
	}
	return open.reduce((best, cur) => (cur.balance < best.balance ? cur : best));
}

export function amortize(
	debts: readonly DebtInput[],
	strategy: DebtStrategy,
	limit = 360
): DebtMonth[] {
	const state: DebtInput[] = debts.map((d) => ({ ...d }));
	const rows: DebtMonth[] = [];
	let month = 1;
	while (state.some((d) => d.balance > 0n) && month <= limit) {
		const focus = targetDebt(state, strategy);
		if (!focus) break;
		let payment = 0n;
		for (let i = 0; i < state.length; i++) {
			const debt = state[i];
			if (debt.balance <= 0n) continue;
			const interest = safeTruncBigInt((Number(debt.balance) * debt.annualRatePercent) / 100.0 / 12.0);
			const extra = debt.name === focus.name ? debt.extra : 0n;
			const due = minBigInt(debt.minPayment + extra, debt.balance + interest);
			const next = debt.balance + interest - due;
			state[i] = { ...debt, balance: next > 0n ? next : 0n };
			payment += due;
		}
		const remaining = state.reduce((acc, d) => acc + d.balance, 0n);
		rows.push({ month, focus: focus.name, payment, remaining });
		month += 1;
	}
	return rows;
}

export function splitCoupon(
	inflow: bigint,
	reinvest: number,
	support: number,
	crystal: number
): [bigint, bigint, bigint] {
	const part = (percent: number) => safeTruncBigInt((Number(inflow) * percent) / 100.0);
	return [part(reinvest), part(support), part(crystal)];
}

export function profileMonths(profile: string): number {
	switch (profile) {
		case 'FREELANCE':
			return 12;
		case 'BUSINESS':
			return 24;
		default:
			return 6;
	}
}
