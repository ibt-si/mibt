// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import Dexie, { type EntityTable } from 'dexie';
import { systemDefaultCurrency } from '../domain/currency';
import type {
	AppSettingsEntity,
	CalibrationAnswerEntity,
	ClusterPersonEntity,
	CrisisMapEntity,
	CycleEntity,
	DebtEntity,
	FamilyPlanEntity,
	FanBranchEntity,
	FanChannelEntity,
	HourLogEntity,
	IncomeSourceEntity,
	InvestmentPassportEntity,
	MaintenanceLogEntity,
	MarkerCheckEntity,
	MeaningRingEntity,
	MirrorBillEntity,
	PhaseDiaryEntryEntity,
	PhaseTestEntity,
	PositionAuditEntity,
	PriceRehearsalEntity,
	QuarantineEntity,
	RehearsalAudioEntity,
	ReminderPlanEntity,
	RestMassEntity,
	SpendEntryEntity,
	TrancheEntity,
	WeekAttemptEntity,
	WellEntryEntity,
	WorkItemEntity
} from './entities';

export class MibtDatabase extends Dexie {
	cycles!: EntityTable<CycleEntity, 'id'>;
	phase_tests!: EntityTable<PhaseTestEntity, 'id'>;
	week_attempts!: EntityTable<WeekAttemptEntity, 'id'>;
	calibration_answers!: EntityTable<CalibrationAnswerEntity, 'id'>;
	phase_diary!: EntityTable<PhaseDiaryEntryEntity, 'id'>;
	well_entries!: EntityTable<WellEntryEntity, 'id'>;
	spends!: EntityTable<SpendEntryEntity, 'id'>;
	mirror_bills!: EntityTable<MirrorBillEntity, 'id'>;
	income_sources!: EntityTable<IncomeSourceEntity, 'id'>;
	price_rehearsals!: EntityTable<PriceRehearsalEntity, 'id'>;
	rehearsal_audio!: EntityTable<RehearsalAudioEntity, 'id'>;
	work_items!: EntityTable<WorkItemEntity, 'id'>;
	hour_logs!: EntityTable<HourLogEntity, 'id'>;
	family_plans!: EntityTable<FamilyPlanEntity, 'cycleId'>;
	rest_mass!: EntityTable<RestMassEntity, 'cycleId'>;
	debts!: EntityTable<DebtEntity, 'id'>;
	crisis_maps!: EntityTable<CrisisMapEntity, 'cycleId'>;
	quarantines!: EntityTable<QuarantineEntity, 'id'>;
	tranches!: EntityTable<TrancheEntity, 'id'>;
	fan_branches!: EntityTable<FanBranchEntity, 'id'>;
	fan_channels!: EntityTable<FanChannelEntity, 'id'>;
	passports!: EntityTable<InvestmentPassportEntity, 'cycleId'>;
	cluster_people!: EntityTable<ClusterPersonEntity, 'id'>;
	position_audits!: EntityTable<PositionAuditEntity, 'cycleId'>;
	meaning_rings!: EntityTable<MeaningRingEntity, 'id'>;
	maintenance_logs!: EntityTable<MaintenanceLogEntity, 'id'>;
	marker_checks!: EntityTable<MarkerCheckEntity, 'id'>;
	reminder_plans!: EntityTable<ReminderPlanEntity, 'id'>;
	app_settings!: EntityTable<AppSettingsEntity, 'id'>;

	constructor(name = 'mibt') {
		super(name);
		this.version(1).stores({
			cycles: '++id, status, startedAt, fullCycleCompleted',
			phase_tests: '++id, cycleId, createdAt',
			week_attempts: '++id, cycleId, [cycleId+weekNumber], status',
			calibration_answers: '++id, attemptId, [attemptId+questionIndex]',
			phase_diary: '++id, cycleId, atMillis',
			well_entries: '++id, cycleId, atMillis',
			spends: '++id, cycleId, atMillis',
			mirror_bills: '++id, cycleId, spendEntryId, openedAt',
			income_sources: '++id, cycleId',
			price_rehearsals: '++id, cycleId, createdAt',
			rehearsal_audio: '++id, rehearsalId',
			work_items: '++id, cycleId',
			hour_logs: '++id, cycleId, day',
			family_plans: 'cycleId',
			rest_mass: 'cycleId',
			debts: '++id, cycleId',
			crisis_maps: 'cycleId',
			quarantines: '++id, cycleId, startedAt',
			tranches: '++id, cycleId, atMillis',
			fan_branches: '++id, cycleId',
			fan_channels: '++id, cycleId, echelon, slot',
			passports: 'cycleId',
			cluster_people: '++id, cycleId',
			position_audits: 'cycleId',
			meaning_rings: '++id, cycleId, ring',
			maintenance_logs: '++id, cycleId, atMillis',
			marker_checks: '++id, cycleId, atMillis',
			reminder_plans: 'id',
			app_settings: 'id'
		});

		this.on('populate', (tx) => {
			tx.table('app_settings').put({
				id: 1,
				currencyCode: systemDefaultCurrency().code
			});
		});
	}
}

let singleton: MibtDatabase | null = null;

export function getMibtDatabase(): MibtDatabase {
	if (!singleton) {
		singleton = new MibtDatabase('mibt');
	}
	return singleton;
}
