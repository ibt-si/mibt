// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { JournalCanon } from '../content/journalCanon';
import { currencyFromCode } from '../domain/currency';
import type {
	CrisisMapEntity,
	FamilyPlanEntity,
	InvestmentPassportEntity,
	MeaningRingEntity,
	PositionAuditEntity,
	RestMassEntity
} from './entities';
import {
	crisisDraftToEntity,
	crisisEntityToDraft,
	emptyCrisisDraft,
	emptyFamilyDraft,
	emptyPassportDraft,
	emptyRestDraft,
	familyDraftToEntity,
	familyEntityToDraft,
	passportDraftToEntity,
	passportEntityToDraft,
	passportTextAt,
	passportWithText,
	positionDraftToEntity,
	positionEntityToDraft,
	positionSphereAt,
	positionWithSphere,
	restDraftToEntity,
	restEntityToDraft,
	ringDraftToEntity,
	ringEntityToDraft
} from './formDrafts';
import { latestRings, planRingSave, saveMeaningRing } from './meaningRings';

describe('SingleRowForm & CurrencyDraft', () => {
	it('family resave keeps every field and round-trips kopecks', () => {
		const saved: FamilyPlanEntity = {
			cycleId: 7,
			income1: 175_000_00n,
			income2: 115_000_50n,
			foundation: 140_000_00n,
			targetFund: 20_000_00n,
			personal1: 10_000_00n,
			personal2: 5_050_00n,
			threshold: 3_000_00n,
			phrase: 'Своя фраза',
			saturdayNote: 'Ещё одна сверка'
		};
		expect(familyDraftToEntity(familyEntityToDraft(saved), 7)).toEqual(saved);
		const edited = familyDraftToEntity(
			{ ...familyEntityToDraft(saved), saturdayNote: 'тишина' },
			7
		);
		expect(edited).toEqual({ ...saved, saturdayNote: 'тишина' });

		for (const kopecks of [0n, 1n, 10n, 99n, 100n, 150_50n, 175_000_00n, -150_50n]) {
			const row: FamilyPlanEntity = {
				...familyDraftToEntity(emptyFamilyDraft(), 1),
				income1: kopecks,
				threshold: kopecks
			};
			const again = familyDraftToEntity(familyEntityToDraft(row), 1);
			expect(again.income1).toBe(kopecks);
			expect(again.threshold).toBe(kopecks);
		}
	});

	it('drafts round-trip high-precision BTC amounts', () => {
		const btc = currencyFromCode('BTC');
		const draft = { ...emptyFamilyDraft(), income1: '0,00000001', foundation: '1,25' };
		const saved = familyDraftToEntity(draft, 1, btc);
		expect(saved.income1).toBe(1n);
		expect(saved.foundation).toBe(125_000_000n);
		expect(familyEntityToDraft(saved, btc).income1).toBe('0,00000001');
	});

	it('rest resave keeps closed account and cut; first save opens account', () => {
		const saved: RestMassEntity = {
			cycleId: 3,
			support: 110_000_00n,
			tool: 15_000_00n,
			obligations: 25_000_50n,
			balance: 75_000_00n,
			profile: 'BUSINESS',
			firstCutPercent: 7.5,
			accountOpened: false,
			strategy: 'SNOWBALL'
		};
		expect(restDraftToEntity(restEntityToDraft(saved), 3, saved)).toEqual(saved);
		expect(restDraftToEntity(emptyRestDraft(), 4, null)).toEqual({
			cycleId: 4,
			support: 0n,
			tool: 0n,
			obligations: 0n,
			balance: 0n,
			profile: 'HIRE',
			firstCutPercent: 0.0,
			accountOpened: true,
			strategy: 'AVALANCHE'
		});
	});

	it('crisis resave keeps drill and text', () => {
		const saved: CrisisMapEntity = {
			cycleId: 8,
			accessible: 90_000_00n,
			staffMinimum: 70_000_50n,
			emergencyMinimum: 45_000_00n,
			cutList: 'подписки\nтакси',
			supportRing: 'двое своих',
			offers: 'три фразы',
			drillDone: true
		};
		expect(crisisDraftToEntity(crisisEntityToDraft(saved), 8)).toEqual(saved);
		expect(crisisDraftToEntity(emptyCrisisDraft(), 4).drillDone).toBe(false);
	});

	it('passport resave keeps every field including rate', () => {
		const saved: InvestmentPassportEntity = {
			cycleId: 3,
			massStatus: 'собрана',
			contributionRule: 'каждый месяц',
			horizonRule: 'купон в опору',
			allocation: 'широкий рынок',
			riskLimit: 'без плеча',
			stormRule: 'не продавать',
			hygiene: 'без ленты',
			accountBalance: 250_000_50n,
			monthlyContribution: 10_000_00n,
			annualRate: 0.125,
			years: 20,
			reinvestPercent: 50.0,
			supportPercent: 30.0,
			crystalPercent: 20.0,
			drawdownOk: true
		};
		const draft = passportEntityToDraft(saved);
		expect(passportDraftToEntity(draft, 3)).toEqual(saved);
		expect(draft.annualRatePercent).toBe('12.5');
		for (let i = 0; i < JournalCanon.passportFields.length; i++) {
			const changed = passportWithText(draft, i, 'x');
			expect(passportTextAt(changed, i)).toBe('x');
		}
		expect(passportDraftToEntity(emptyPassportDraft(), 4).years).toBe(0);
	});

	it('position resave keeps every sphere and answer', () => {
		const saved: PositionAuditEntity = {
			cycleId: 3,
			craft: 'ремесло',
			surplus: 'профицит',
			people: 'круг',
			horizon: 'десять лет',
			timeFeel: 'ровно',
			answer: 'Два предложения. Ещё одно.'
		};
		const draft = positionEntityToDraft(saved);
		expect(positionDraftToEntity(draft, 3)).toEqual(saved);
		expect(positionDraftToEntity(positionWithSphere(draft, 1, 'новый'), 3).surplus).toBe('новый');
		expect(positionSphereAt(draft, 0)).toBe('ремесло');
	});

	it('saving the same ring updates instead of inserting and displays latest', async () => {
		const rows: MeaningRingEntity[] = [];
		let nextId = 1;
		const insert = async (r: MeaningRingEntity) => {
			rows.push({ ...r, id: nextId++ });
		};
		const update = async (r: MeaningRingEntity) => {
			const idx = rows.findIndex((x) => x.id === r.id);
			rows[idx] = r;
		};
		const first: MeaningRingEntity = {
			cycleId: 4,
			ring: 1,
			what: 'дом',
			growthShare: 20.0,
			hoursPerWeek: 3.0,
			firstStone: 'порог'
		};
		await saveMeaningRing([...rows], insert, update, first);
		await saveMeaningRing([...rows], insert, update, {
			...first,
			what: 'дом и сад',
			growthShare: 30.0,
			hoursPerWeek: 6.5,
			firstStone: 'окно'
		});
		await saveMeaningRing([...rows], insert, update, { ...first, ring: 2, what: 'школа' });
		expect(rows.filter((r) => r.cycleId === 4 && r.ring === 1)).toHaveLength(1);
		expect(rows[0].what).toBe('дом и сад');

		const older: MeaningRingEntity = { ...first, id: 2, what: 'старое' };
		const newer: MeaningRingEntity = { ...first, id: 5, what: 'новое' };
		const second: MeaningRingEntity = { ...first, id: 3, ring: 2, what: 'второе' };
		const visible = latestRings([older, second, newer]);
		expect(visible.map((v) => v.id)).toEqual([5, 3]);
		const plan = planRingSave([older, newer], { ...newer, what: 'ещё новее' });
		expect(plan.insert).toBeNull();
		expect(plan.update?.id).toBe(5);
		expect(ringDraftToEntity(ringEntityToDraft(newer), 4, 1).what).toBe('новое');
	});
});
