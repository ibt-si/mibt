// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { BlankCanon } from '../content/blanks';
import { exportTelemetry, type TelemetrySnapshot } from './telemetryMarkdown';

function baseSnapshot(overrides: Partial<TelemetrySnapshot> = {}): TelemetrySnapshot {
	return {
		cycle: {
			id: 1,
			startedAt: 0,
			completedAt: null,
			routeKind: 'BASIC',
			weekOrder: '1,2,3',
			status: 'ACTIVE',
			fullCycleCompleted: false,
			vacation: false,
			currency: 'RUB'
		},
		test: null,
		attempts: [],
		calibration: [],
		diary: [],
		wells: [],
		spends: [],
		bills: [],
		sources: [],
		rehearsals: [],
		work: [],
		hours: [],
		family: null,
		rest: null,
		debts: [],
		crisis: null,
		quarantines: [],
		tranches: [],
		branches: [],
		channels: [],
		passport: null,
		people: [],
		position: null,
		rings: [],
		maintenance: [],
		markers: [],
		...overrides
	};
}

describe('TelemetryMarkdown', () => {
	it('export contains entered amount and canonical blank headings', () => {
		const text = exportTelemetry(
			baseSnapshot({
				spends: [
					{
						id: 1,
						cycleId: 1,
						atMillis: 0,
						node: 'U4',
						amountKopecks: 4_700_00n,
						note: 'корзина',
						cleanSheet: false
					}
				]
			}),
			undefined,
			'UTC'
		);
		expect(text).toContain('4700');
		expect(text).toContain('открытым текстом');
		expect(text).toContain(`## ${BlankCanon.phaseDiary.title}`);
		expect(text).toContain(`## ${BlankCanon.pointC.title}`);
		expect(text).toContain(`## ${BlankCanon.holter.title}`);
		expect(text).toContain(`## ${BlankCanon.sources.title}`);
		expect(text).toContain(`## ${BlankCanon.work.title}`);
	});

	it('export uses the cycle currency', () => {
		const text = exportTelemetry(
			baseSnapshot({
				cycle: {
					id: 1,
					startedAt: 0,
					completedAt: null,
					routeKind: 'BASIC',
					weekOrder: '1,2,3',
					status: 'ACTIVE',
					fullCycleCompleted: false,
					vacation: false,
					currency: 'BTC'
				},
				spends: [
					{
						id: 1,
						cycleId: 1,
						atMillis: 0,
						node: 'U1',
						amountKopecks: 50_000_000n,
						note: '',
						cleanSheet: false
					}
				]
			}),
			undefined,
			'UTC'
		);
		expect(text).toContain('0,50000000 ₿');
	});
});
