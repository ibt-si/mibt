// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Letter } from '../domain/routePlanner';
import { MibtDatabase } from './db';
import {
	activeAttempt,
	currentWeekNumber,
	guideOffersTest,
	homeDestination,
	markerNeedsRepair
} from './entities';
import { JournalRepository } from './repository';

const ALL_A: Letter[] = ['A', 'A', 'A', 'A', 'A', 'A', 'A'];
const ALL_V: Letter[] = ['V', 'V', 'V', 'V', 'V', 'V', 'V'];

describe('JournalRepository (IndexedDB)', () => {
	let db: MibtDatabase;
	let repo: JournalRepository;

	beforeEach(() => {
		db = new MibtDatabase(`mibt-test-${Math.random().toString(36).slice(2)}`);
		repo = new JournalRepository(db);
	});

	afterEach(async () => {
		db.close();
		await db.delete();
	});

	it('saveCalibration updates single row even under repeated concurrent writes', async () => {
		await repo.startCycle({ moneyCoversMonth: true, noOverdue: true, items: ALL_A }, 60_000, 1_000);
		const cycle = (await repo.activeCycle())!;
		const attempt = (await db.week_attempts.where('cycleId').equals(cycle.id!).toArray())[0];

		await Promise.all(
			[1, 2, 3, 4, 5].map((step) => repo.saveCalibration(attempt.id!, 0, `Ответ ${step}`))
		);
		await repo.saveCalibration(attempt.id!, 0, 'Итоговый ответ');

		const rows = (
			await db.calibration_answers.where('attemptId').equals(attempt.id!).toArray()
		).filter((r) => r.questionIndex === 0);
		expect(rows).toHaveLength(1);
		expect(rows[0].text).toBe('Итоговый ответ');
	});

	it('advance blocks until marker and all three answers are present', async () => {
		await repo.startCycle({ moneyCoversMonth: true, noOverdue: true, items: ALL_A }, 60_000, 1_000);
		const cycle = (await repo.activeCycle())!;
		const attempt = (await db.week_attempts.where('cycleId').equals(cycle.id!).toArray())[0];

		expect(await repo.advance(cycle, attempt, 2_000)).toEqual({ kind: 'blocked' });

		await repo.confirmMarker(attempt.id!);
		await repo.saveCalibration(attempt.id!, 0, 'Первый');
		await repo.saveCalibration(attempt.id!, 1, 'Второй');
		const confirmed = (await db.week_attempts.get(attempt.id!))!;
		expect(await repo.advance(cycle, confirmed, 3_000)).toEqual({ kind: 'blocked' });

		await repo.saveCalibration(attempt.id!, 2, '   ');
		expect(await repo.advance(cycle, confirmed, 4_000)).toEqual({ kind: 'blocked' });

		await repo.saveCalibration(attempt.id!, 2, 'Третий');
		expect(await repo.advance(cycle, confirmed, 5_000)).toEqual({
			kind: 'nextWeek',
			completedWeek: 1,
			nextWeek: 2
		});

		const attempts = (await db.week_attempts.where('cycleId').equals(cycle.id!).toArray()).sort(
			(a, b) => a.weekNumber - b.weekNumber
		);
		expect(attempts).toHaveLength(2);
		expect(attempts[0].status).toBe('COMPLETED');
		expect(attempts[1].weekNumber).toBe(2);
		expect(attempts[1].status).toBe('ACTIVE');
	});

	it('advance is idempotent on duplicate call and persists provided answers in same transaction', async () => {
		await repo.startCycle({ moneyCoversMonth: true, noOverdue: true, items: ALL_A }, 60_000, 1_000);
		const cycle = (await repo.activeCycle())!;
		const attempt = (await db.week_attempts.where('cycleId').equals(cycle.id!).toArray())[0];
		await repo.confirmMarker(attempt.id!);

		expect(
			await repo.advance(cycle, attempt, 4_000, ['Первый', 'Второй', 'Третий'])
		).toEqual({ kind: 'nextWeek', completedWeek: 1, nextWeek: 2 });
		expect(await repo.advance(cycle, attempt, 4_100)).toEqual({ kind: 'blocked' });

		const saved = (await db.calibration_answers.where('attemptId').equals(attempt.id!).toArray())
			.sort((a, b) => a.questionIndex - b.questionIndex)
			.map((r) => r.text);
		expect(saved).toEqual(['Первый', 'Второй', 'Третий']);
	});

	it('completing route shows maintenance on home and enables maintenance workflow', async () => {
		const initial = await repo.readUi();
		expect(initial.cycle).toBeNull();
		expect(homeDestination(initial)).toBe('GUIDE');
		expect(guideOffersTest(initial)).toBe(true);

		const start = 1_000;
		await repo.startCycle({ moneyCoversMonth: true, noOverdue: true, items: ALL_A }, 60_000, start);
		const activeUi = await repo.readUi();
		expect(currentWeekNumber(activeUi)).toBe(1);
		expect(homeDestination(activeUi)).toBe('WEEK');
		expect(guideOffersTest(activeUi)).toBe(false);

		let now = start;
		for (let expectedWeek = 1; expectedWeek <= 12; expectedWeek++) {
			const ui = await repo.readUi();
			const cycle = ui.cycle!;
			const attempt = activeAttempt(ui)!;
			expect(attempt.weekNumber).toBe(expectedWeek);
			expect(await repo.confirmMarker(attempt.id!)).toBe(true);
			now += 1_000;
			const result = await repo.advance(cycle, attempt, now, ['Ответ 1', 'Ответ 2', 'Ответ 3']);
			if (expectedWeek < 12) {
				expect(result).toEqual({
					kind: 'nextWeek',
					completedWeek: expectedWeek,
					nextWeek: expectedWeek + 1
				});
			} else {
				expect(result).toEqual({ kind: 'cycleCompleted', completedWeek: 12 });
			}
		}

		const completedUi = await repo.readUi();
		const completedCycle = completedUi.cycle!;
		expect(completedCycle.status).toBe('COMPLETED');
		expect(completedCycle.completedAt).toBe(now);
		expect(completedCycle.fullCycleCompleted).toBe(true);
		expect(currentWeekNumber(completedUi)).toBeNull();
		expect(activeAttempt(completedUi)).toBeNull();
		expect(homeDestination(completedUi)).toBe('MAINTENANCE');
		expect(guideOffersTest(completedUi)).toBe(false);

		const fourteenDays = 14 * 24 * 60 * 60 * 1000;
		expect(markerNeedsRepair(completedUi, 1, now + fourteenDays)).toBe(false);
		expect(markerNeedsRepair(completedUi, 1, now + fourteenDays + 1)).toBe(true);

		const markTime = now + fourteenDays + 60_000;
		await repo.logMaintenance({
			cycleId: completedCycle.id!,
			rhythm: 'DAY',
			atMillis: markTime,
			note: 'Проверка трёх точек'
		});
		await repo.setMarker({
			cycleId: completedCycle.id!,
			marker: 1,
			marked: true,
			atMillis: markTime
		});

		const maintainedUi = await repo.readUi();
		expect(maintainedUi.maintenance).toHaveLength(1);
		expect(markerNeedsRepair(maintainedUi, 1, markTime + 60_000)).toBe(false);
		expect(markerNeedsRepair(maintainedUi, 2, markTime + 60_000)).toBe(true);

		const repairStart = markTime + 60_000;
		await repo.startCycle(
			{ moneyCoversMonth: true, noOverdue: true, items: ALL_V },
			45_000,
			repairStart
		);
		const repairUi = await repo.readUi();
		expect(repairUi.cycle!.status).toBe('ACTIVE');
		expect(repairUi.cycle!.routeKind).toBe('REPAIR_V');
		expect(currentWeekNumber(repairUi)).toBe(10);
		expect(homeDestination(repairUi)).toBe('WEEK');
		expect(markerNeedsRepair(repairUi, 1, repairStart + fourteenDays + 1)).toBe(false);
	});

	it('completed cycle rejects week progression writes', async () => {
		const cycleId = (await db.cycles.add({
			startedAt: 1_000,
			completedAt: null,
			routeKind: 'BASIC',
			weekOrder: '12',
			status: 'ACTIVE',
			fullCycleCompleted: false,
			vacation: false,
			currency: 'RUB'
		})) as number;
		const attemptId = (await db.week_attempts.add({
			cycleId,
			weekNumber: 12,
			attempt: 1,
			status: 'ACTIVE',
			markerConfirmed: true,
			startedAt: 1_000,
			completedAt: null
		})) as number;

		const cycle = (await db.cycles.get(cycleId))!;
		const attempt = (await db.week_attempts.get(attemptId))!;
		expect(await repo.advance(cycle, attempt, 5_000, ['Один', 'Два', 'Три'])).toEqual({
			kind: 'cycleCompleted',
			completedWeek: 12
		});

		await repo.saveCalibration(attemptId, 0, 'Перезаписано');
		const firstAns = (
			await db.calibration_answers.where('attemptId').equals(attemptId).toArray()
		).find((a) => a.questionIndex === 0);
		expect(firstAns?.text).toBe('Один');

		expect(await repo.confirmMarker(attemptId)).toBe(false);
		expect(await repo.repeatWeek(attempt, 6_000)).toBe(false);
		expect(await db.week_attempts.where('cycleId').equals(cycleId).count()).toBe(1);
		expect(await repo.advance(cycle, attempt, 6_000)).toEqual({ kind: 'blocked' });

		await repo.setVacation(cycleId, true);
		expect((await db.cycles.get(cycleId))!.vacation).toBe(false);
	});

	it('spend + mirror bill cascade delete, quarantine withdraw guard, and closeBranch review gate', async () => {
		await repo.startCycle({ moneyCoversMonth: true, noOverdue: true, items: ALL_A }, 60_000, 1_000);
		const cycleId = (await repo.activeCycle())!.id!;

		// Unfunded U4 noise does not save
		expect(await repo.saveSpend(cycleId, 2_000, 'U4', 5_000_00n, 'импульс', false, false)).toBe(
			false
		);
		expect(await db.spends.count()).toBe(0);

		// Funded U4 noise opens mirror bill, deleting spend cascades to mirror bill
		expect(await repo.saveSpend(cycleId, 3_000, 'U4', 5_000_00n, 'кофе', false, true)).toBe(true);
		const spends = await db.spends.toArray();
		expect(spends).toHaveLength(1);
		expect(await db.mirror_bills.count()).toBe(1);
		await repo.deleteSpend(spends[0].id!);
		expect(await db.spends.count()).toBe(0);
		expect(await db.mirror_bills.count()).toBe(0);

		// Quarantine blocks withdrawal from rest mass
		await repo.saveRest({
			cycleId,
			support: 50_000_00n,
			tool: 10_000_00n,
			obligations: 0n,
			balance: 100_000_00n,
			profile: 'HIRE',
			firstCutPercent: 10,
			accountOpened: true,
			strategy: 'AVALANCHE'
		});
		await repo.startQuarantine({
			cycleId,
			kind: 'H72',
			startedAt: 10_000,
			endsAt: 20_000,
			reason: 'Шторм'
		});
		expect(await repo.withdraw(cycleId, 10_000_00n, 15_000)).toContain('Карантин');
		expect(await repo.withdraw(cycleId, 10_000_00n, 25_000)).toBeNull();
		expect((await db.rest_mass.get(cycleId))!.balance).toBe(90_000_00n);

		// Branch cannot be closed before reviewAt
		const branchId = await repo.saveBranch({
			cycleId,
			echelon: 'GROWTH',
			name: 'Консультации',
			hoursPerWeek: 6,
			horizonDays: 60,
			reviewAt: 50_000,
			signals: '3 лида',
			closed: false
		});
		expect(await repo.closeBranch(branchId, 40_000)).toBe(false);
		expect(await repo.closeBranch(branchId, 50_000)).toBe(true);
	});

	it('snapshot sorts attempts, hours, and channels deterministically and applyFirstCut saturates safely', async () => {
		await repo.startCycle({ moneyCoversMonth: true, noOverdue: true, items: ALL_A }, 60_000, 1_000);
		const cycleId = (await repo.activeCycle())!.id!;

		await repo.saveHour({ cycleId, day: '2026-04-05', hours: 6, note: '' });
		await repo.saveHour({ cycleId, day: '2026-04-01', hours: 8, note: '' });
		await repo.saveChannel({ cycleId, echelon: 'SEARCH', slot: 2, failurePoint: 'b' });
		await repo.saveChannel({ cycleId, echelon: 'CORE', slot: 1, failurePoint: 'a' });

		const snap = await repo.snapshot(cycleId);
		expect(snap.hours.map((h) => h.day)).toEqual(['2026-04-01', '2026-04-05']);
		expect(snap.channels.map((c) => `${c.echelon}:${c.slot}`)).toEqual(['CORE:1', 'SEARCH:2']);

		await repo.saveRest({
			cycleId,
			support: 0n,
			tool: 0n,
			obligations: 0n,
			balance: 0n,
			profile: 'HIRE',
			firstCutPercent: 1e308,
			accountOpened: true,
			strategy: 'AVALANCHE'
		});
		await expect(repo.applyFirstCut(cycleId, 100_00n)).resolves.toBeUndefined();
		expect((await db.rest_mass.get(cycleId))!.balance).toBe(9223372036854775807n);
	});
});
