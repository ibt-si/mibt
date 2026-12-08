// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { quadrant } from './formulas';
import {
	sourceIndex,
	sourceTotals,
	withDecision,
	workTotals,
	workYieldRatio,
	type SourceInput,
	type WorkInput
} from './sheets';

describe('SheetTotals', () => {
	it('portfolio average and red rows match chapter', () => {
		const rows: SourceInput[] = [
			{
				netIncomeKopecks: 15_000_00n,
				compensatoryNoiseKopecks: 0n,
				contractHours: 4.0,
				frictionHours: 0.0,
				incomeShare: 5.0,
				hoursShare: 2.0,
				frictionScore: 2
			},
			{
				netIncomeKopecks: 135_000_00n,
				compensatoryNoiseKopecks: 0n,
				contractHours: 56.0,
				frictionHours: 0.0,
				incomeShare: 45.0,
				hoursShare: 28.0,
				frictionScore: 4
			},
			{
				netIncomeKopecks: 150_000_00n,
				compensatoryNoiseKopecks: 0n,
				contractHours: 140.0,
				frictionHours: 0.0,
				incomeShare: 50.0,
				hoursShare: 70.0,
				frictionScore: 9
			}
		];
		expect(sourceIndex(rows[0])).toBeCloseTo(0.16, 9);
		expect(sourceIndex(rows[2])).toBeCloseTo(2.52, 9);
		const total = sourceTotals(rows);
		expect(total.netIncomeKopecks).toBe(300_000_00n);
		expect(total.incomeShare).toBeCloseTo(100.0, 9);
		expect(total.hours).toBeCloseTo(200.0, 9);
		expect(total.hoursShare).toBeCloseTo(100.0, 9);
		expect(total.averageRateKopecks).toBeCloseTo(1_500_00, 6);
		expect(total.rowsAtLeastTwo).toBe(1);
	});

	it('compensatory noise lowers portfolio rate', () => {
		const row: SourceInput = {
			netIncomeKopecks: 150_000_00n,
			compensatoryNoiseKopecks: 15_000_00n,
			contractHours: 75.0,
			frictionHours: 0.0,
			incomeShare: 100.0,
			hoursShare: 100.0,
			frictionScore: 10
		};
		expect(sourceIndex(row)).toBeCloseTo(2.0, 9);
		const total = sourceTotals([row]);
		expect(total.averageRateKopecks).toBeCloseTo(1_800_00, 2);
		expect(total.rowsAtLeastTwo).toBe(1);
	});

	it('empty portfolio has no average rate', () => {
		expect(sourceTotals([]).averageRateKopecks).toBeNull();
		expect(sourceTotals([]).rowsAtLeastTwo).toBe(0);
	});

	it('work totals keep shares and control rule forces friction', () => {
		const heavy: WorkInput = { resultShare: 40.0, hours: 20.0, hoursShare: 10.0, frictionScore: 2 };
		const light: WorkInput = { resultShare: 60.0, hours: 30.0, hoursShare: 90.0, frictionScore: 3 };
		expect(quadrant(workYieldRatio(heavy), heavy.frictionScore, 2.0)).toBe('FRICTION');
		const total = workTotals([heavy, light]);
		expect(total.resultShare).toBeCloseTo(100.0, 9);
		expect(total.hours).toBeCloseTo(50.0, 9);
		expect(total.hoursShare).toBeCloseTo(100.0, 9);
	});

	it('decision stays separate from computed label', () => {
		expect(withDecision('Зелёная: оберегать', '  ')).toBe('Зелёная: оберегать');
		expect(withDecision('I. Ядро', ' оставить ')).toBe('I. Ядро\nоставить');
	});
});
