// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { RUB, type CurrencyChoice } from '../domain/currency';
import { formatMoney, parseMoney } from '../domain/money';
import type {
	CrisisMapEntity,
	FamilyPlanEntity,
	InvestmentPassportEntity,
	MeaningRingEntity,
	PositionAuditEntity,
	RestMassEntity
} from './entities';

export interface FamilyDraft {
	income1: string;
	income2: string;
	foundation: string;
	targetFund: string;
	personal1: string;
	personal2: string;
	threshold: string;
	phrase: string;
	saturdayNote: string;
}

export function emptyFamilyDraft(): FamilyDraft {
	return {
		income1: '',
		income2: '',
		foundation: '',
		targetFund: '',
		personal1: '',
		personal2: '',
		threshold: '',
		phrase: 'Я сейчас в сжатии',
		saturdayNote: ''
	};
}

export function familyDraftToEntity(
	draft: FamilyDraft,
	cycleId: number,
	currency: CurrencyChoice = RUB
): FamilyPlanEntity {
	return {
		cycleId,
		income1: minorOf(draft.income1, currency),
		income2: minorOf(draft.income2, currency),
		foundation: minorOf(draft.foundation, currency),
		targetFund: minorOf(draft.targetFund, currency),
		personal1: minorOf(draft.personal1, currency),
		personal2: minorOf(draft.personal2, currency),
		threshold: minorOf(draft.threshold, currency),
		phrase: draft.phrase,
		saturdayNote: draft.saturdayNote
	};
}

export function familyEntityToDraft(
	entity: FamilyPlanEntity,
	currency: CurrencyChoice = RUB
): FamilyDraft {
	return {
		income1: minorInput(entity.income1, currency),
		income2: minorInput(entity.income2, currency),
		foundation: minorInput(entity.foundation, currency),
		targetFund: minorInput(entity.targetFund, currency),
		personal1: minorInput(entity.personal1, currency),
		personal2: minorInput(entity.personal2, currency),
		threshold: minorInput(entity.threshold, currency),
		phrase: entity.phrase,
		saturdayNote: entity.saturdayNote
	};
}

export interface RestDraft {
	support: string;
	tool: string;
	obligations: string;
	balance: string;
	profile: string;
	firstCutPercent: string;
	accountOpened: boolean;
	strategy: string;
}

export function emptyRestDraft(): RestDraft {
	return {
		support: '',
		tool: '',
		obligations: '',
		balance: '',
		profile: 'HIRE',
		firstCutPercent: '',
		accountOpened: false,
		strategy: 'AVALANCHE'
	};
}

/**
 * A missing row is the first save from the blank form, which records the account as open.
 * A loaded row keeps `accountOpened` from the draft so a re-save does not flip it.
 */
export function restDraftToEntity(
	draft: RestDraft,
	cycleId: number,
	existing: RestMassEntity | null,
	currency: CurrencyChoice = RUB
): RestMassEntity {
	return {
		cycleId,
		support: minorOf(draft.support, currency),
		tool: minorOf(draft.tool, currency),
		obligations: minorOf(draft.obligations, currency),
		balance: minorOf(draft.balance, currency),
		profile: draft.profile,
		firstCutPercent: doubleOf(draft.firstCutPercent),
		accountOpened: existing === null ? true : draft.accountOpened,
		strategy: draft.strategy
	};
}

export function restEntityToDraft(
	entity: RestMassEntity,
	currency: CurrencyChoice = RUB
): RestDraft {
	return {
		support: minorInput(entity.support, currency),
		tool: minorInput(entity.tool, currency),
		obligations: minorInput(entity.obligations, currency),
		balance: minorInput(entity.balance, currency),
		profile: entity.profile,
		firstCutPercent: decimalInput(entity.firstCutPercent),
		accountOpened: entity.accountOpened,
		strategy: entity.strategy
	};
}

export interface CrisisDraft {
	accessible: string;
	staffMinimum: string;
	emergencyMinimum: string;
	cutList: string;
	supportRing: string;
	offers: string;
	drillDone: boolean;
}

export function emptyCrisisDraft(): CrisisDraft {
	return {
		accessible: '',
		staffMinimum: '',
		emergencyMinimum: '',
		cutList: '',
		supportRing: '',
		offers: '',
		drillDone: false
	};
}

export function crisisDraftToEntity(
	draft: CrisisDraft,
	cycleId: number,
	currency: CurrencyChoice = RUB
): CrisisMapEntity {
	return {
		cycleId,
		accessible: minorOf(draft.accessible, currency),
		staffMinimum: minorOf(draft.staffMinimum, currency),
		emergencyMinimum: minorOf(draft.emergencyMinimum, currency),
		cutList: draft.cutList,
		supportRing: draft.supportRing,
		offers: draft.offers,
		drillDone: draft.drillDone
	};
}

export function crisisEntityToDraft(
	entity: CrisisMapEntity,
	currency: CurrencyChoice = RUB
): CrisisDraft {
	return {
		accessible: minorInput(entity.accessible, currency),
		staffMinimum: minorInput(entity.staffMinimum, currency),
		emergencyMinimum: minorInput(entity.emergencyMinimum, currency),
		cutList: entity.cutList,
		supportRing: entity.supportRing,
		offers: entity.offers,
		drillDone: entity.drillDone
	};
}

export interface PassportDraft {
	massStatus: string;
	contributionRule: string;
	horizonRule: string;
	allocation: string;
	riskLimit: string;
	stormRule: string;
	hygiene: string;
	accountBalance: string;
	monthlyContribution: string;
	annualRatePercent: string;
	years: string;
	reinvestPercent: string;
	supportPercent: string;
	crystalPercent: string;
	drawdownOk: boolean;
}

export function emptyPassportDraft(): PassportDraft {
	return {
		massStatus: '',
		contributionRule: '',
		horizonRule: '',
		allocation: '',
		riskLimit: '',
		stormRule: '',
		hygiene: '',
		accountBalance: '',
		monthlyContribution: '',
		annualRatePercent: '',
		years: '',
		reinvestPercent: '',
		supportPercent: '',
		crystalPercent: '',
		drawdownOk: false
	};
}

export function passportTextAt(draft: PassportDraft, index: number): string {
	switch (index) {
		case 0:
			return draft.massStatus;
		case 1:
			return draft.contributionRule;
		case 2:
			return draft.horizonRule;
		case 3:
			return draft.allocation;
		case 4:
			return draft.riskLimit;
		case 5:
			return draft.stormRule;
		case 6:
			return draft.hygiene;
		default:
			return '';
	}
}

export function passportWithText(
	draft: PassportDraft,
	index: number,
	value: string
): PassportDraft {
	switch (index) {
		case 0:
			return { ...draft, massStatus: value };
		case 1:
			return { ...draft, contributionRule: value };
		case 2:
			return { ...draft, horizonRule: value };
		case 3:
			return { ...draft, allocation: value };
		case 4:
			return { ...draft, riskLimit: value };
		case 5:
			return { ...draft, stormRule: value };
		case 6:
			return { ...draft, hygiene: value };
		default:
			return draft;
	}
}

export function passportDraftToEntity(
	draft: PassportDraft,
	cycleId: number,
	currency: CurrencyChoice = RUB
): InvestmentPassportEntity {
	return {
		cycleId,
		massStatus: draft.massStatus,
		contributionRule: draft.contributionRule,
		horizonRule: draft.horizonRule,
		allocation: draft.allocation,
		riskLimit: draft.riskLimit,
		stormRule: draft.stormRule,
		hygiene: draft.hygiene,
		accountBalance: minorOf(draft.accountBalance, currency),
		monthlyContribution: minorOf(draft.monthlyContribution, currency),
		annualRate: doubleOf(draft.annualRatePercent) / 100.0,
		years: intOf(draft.years),
		reinvestPercent: doubleOf(draft.reinvestPercent),
		supportPercent: doubleOf(draft.supportPercent),
		crystalPercent: doubleOf(draft.crystalPercent),
		drawdownOk: draft.drawdownOk
	};
}

export function passportEntityToDraft(
	entity: InvestmentPassportEntity,
	currency: CurrencyChoice = RUB
): PassportDraft {
	return {
		massStatus: entity.massStatus,
		contributionRule: entity.contributionRule,
		horizonRule: entity.horizonRule,
		allocation: entity.allocation,
		riskLimit: entity.riskLimit,
		stormRule: entity.stormRule,
		hygiene: entity.hygiene,
		accountBalance: minorInput(entity.accountBalance, currency),
		monthlyContribution: minorInput(entity.monthlyContribution, currency),
		annualRatePercent: percentInput(entity.annualRate),
		years: entity.years.toString(),
		reinvestPercent: decimalInput(entity.reinvestPercent),
		supportPercent: decimalInput(entity.supportPercent),
		crystalPercent: decimalInput(entity.crystalPercent),
		drawdownOk: entity.drawdownOk
	};
}

export interface PositionDraft {
	craft: string;
	surplus: string;
	people: string;
	horizon: string;
	timeFeel: string;
	answer: string;
}

export function emptyPositionDraft(): PositionDraft {
	return {
		craft: '',
		surplus: '',
		people: '',
		horizon: '',
		timeFeel: '',
		answer: ''
	};
}

export function positionSphereAt(draft: PositionDraft, index: number): string {
	switch (index) {
		case 0:
			return draft.craft;
		case 1:
			return draft.surplus;
		case 2:
			return draft.people;
		case 3:
			return draft.horizon;
		case 4:
			return draft.timeFeel;
		default:
			return '';
	}
}

export function positionWithSphere(
	draft: PositionDraft,
	index: number,
	value: string
): PositionDraft {
	switch (index) {
		case 0:
			return { ...draft, craft: value };
		case 1:
			return { ...draft, surplus: value };
		case 2:
			return { ...draft, people: value };
		case 3:
			return { ...draft, horizon: value };
		case 4:
			return { ...draft, timeFeel: value };
		default:
			return draft;
	}
}

export function positionDraftToEntity(draft: PositionDraft, cycleId: number): PositionAuditEntity {
	return {
		cycleId,
		craft: draft.craft,
		surplus: draft.surplus,
		people: draft.people,
		horizon: draft.horizon,
		timeFeel: draft.timeFeel,
		answer: draft.answer
	};
}

export function positionEntityToDraft(entity: PositionAuditEntity): PositionDraft {
	return {
		craft: entity.craft,
		surplus: entity.surplus,
		people: entity.people,
		horizon: entity.horizon,
		timeFeel: entity.timeFeel,
		answer: entity.answer
	};
}

export interface RingDraft {
	what: string;
	growthShare: string;
	hoursPerWeek: string;
	firstStone: string;
}

export function emptyRingDraft(): RingDraft {
	return {
		what: '',
		growthShare: '',
		hoursPerWeek: '',
		firstStone: ''
	};
}

export function ringDraftToEntity(
	draft: RingDraft,
	cycleId: number,
	ring: number
): MeaningRingEntity {
	return {
		cycleId,
		ring,
		what: draft.what,
		growthShare: doubleOf(draft.growthShare),
		hoursPerWeek: doubleOf(draft.hoursPerWeek),
		firstStone: draft.firstStone
	};
}

export function ringEntityToDraft(entity: MeaningRingEntity): RingDraft {
	return {
		what: entity.what,
		growthShare: decimalInput(entity.growthShare),
		hoursPerWeek: decimalInput(entity.hoursPerWeek),
		firstStone: entity.firstStone
	};
}

export function parseDecimal(text: string): number | null {
	const cleaned = text.trim().replace(',', '.');
	if (!cleaned) return null;
	const n = Number(cleaned);
	return Number.isFinite(n) ? n : null;
}

export function parseIntStrict(text: string): number | null {
	const cleaned = text.trim();
	if (!/^[+-]?\d+$/.test(cleaned)) return null;
	const n = Number.parseInt(cleaned, 10);
	return Number.isSafeInteger(n) ? n : null;
}

export function minorInput(minor: bigint, currency: CurrencyChoice): string {
	const formatted = formatMoney(minor, currency);
	const suffix = ` ${currency.symbol}`;
	return formatted.endsWith(suffix) ? formatted.slice(0, -suffix.length) : formatted;
}

function minorOf(text: string, currency: CurrencyChoice): bigint {
	return parseMoney(text, currency) ?? 0n;
}

function doubleOf(text: string): number {
	return parseDecimal(text) ?? 0.0;
}

function intOf(text: string): number {
	return parseIntStrict(text) ?? 0;
}

export function decimalInput(value: number): string {
	if (!Number.isFinite(value)) return '';
	return String(value);
}

function percentInput(fraction: number): string {
	if (!Number.isFinite(fraction)) return '';
	const percent = fraction * 100.0;
	const rounded = Math.round(percent * 1_000_000.0) / 1_000_000.0;
	return decimalInput(rounded);
}
