// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { JournalCanon } from '../content/journalCanon';
import {
	amortize,
	bookNoise,
	carryingMinimum,
	circleOf,
	cohesion,
	eta,
	etaBand,
	familyFoundation,
	familyRemainder,
	fiZone,
	futureValue,
	hourlyRate,
	quadrant,
	resistanceByShares,
	runwayMonths,
	runwayZone,
	runwayZoneLabel,
	splitCoupon,
	weeklyTranche,
	weeklyTrancheRemainder
} from './formulas';
import { formatRubles, safeTruncBigInt } from './money';
import {
	planRoute,
	repairWeekForMarker,
	routeExplanation,
	type Letter
} from './routePlanner';

describe('JournalRules', () => {
	it('eta matches chapter', () => {
		const ratio = eta(60_000_00n, 20_000_00n, 10_000_00n, 110_000_00n);
		expect(ratio).toBeCloseTo(0.45, 9);
		expect(etaBand(ratio!)).toBe('OVERHEATED');
		expect(etaBand(0.8)).toBe('WORKING');
		expect(etaBand(0.91)).toBe('PINCH');
	});

	it('obligations stay outside eta', () => {
		const afterDebt = eta(60_000_00n, 20_000_00n, 10_000_00n, 85_000_00n);
		expect(afterDebt).toBeCloseTo(90_000_00 / 175_000_00, 9);
	});

	it('hourly rates and resistance match portfolio', () => {
		expect(hourlyRate(100_000_00n, 0n, 25.0, 0.0)).toBeCloseTo(400_000.0, 2);
		expect(hourlyRate(150_000_00n, 15_000_00n, 75.0, 0.0)).toBeCloseTo(180_000.0, 2);
		expect(resistanceByShares(2, 2.0, 5.0)).toBeCloseTo(0.16, 9);
		expect(resistanceByShares(4, 28.0, 45.0)).toBeCloseTo(0.497777, 4);
		expect(resistanceByShares(9, 70.0, 50.0)).toBeCloseTo(2.52, 9);
		expect(fiZone(0.16)).toBe('GREEN');
		expect(fiZone(1.4)).toBe('YELLOW');
		expect(fiZone(2.52)).toBe('RED');
		expect(resistanceByShares(3, 10.0, 0.0)).toBeNull();
	});

	it('high resistance forces friction quadrant', () => {
		expect(quadrant(2.0, 2, 2.0)).toBe('FRICTION');
		expect(quadrant(1.2, 3, 0.4)).toBe('CORE');
		expect(quadrant(1.2, 7, 1.2)).toBe('GROWTH_POINT');
		expect(quadrant(0.4, 2, 0.8)).toBe('HYGIENE');
	});

	it('family remainder and runway', () => {
		const foundation = familyFoundation(100_000_00n, 15_000_00n, 25_000_00n);
		expect(foundation).toBe(140_000_00n);
		expect(familyRemainder(175_000_00n, 115_000_00n, foundation)).toBe(150_000_00n);
		const minimum = carryingMinimum(110_000_00n, 15_000_00n, 25_000_00n);
		expect(minimum).toBe(150_000_00n);
		expect(runwayMonths(75_000_00n, minimum)).toBeCloseTo(0.5, 9);
		expect(weeklyTranche(95_000_00n)).toBe(23_750_00n);
	});

	it('future value matches chapter illustration', () => {
		expect(Math.abs(futureValue(10_000_00n, 0.1, 36) / 100.0 - 417_818.0)).toBeLessThanOrEqual(1.0);
		expect(Math.abs(futureValue(10_000_00n, 0.1, 240) / 100.0 - 7_593_688.0)).toBeLessThanOrEqual(
			1.0
		);
	});

	it('cohesion needs every axis for the upper circle', () => {
		expect(circleOf(cohesion(8, 8, 8), 8, 8, 8)).toBe('UPPER');
		expect(circleOf(cohesion(9, 9, 6), 9, 9, 6)).toBe('MIDDLE');
		expect(circleOf(cohesion(4, 4, 4), 4, 4, 4)).toBe('LOWER');
	});

	it('avalanche targets the highest rate', () => {
		const rows = amortize(
			[
				{
					name: 'карта',
					balance: 120_000_00n,
					annualRatePercent: 29.9,
					minPayment: 6_000_00n,
					extra: 19_000_00n
				},
				{
					name: 'кредит',
					balance: 450_000_00n,
					annualRatePercent: 19.5,
					minPayment: 14_000_00n,
					extra: 0n
				}
			],
			'AVALANCHE',
			1
		);
		expect(rows[0].focus).toBe('карта');
	});

	it('clean sheet opens mirror and unfunded noise does not save', () => {
		expect(bookNoise(true, false)).toEqual({ savePurchase: true, openMirror: true });
		expect(bookNoise(false, true)).toEqual({ savePurchase: true, openMirror: true });
		expect(bookNoise(false, false)).toEqual({ savePurchase: false, openMirror: false });
	});

	it('routes follow part one and cautious tie break', () => {
		const yes: Letter[] = ['V', 'V', 'V', 'V', 'V', 'V', 'V'];
		expect(planRoute({ moneyCoversMonth: true, noOverdue: true, items: yes }, false).weeks).toEqual(
			[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
		);
		expect(planRoute({ moneyCoversMonth: false, noOverdue: true, items: yes }, true).weeks).toEqual(
			[1, 2, 8, 7, 3, 4, 5, 6, 9, 10, 11, 12]
		);
		const tieAb: Letter[] = ['A', 'A', 'A', 'B', 'B', 'B', 'V'];
		expect(planRoute({ moneyCoversMonth: true, noOverdue: true, items: tieAb }, true).kind).toBe(
			'REPAIR_A'
		);
		const tieBv: Letter[] = ['B', 'B', 'B', 'V', 'V', 'V', 'A'];
		expect(planRoute({ moneyCoversMonth: true, noOverdue: true, items: tieBv }, true).kind).toBe(
			'REPAIR_B'
		);
		const mostlyV: Letter[] = ['V', 'V', 'V', 'V', 'A', 'B', 'B'];
		expect(planRoute({ moneyCoversMonth: true, noOverdue: true, items: mostlyV }, true).weeks).toEqual([
			10, 11, 12
		]);
	});

	it('runway zones follow journal bands', () => {
		expect(runwayZone(0.0, 6)).toBe('CRITICAL');
		expect(runwayZone(0.5, 12)).toBe('VULNERABLE');
		expect(runwayZone(3.0, 6)).toBe('VULNERABLE');
		expect(runwayZone(4.0, 6)).toBe('BELOW_NORM');
		expect(runwayZone(8.0, 6)).toBe('HIRE');
		expect(runwayZone(8.0, 12)).toBe('BELOW_NORM');
		expect(runwayZone(12.0, 12)).toBe('FREELANCE');
		expect(runwayZone(14.0, 24)).toBe('BELOW_NORM');
		expect(runwayZone(24.0, 24)).toBe('BUSINESS');
		expect(runwayZoneLabel('BELOW_NORM', 12)).toContain('фриланса');
		expect(runwayZoneLabel('BELOW_NORM', 12)).not.toContain('найма');
		expect(weeklyTrancheRemainder(95_000_01n)).toBe(1n);
		expect(weeklyTranche(95_000_01n)).toBe(23_750_00n);
	});

	it('route explanation names the cautious tie', () => {
		const tie: Letter[] = ['A', 'A', 'A', 'B', 'B', 'B', 'V'];
		const text = routeExplanation({ moneyCoversMonth: true, noOverdue: true, items: tie }, true);
		expect(text).toContain('более осторожный');
		expect(text).toContain('1, 2, 3, 4, 7');
		const emergency = routeExplanation(
			{ moneyCoversMonth: false, noOverdue: true, items: ['V', 'V', 'V', 'V', 'V', 'V', 'V'] },
			true
		);
		expect(emergency).toContain('Аварийный контур');
	});

	it('canon texts match journal on flagged lines', () => {
		expect(JournalCanon.week(6).title).toBe('Семейный контур: два оператора');
		expect(JournalCanon.weeks.map((w) => w.title).join(', ')).not.toContain('лодк');
		expect(JournalCanon.items[0].a).toContain('надо быстрее нажать кнопку и не думать');
		expect(JournalCanon.items[2].a).toContain('чтобы оправдать цифру');
		expect(JournalCanon.items[2].v).toContain('не с кем встать в один ряд');
		expect(JournalCanon.items[4].b).toContain('Планирование жёсткое');
		expect(JournalCanon.items[5].prompt).toContain('с другими людьми');
		expect(JournalCanon.items[6].b).toContain('надо закрыть ипотеку');
		expect(JournalCanon.week(3).calculation).toContain('× 100%');
		expect(JournalCanon.week(5).calculation).toContain('Реальная ставка часа S');
		expect(JournalCanon.week(5).calculation).not.toContain('Настоящая цена');
		expect(JournalCanon.week(11).title).toContain('потолка одиночки');
		expect(JournalCanon.week(12).title).toContain('то, что остаётся после нас');
		expect(JournalCanon.scripts.some((s) => s.body.includes('не приведён'))).toBe(false);
		expect(JournalCanon.scripts.find((s) => s.title === 'Я пока не знаю')!.quoted).toBe(true);
		expect(JournalCanon.howToUse[0].startsWith('Журнал — рабочий инструмент')).toBe(true);
		expect(JournalCanon.items).toHaveLength(7);
	});

	it('speech scripts are split by chapter and quoted', () => {
		const bare = /^Скрипт \d+ главы$/;
		expect(JournalCanon.scripts.some((s) => bare.test(s.title))).toBe(false);
		const titled = /^Скрипт \d+ главы \d+\. .+/;
		const nine = JournalCanon.scripts.filter((s) => titled.test(s.title));
		const expected = [
			'Скрипт 2 главы 4. Плановая индексация цены для старых клиентов',
			'Скрипт 3 главы 4. Чистое расцепление с контрагентом-тромбом (красная зона)',
			'Скрипт 1 главы 5. Спокойный отказ от неоплачиваемой переработки через «Развилку приоритетов»',
			'Скрипт 2 главы 5. Переговоры о повышении компенсации на основе вклада (алгоритм из 4 шагов)',
			'Скрипт 1 главы 6. Предложение перейти на двухконтурную архитектуру (как начать разговор без сопротивления)',
			'Скрипт 1 главы 9. Декларация Горизонта тишины на старте ветви',
			'Скрипт 4 главы 9. Спокойное списание мёртвой ветви',
			'Скрипт 4 главы 10. Разговор о паспорте с близким человеком',
			'Скрипт 3 главы 12. Ежеквартальный аудит Кристалла смысла: проверка сухого остатка'
		];
		expect(nine.map((s) => s.title)).toEqual(expected);
		expect(nine.every((s) => s.quoted)).toBe(true);
		const refusal = nine.find((s) => s.title.startsWith('Скрипт 1 главы 5.'))!;
		expect(refusal.body).toContain('Вариант А —');
		expect(refusal.body).toContain('Вариант Б —');
		expect(refusal.body).toContain('Вариант В —');
		expect(refusal.body).toContain('Вариант Г —');
		const audit = nine.find((s) => s.title.startsWith('Скрипт 3 главы 12.'))!;
		expect(audit.body).toContain('U₁');
		expect(audit.body).toContain('U₂');
	});

	it('week steps name chapter after every script reference', () => {
		const truncated = /скрипт\S* \d+ главы(?! \d)/;
		const offenders = JournalCanon.weeks.flatMap((w) =>
			w.steps.filter((s) => truncated.test(s))
		);
		expect(offenders).toEqual([]);
	});

	it('marker repair addresses the week that built the node', () => {
		expect(repairWeekForMarker(1)).toBe(1);
		expect(repairWeekForMarker(2)).toBe(3);
		expect(repairWeekForMarker(3)).toBe(4);
		expect(repairWeekForMarker(4)).toBe(7);
		expect(repairWeekForMarker(5)).toBe(12);
		expect(formatRubles(4_700_00n)).toContain('4');
		expect(formatRubles(900_00n).startsWith('−')).toBe(false);
	});

	it('handles non-finite and extreme numeric inputs without throwing RangeError', () => {
		expect(safeTruncBigInt(Number.NaN)).toBe(0n);
		expect(safeTruncBigInt(Number.POSITIVE_INFINITY)).toBe(9223372036854775807n);
		expect(safeTruncBigInt(Number.NEGATIVE_INFINITY)).toBe(-9223372036854775808n);
		expect(safeTruncBigInt(1e308)).toBe(9223372036854775807n);
		expect(() => splitCoupon(10_000_00n, 1e308, Number.NaN, -1e308)).not.toThrow();
		expect(() =>
			amortize(
				[
					{
						name: 'Extreme',
						balance: 100_000_00n,
						annualRatePercent: 1e308,
						minPayment: 1_000_00n,
						extra: 0n
					}
				],
				'AVALANCHE',
				3
			)
		).not.toThrow();
	});
});
