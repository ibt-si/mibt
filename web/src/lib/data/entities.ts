// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { currencyFromCode, type CurrencyChoice } from '../domain/currency';
import type { Letter } from '../domain/routePlanner';

export interface CycleEntity {
	id?: number;
	startedAt: number;
	completedAt: number | null;
	routeKind: string;
	weekOrder: string;
	status: string;
	fullCycleCompleted: boolean;
	vacation: boolean;
	currency: string;
}

export interface PhaseTestEntity {
	id?: number;
	cycleId: number;
	createdAt: number;
	moneyCoversMonth: boolean;
	noOverdue: boolean;
	answers: string;
	durationMillis: number;
}

export interface WeekAttemptEntity {
	id?: number;
	cycleId: number;
	weekNumber: number;
	attempt: number;
	status: string;
	markerConfirmed: boolean;
	startedAt: number;
	completedAt: number | null;
}

export interface CalibrationAnswerEntity {
	id?: number;
	attemptId: number;
	questionIndex: number;
	text: string;
}

export interface PhaseDiaryEntryEntity {
	id?: number;
	cycleId: number;
	atMillis: number;
	amountKopecks: bigint | null;
	context: string;
	bodyMarker: string;
	impulse: string;
	fact: string;
}

export interface WellEntryEntity {
	id?: number;
	cycleId: number;
	atMillis: number;
	situation: string;
	amountKopecks: bigint | null;
	question: string;
	spasm: string;
	pauseEffect: string;
}

export interface SpendEntryEntity {
	id?: number;
	cycleId: number;
	atMillis: number;
	node: string;
	amountKopecks: bigint;
	note: string;
	cleanSheet: boolean;
}

export interface MirrorBillEntity {
	id?: number;
	cycleId: number;
	spendEntryId: number | null;
	amountKopecks: bigint;
	openedAt: number;
	settledAt: number | null;
}

export interface IncomeSourceEntity {
	id?: number;
	cycleId: number;
	name: string;
	netIncomeKopecks: bigint;
	compensatoryNoiseKopecks: bigint;
	contractHours: number;
	frictionHours: number;
	incomeShare: number;
	hoursShare: number;
	frictionScore: number;
	decision: string;
}

export interface PriceRehearsalEntity {
	id?: number;
	cycleId: number;
	filePath: string;
	silenceHeld: boolean;
	outcome: string;
	createdAt: number;
}

export interface RehearsalAudioEntity {
	id?: number;
	rehearsalId: number;
	mimeType: string;
	blob: Blob;
}

export interface WorkItemEntity {
	id?: number;
	cycleId: number;
	name: string;
	resultShare: number;
	hours: number;
	hoursShare: number;
	frictionScore: number;
	mark: string;
	decision: string;
}

export interface HourLogEntity {
	id?: number;
	cycleId: number;
	day: string;
	hours: number;
	note: string;
}

export interface FamilyPlanEntity {
	cycleId: number;
	income1: bigint;
	income2: bigint;
	foundation: bigint;
	targetFund: bigint;
	personal1: bigint;
	personal2: bigint;
	threshold: bigint;
	phrase: string;
	saturdayNote: string;
}

export interface RestMassEntity {
	cycleId: number;
	support: bigint;
	tool: bigint;
	obligations: bigint;
	balance: bigint;
	profile: string;
	firstCutPercent: number;
	accountOpened: boolean;
	strategy: string;
}

export interface DebtEntity {
	id?: number;
	cycleId: number;
	name: string;
	balance: bigint;
	ratePercent: number;
	minPayment: bigint;
	extra: bigint;
}

export interface CrisisMapEntity {
	cycleId: number;
	accessible: bigint;
	staffMinimum: bigint;
	emergencyMinimum: bigint;
	cutList: string;
	supportRing: string;
	offers: string;
	drillDone: boolean;
}

export interface QuarantineEntity {
	id?: number;
	cycleId: number;
	kind: string;
	startedAt: number;
	endsAt: number;
	reason: string;
}

export interface TrancheEntity {
	id?: number;
	cycleId: number;
	atMillis: number;
	amount: bigint;
	runwayMonths: number;
}

export interface FanBranchEntity {
	id?: number;
	cycleId: number;
	echelon: string;
	name: string;
	hoursPerWeek: number;
	horizonDays: number | null;
	reviewAt: number | null;
	signals: string;
	closed: boolean;
}

export interface FanChannelEntity {
	id?: number;
	cycleId: number;
	echelon: string;
	slot: number;
	failurePoint: string;
}

export interface InvestmentPassportEntity {
	cycleId: number;
	massStatus: string;
	contributionRule: string;
	horizonRule: string;
	allocation: string;
	riskLimit: string;
	stormRule: string;
	hygiene: string;
	accountBalance: bigint;
	monthlyContribution: bigint;
	annualRate: number;
	years: number;
	reinvestPercent: number;
	supportPercent: number;
	crystalPercent: number;
	drawdownOk: boolean;
}

export interface ClusterPersonEntity {
	id?: number;
	cycleId: number;
	name: string;
	role: string;
	transparency: number;
	word: number;
	coherence: number;
	action: string;
}

export interface PositionAuditEntity {
	cycleId: number;
	craft: string;
	surplus: string;
	people: string;
	horizon: string;
	timeFeel: string;
	answer: string;
}

export interface MeaningRingEntity {
	id?: number;
	cycleId: number;
	ring: number;
	what: string;
	growthShare: number;
	hoursPerWeek: number;
	firstStone: string;
}

export interface MaintenanceLogEntity {
	id?: number;
	cycleId: number;
	rhythm: string;
	atMillis: number;
	note: string;
}

export interface MarkerCheckEntity {
	id?: number;
	cycleId: number;
	marker: number;
	marked: boolean;
	atMillis: number;
}

export interface ReminderPlanEntity {
	id: number;
	enabled: boolean;
	minute1: number;
	minute2: number;
	minute3: number;
}

export interface AppSettingsEntity {
	id: number;
	currencyCode: string;
}

export interface JournalUi {
	cycle: CycleEntity | null;
	test: PhaseTestEntity | null;
	attempts: WeekAttemptEntity[];
	calibration: CalibrationAnswerEntity[];
	diary: PhaseDiaryEntryEntity[];
	wells: WellEntryEntity[];
	spends: SpendEntryEntity[];
	bills: MirrorBillEntity[];
	sources: IncomeSourceEntity[];
	rehearsals: PriceRehearsalEntity[];
	work: WorkItemEntity[];
	hours: HourLogEntity[];
	family: FamilyPlanEntity | null;
	rest: RestMassEntity | null;
	debts: DebtEntity[];
	crisis: CrisisMapEntity | null;
	quarantines: QuarantineEntity[];
	tranches: TrancheEntity[];
	branches: FanBranchEntity[];
	channels: FanChannelEntity[];
	passport: InvestmentPassportEntity | null;
	people: ClusterPersonEntity[];
	position: PositionAuditEntity | null;
	rings: MeaningRingEntity[];
	maintenance: MaintenanceLogEntity[];
	markers: MarkerCheckEntity[];
	reminders: ReminderPlanEntity | null;
	settings: AppSettingsEntity | null;
	fullCycleAlreadyCompleted: boolean;
}

export function emptyJournalUi(overrides: Partial<JournalUi> = {}): JournalUi {
	return {
		cycle: null,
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
		reminders: null,
		settings: null,
		fullCycleAlreadyCompleted: false,
		...overrides
	};
}

export type AdvanceResult =
	| { kind: 'blocked' }
	| { kind: 'nextWeek'; completedWeek: number; nextWeek: number }
	| { kind: 'cycleCompleted'; completedWeek: number };

export type HomeDestination = 'GUIDE' | 'MAINTENANCE' | 'WEEK';

export const REPAIR_STALE_MILLIS = 14 * 24 * 60 * 60 * 1000;

export function moneyCurrency(ui: JournalUi): CurrencyChoice {
	return currencyFromCode(ui.cycle?.currency ?? ui.settings?.currencyCode ?? 'RUB');
}

export function parseWeekOrder(weekOrder: string): number[] {
	return weekOrder
		.split(',')
		.map((s) => Number.parseInt(s.trim(), 10))
		.filter((n) => Number.isFinite(n));
}

export function currentWeekNumber(ui: JournalUi): number | null {
	const cycle = ui.cycle;
	if (!cycle || cycle.status !== 'ACTIVE') return null;
	const order = parseWeekOrder(cycle.weekOrder);
	const completed = new Set(
		ui.attempts.filter((a) => a.status === 'COMPLETED').map((a) => a.weekNumber)
	);
	return order.find((w) => !completed.has(w)) ?? null;
}

export function activeAttempt(ui: JournalUi, week?: number): WeekAttemptEntity | null {
	const cycle = ui.cycle;
	if (!cycle || cycle.status !== 'ACTIVE') return null;
	const order = parseWeekOrder(cycle.weekOrder);
	const completed = new Set(
		ui.attempts.filter((a) => a.status === 'COMPLETED').map((a) => a.weekNumber)
	);
	const current = week ?? order.find((w) => !completed.has(w));
	if (current === undefined) return null;
	const matches = ui.attempts.filter((a) => a.weekNumber === current && a.status === 'ACTIVE');
	if (matches.length === 0) return null;
	return matches.reduce((best, cur) => (cur.attempt > best.attempt ? cur : best));
}

export function homeDestination(ui: JournalUi): HomeDestination {
	if (ui.cycle === null) return 'GUIDE';
	if (currentWeekNumber(ui) === null) return 'MAINTENANCE';
	return 'WEEK';
}

export function guideOffersTest(ui: JournalUi): boolean {
	return ui.cycle === null;
}

export function markerNeedsRepair(ui: JournalUi, marker: number, nowMillis: number): boolean {
	const cycle = ui.cycle;
	if (!cycle || cycle.status !== 'COMPLETED') return false;
	const anchor = cycle.completedAt ?? cycle.startedAt;
	const matching = ui.markers.filter((m) => m.marker === marker && m.marked);
	const lastAt = matching.reduce<number | null>(
		(best, cur) => (best === null || cur.atMillis > best ? cur.atMillis : best),
		null
	);
	return nowMillis - (lastAt ?? anchor) > REPAIR_STALE_MILLIS;
}

export function parseLetters(raw: string): Letter[] {
	return raw
		.split(',')
		.map((s) => s.trim())
		.filter((s): s is Letter => s === 'A' || s === 'B' || s === 'V');
}
