// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { addIsoDays, holterWeeks, type HolterMovement } from './holter';

const start = '2026-11-02';
const labels = ['День 1', 'День 2', 'День 3', 'День 4', 'День 5', 'День 6', 'День 7'];

function at(dayOffset: number): number {
	const iso = addIsoDays(start, dayOffset);
	return Date.parse(`${iso}T12:00:00Z`);
}

function move(dayOffset: number, node: string, amount: bigint): HolterMovement {
	return { atMillis: at(dayOffset), node, amountKopecks: amount };
}

describe('HolterWeek', () => {
	it('day and week eta exclude obligations and income', () => {
		const weeks = holterWeeks({
			movements: [
				move(0, 'U1', 60_000_00n),
				move(0, 'U2', 20_000_00n),
				move(0, 'U3', 10_000_00n),
				move(0, 'U4', 110_000_00n),
				move(0, 'OBZ', 25_000_00n),
				move(0, 'INCOME', 200_000_00n)
			],
			mirrors: [{ openedAtMillis: at(0), amountKopecks: 10_000_00n }],
			timeZone: 'UTC',
			today: start,
			dayLabels: labels,
			totalLabel: 'Итого за неделю'
		});
		expect(weeks).toHaveLength(1);
		const day = weeks[0].days[0];
		expect(day.label).toBe('День 1');
		expect(day.incomeKopecks).toBe(200_000_00n);
		expect(day.obligationsKopecks).toBe(25_000_00n);
		expect(day.doubleTariffKopecks).toBe(10_000_00n);
		expect(day.etaRatio).toBeCloseTo(0.45, 9);
		expect(weeks[0].days[1].etaRatio).toBeNull();
		const total = weeks[0].total;
		expect(total.label).toBe('Итого за неделю');
		expect(total.date).toBeNull();
		expect(total.etaRatio).toBeCloseTo(0.45, 9);
		expect(total.obligationsKopecks).toBe(25_000_00n);
	});

	it('week eta uses sums rather than mean of daily ratios', () => {
		const weeks = holterWeeks({
			movements: [
				move(0, 'U1', 10_000_00n),
				move(0, 'U4', 10_000_00n),
				move(1, 'U4', 10_000_00n)
			],
			mirrors: [],
			timeZone: 'UTC',
			today: addIsoDays(start, 1),
			dayLabels: labels,
			totalLabel: 'Итого за неделю'
		});
		expect(weeks).toHaveLength(1);
		expect(weeks[0].days[0].etaRatio).toBeCloseTo(0.5, 9);
		expect(weeks[0].days[1].etaRatio).toBeCloseTo(0.0, 9);
		expect(weeks[0].total.etaRatio).toBeCloseTo(10_000_00 / 30_000_00, 9);
	});

	it('eighth calendar day opens the next week', () => {
		const weeks = holterWeeks({
			movements: [move(0, 'U1', 1_00n), move(7, 'U4', 4_00n)],
			mirrors: [],
			timeZone: 'UTC',
			today: addIsoDays(start, 7),
			dayLabels: labels,
			totalLabel: 'Итого за неделю'
		});
		expect(weeks).toHaveLength(2);
		expect(weeks[0].days[0].date).toBe(start);
		expect(weeks[1].days[0].date).toBe(addIsoDays(start, 7));
		expect(weeks[0].total.supportKopecks).toBe(1_00n);
		expect(weeks[0].total.noiseKopecks).toBe(0n);
		expect(weeks[1].total.noiseKopecks).toBe(4_00n);
		expect(weeks[0].total.etaRatio).toBeCloseTo(1.0, 9);
		expect(weeks[1].total.etaRatio).toBeCloseTo(0.0, 9);
	});
});
