// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

export type Letter = 'A' | 'B' | 'V';
export const LETTERS: readonly Letter[] = ['A', 'B', 'V'] as const;

export type RouteKind = 'BASIC' | 'EMERGENCY' | 'REPAIR_A' | 'REPAIR_B' | 'REPAIR_V';

export interface PhaseAnswers {
	readonly moneyCoversMonth: boolean;
	readonly noOverdue: boolean;
	readonly items: readonly Letter[];
}

export interface PlannedRoute {
	readonly kind: RouteKind;
	readonly weeks: readonly number[];
}

export function planRoute(answers: PhaseAnswers, fullCycleCompleted: boolean): PlannedRoute {
	if (answers.items.length !== 7) {
		throw new Error('В тесте семь пунктов.');
	}
	if (!answers.moneyCoversMonth || !answers.noOverdue) {
		return {
			kind: 'EMERGENCY',
			weeks: [1, 2, 8, 7, 3, 4, 5, 6, 9, 10, 11, 12]
		};
	}
	if (!fullCycleCompleted) {
		return {
			kind: 'BASIC',
			weeks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
		};
	}
	let a = 0;
	let b = 0;
	let v = 0;
	for (const letter of answers.items) {
		if (letter === 'A') a += 1;
		else if (letter === 'B') b += 1;
		else v += 1;
	}
	const top = Math.max(a, b, v);
	if (a === top) return { kind: 'REPAIR_A', weeks: [1, 2, 3, 4, 7] };
	if (b === top) return { kind: 'REPAIR_B', weeks: [3, 5, 6, 8, 9] };
	return { kind: 'REPAIR_V', weeks: [10, 11, 12] };
}

export function routeExplanation(answers: PhaseAnswers, fullCycleCompleted: boolean): string {
	const planned = planRoute(answers, fullCycleCompleted);
	let partOne: string;
	if (answers.moneyCoversMonth && answers.noOverdue) {
		partOne =
			'Оба признака части 1 — «да»: денег хватает на месяц базовой жизни и просроченных обязательств нет.';
	} else if (!answers.moneyCoversMonth && !answers.noOverdue) {
		partOne = 'Оба признака части 1 — «нет».';
	} else if (!answers.moneyCoversMonth) {
		partOne = 'Первый признак части 1 — «нет»: денег не хватает на месяц базовой жизни.';
	} else {
		partOne = 'Второй признак части 1 — «нет»: есть просроченные обязательства.';
	}

	if (planned.kind === 'BASIC') {
		return `${partOne} Полный цикл ещё не пройден, поэтому выбран маршрут 1. Базовый цикл: недели 1–12 подряд.`;
	}
	if (planned.kind === 'EMERGENCY') {
		return `${partOne} Хотя бы один признак части 1 — «нет», поэтому выбран маршрут 2. Аварийный контур: недели 1 → 2 → 8 → 7, затем возврат к неделе 3 и дальше по порядку.`;
	}

	let a = 0;
	let b = 0;
	let v = 0;
	for (const letter of answers.items) {
		if (letter === 'A') a += 1;
		else if (letter === 'B') b += 1;
		else v += 1;
	}
	const top = Math.max(a, b, v);
	const tied = [a, b, v].filter((n) => n === top).length > 1;
	const set =
		planned.kind === 'REPAIR_A'
			? 'недели 1, 2, 3, 4, 7'
			: planned.kind === 'REPAIR_B'
				? 'недели 3, 5, 6, 8, 9'
				: 'недели 10, 11, 12';
	const letters =
		planned.kind === 'REPAIR_A' ? '«А»' : planned.kind === 'REPAIR_B' ? '«Б»' : '«В»';
	const choice = tied
		? `Число ведущих ответов совпало. Если есть сомнение между двумя маршрутами, выбирается более осторожный. Поэтому ${set}.`
		: `Больше ответов ${letters}: ${set}.`;
	return `${partOne} Полный цикл уже пройден, нужен ремонт. ${choice}`;
}

export function routeTitle(kind: RouteKind): string {
	switch (kind) {
		case 'BASIC':
			return 'Маршрут 1. Базовый цикл';
		case 'EMERGENCY':
			return 'Маршрут 2. Аварийный контур';
		case 'REPAIR_A':
			return 'Маршрут 3. Точечный ремонт, больше ответов А';
		case 'REPAIR_B':
			return 'Маршрут 3. Точечный ремонт, больше ответов Б';
		case 'REPAIR_V':
			return 'Маршрут 3. Точечный ремонт, больше ответов В';
	}
}

export function isRouteKind(value: string): value is RouteKind {
	return (
		value === 'BASIC' ||
		value === 'EMERGENCY' ||
		value === 'REPAIR_A' ||
		value === 'REPAIR_B' ||
		value === 'REPAIR_V'
	);
}

export function repairWeekForMarker(marker: number): number {
	switch (marker) {
		case 1:
			return 1;
		case 2:
			return 3;
		case 3:
			return 4;
		case 4:
			return 7;
		case 5:
			return 12;
		default:
			return 1;
	}
}
