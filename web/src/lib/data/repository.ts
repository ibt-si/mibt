// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { liveQuery, type Observable } from 'dexie';
import { currencyFromCode, systemDefaultCurrency } from '../domain/currency';
import { bookNoise, type NoiseBooking } from '../domain/formulas';
import { safeTruncBigInt } from '../domain/money';
import { planRoute, type PhaseAnswers, type PlannedRoute } from '../domain/routePlanner';
import type { MibtDatabase } from './db';
import {
	emptyJournalUi,
	parseWeekOrder,
	type AdvanceResult,
	type ClusterPersonEntity,
	type CrisisMapEntity,
	type CycleEntity,
	type DebtEntity,
	type FamilyPlanEntity,
	type FanBranchEntity,
	type FanChannelEntity,
	type HourLogEntity,
	type IncomeSourceEntity,
	type InvestmentPassportEntity,
	type JournalUi,
	type MaintenanceLogEntity,
	type MarkerCheckEntity,
	type MeaningRingEntity,
	type MirrorBillEntity,
	type PhaseDiaryEntryEntity,
	type PositionAuditEntity,
	type PriceRehearsalEntity,
	type QuarantineEntity,
	type RehearsalAudioEntity,
	type ReminderPlanEntity,
	type RestMassEntity,
	type TrancheEntity,
	type WeekAttemptEntity,
	type WellEntryEntity,
	type WorkItemEntity
} from './entities';
import { latestRings, saveMeaningRing } from './meaningRings';
import { exportTelemetry, type TelemetrySnapshot } from './telemetryMarkdown';

function sortCyclesDesc(cycles: CycleEntity[]): CycleEntity[] {
	return [...cycles].sort((a, b) => b.startedAt - a.startedAt || (b.id ?? 0) - (a.id ?? 0));
}

export class JournalRepository {
	constructor(private readonly db: MibtDatabase) {}

	observe(): Observable<JournalUi> {
		return liveQuery(() => this.readUi());
	}

	async readUi(): Promise<JournalUi> {
		const [allCycles, reminders, settings] = await Promise.all([
			this.db.cycles.toArray(),
			this.db.reminder_plans.get(1),
			this.db.app_settings.get(1)
		]);

		const fullCycleAlreadyCompleted = allCycles.some((c) => c.fullCycleCompleted);
		const cycle = sortCyclesDesc(allCycles)[0] ?? null;

		if (!cycle || cycle.id === undefined) {
			return emptyJournalUi({
				reminders: reminders ?? null,
				settings: settings ?? null,
				fullCycleAlreadyCompleted
			});
		}

		const id = cycle.id;
		const [
			tests,
			attempts,
			diary,
			wells,
			spends,
			bills,
			sources,
			rehearsals,
			work,
			hours,
			family,
			rest,
			debts,
			crisis,
			quarantines,
			tranches,
			branches,
			channels,
			passport,
			people,
			position,
			ringsRaw,
			maintenance,
			markers
		] = await Promise.all([
			this.db.phase_tests.where('cycleId').equals(id).toArray(),
			this.db.week_attempts.where('cycleId').equals(id).toArray(),
			this.db.phase_diary.where('cycleId').equals(id).toArray(),
			this.db.well_entries.where('cycleId').equals(id).toArray(),
			this.db.spends.where('cycleId').equals(id).toArray(),
			this.db.mirror_bills.where('cycleId').equals(id).toArray(),
			this.db.income_sources.where('cycleId').equals(id).toArray(),
			this.db.price_rehearsals.where('cycleId').equals(id).toArray(),
			this.db.work_items.where('cycleId').equals(id).toArray(),
			this.db.hour_logs.where('cycleId').equals(id).toArray(),
			this.db.family_plans.get(id),
			this.db.rest_mass.get(id),
			this.db.debts.where('cycleId').equals(id).toArray(),
			this.db.crisis_maps.get(id),
			this.db.quarantines.where('cycleId').equals(id).toArray(),
			this.db.tranches.where('cycleId').equals(id).toArray(),
			this.db.fan_branches.where('cycleId').equals(id).toArray(),
			this.db.fan_channels.where('cycleId').equals(id).toArray(),
			this.db.passports.get(id),
			this.db.cluster_people.where('cycleId').equals(id).toArray(),
			this.db.position_audits.get(id),
			this.db.meaning_rings.where('cycleId').equals(id).toArray(),
			this.db.maintenance_logs.where('cycleId').equals(id).toArray(),
			this.db.marker_checks.where('cycleId').equals(id).toArray()
		]);

		const attemptIds = attempts.map((a) => a.id).filter((v): v is number => v !== undefined);
		const calibration =
			attemptIds.length === 0
				? []
				: await this.db.calibration_answers.where('attemptId').anyOf(attemptIds).toArray();

		tests.sort((a, b) => b.createdAt - a.createdAt || (b.id ?? 0) - (a.id ?? 0));
		attempts.sort((a, b) => a.weekNumber - b.weekNumber || a.attempt - b.attempt);
		diary.sort((a, b) => b.atMillis - a.atMillis || (b.id ?? 0) - (a.id ?? 0));
		wells.sort((a, b) => b.atMillis - a.atMillis || (b.id ?? 0) - (a.id ?? 0));
		spends.sort((a, b) => b.atMillis - a.atMillis || (b.id ?? 0) - (a.id ?? 0));
		bills.sort((a, b) => b.openedAt - a.openedAt || (b.id ?? 0) - (a.id ?? 0));
		sources.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
		rehearsals.sort((a, b) => b.createdAt - a.createdAt || (b.id ?? 0) - (a.id ?? 0));
		work.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
		hours.sort((a, b) => a.day.localeCompare(b.day));
		debts.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
		quarantines.sort((a, b) => b.startedAt - a.startedAt || (b.id ?? 0) - (a.id ?? 0));
		tranches.sort((a, b) => b.atMillis - a.atMillis || (b.id ?? 0) - (a.id ?? 0));
		branches.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
		channels.sort((a, b) => a.echelon.localeCompare(b.echelon) || a.slot - b.slot);
		people.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
		maintenance.sort((a, b) => b.atMillis - a.atMillis || (b.id ?? 0) - (a.id ?? 0));
		markers.sort((a, b) => b.atMillis - a.atMillis || (b.id ?? 0) - (a.id ?? 0));

		return {
			cycle,
			test: tests[0] ?? null,
			attempts,
			calibration,
			diary,
			wells,
			spends,
			bills,
			sources,
			rehearsals,
			work,
			hours,
			family: family ?? null,
			rest: rest ?? null,
			debts,
			crisis: crisis ?? null,
			quarantines,
			tranches,
			branches,
			channels,
			passport: passport ?? null,
			people,
			position: position ?? null,
			rings: latestRings(ringsRaw),
			maintenance,
			markers,
			reminders: reminders ?? null,
			settings: settings ?? null,
			fullCycleAlreadyCompleted
		};
	}

	async activeCycle(): Promise<CycleEntity | null> {
		const active = await this.db.cycles.where('status').equals('ACTIVE').toArray();
		return sortCyclesDesc(active)[0] ?? null;
	}

	async latestCycle(): Promise<CycleEntity | null> {
		const all = await this.db.cycles.toArray();
		return sortCyclesDesc(all)[0] ?? null;
	}

	async fullCycleAlreadyCompleted(): Promise<boolean> {
		const all = await this.db.cycles.toArray();
		return all.some((c) => c.fullCycleCompleted);
	}

	async startCycle(
		answers: PhaseAnswers,
		durationMillis: number,
		now: number
	): Promise<PlannedRoute> {
		return this.db.transaction(
			'rw',
			[this.db.cycles, this.db.phase_tests, this.db.week_attempts, this.db.app_settings],
			async () => {
				const allCycles = await this.db.cycles.toArray();
				const fullBefore = allCycles.some((c) => c.fullCycleCompleted);
				const route = planRoute(answers, fullBefore);
				const settings = await this.db.app_settings.get(1);
				const currency = settings?.currencyCode
					? currencyFromCode(settings.currencyCode).code
					: systemDefaultCurrency().code;

				const cycleId = (await this.db.cycles.add({
					startedAt: now,
					completedAt: null,
					routeKind: route.kind,
					weekOrder: route.weeks.join(','),
					status: 'ACTIVE',
					fullCycleCompleted: fullBefore,
					vacation: false,
					currency
				})) as number;

				await this.db.phase_tests.add({
					cycleId,
					createdAt: now,
					moneyCoversMonth: answers.moneyCoversMonth,
					noOverdue: answers.noOverdue,
					answers: answers.items.join(','),
					durationMillis
				});

				await this.db.week_attempts.add({
					cycleId,
					weekNumber: route.weeks[0],
					attempt: 1,
					status: 'ACTIVE',
					markerConfirmed: false,
					startedAt: now,
					completedAt: null
				});

				return route;
			}
		);
	}

	async saveCalibration(attemptId: number, index: number, text: string): Promise<void> {
		await this.db.transaction(
			'rw',
			[this.db.cycles, this.db.week_attempts, this.db.calibration_answers],
			async () => {
				const attempt = await this.db.week_attempts.get(attemptId);
				if (!attempt || attempt.status !== 'ACTIVE') return;
				const cycle = await this.db.cycles.get(attempt.cycleId);
				if (!cycle || cycle.status !== 'ACTIVE') return;
				await this.upsertCalibrationLocked(attemptId, index, text);
			}
		);
	}

	private async upsertCalibrationLocked(
		attemptId: number,
		index: number,
		text: string
	): Promise<void> {
		const existing = await this.db.calibration_answers
			.where('[attemptId+questionIndex]')
			.equals([attemptId, index])
			.first();
		if (!existing || existing.id === undefined) {
			await this.db.calibration_answers.add({ attemptId, questionIndex: index, text });
		} else {
			await this.db.calibration_answers.update(existing.id, { text });
		}
	}

	async confirmMarker(attemptId: number): Promise<boolean> {
		return this.db.transaction('rw', [this.db.cycles, this.db.week_attempts], async () => {
			const attempt = await this.db.week_attempts.get(attemptId);
			if (!attempt || attempt.status !== 'ACTIVE') return false;
			const cycle = await this.db.cycles.get(attempt.cycleId);
			if (!cycle || cycle.status !== 'ACTIVE') return false;
			const updated = await this.db.week_attempts.update(attemptId, { markerConfirmed: true });
			return updated > 0;
		});
	}

	async repeatWeek(attempt: WeekAttemptEntity, now: number): Promise<boolean> {
		if (attempt.id === undefined) return false;
		const attemptId = attempt.id;
		return this.db.transaction('rw', [this.db.cycles, this.db.week_attempts], async () => {
			const current = await this.db.week_attempts.get(attemptId);
			if (!current || current.status !== 'ACTIVE') return false;
			const cycle = await this.db.cycles.get(current.cycleId);
			if (!cycle || cycle.status !== 'ACTIVE') return false;
			await this.db.week_attempts.update(attemptId, { status: 'REPEATED' });
			await this.db.week_attempts.add({
				cycleId: current.cycleId,
				weekNumber: current.weekNumber,
				attempt: current.attempt + 1,
				status: 'ACTIVE',
				markerConfirmed: false,
				startedAt: now,
				completedAt: null
			});
			return true;
		});
	}

	async advance(
		cycle: CycleEntity,
		attempt: WeekAttemptEntity,
		now: number,
		answers?: readonly string[]
	): Promise<AdvanceResult> {
		if (cycle.id === undefined || attempt.id === undefined) return { kind: 'blocked' };
		const cycleId = cycle.id;
		const attemptId = attempt.id;
		return this.db.transaction(
			'rw',
			[this.db.cycles, this.db.week_attempts, this.db.calibration_answers],
			async () => {
				const freshCycle = await this.db.cycles.get(cycleId);
				if (!freshCycle || freshCycle.status !== 'ACTIVE') return { kind: 'blocked' };
				const current = await this.db.week_attempts.get(attemptId);
				if (
					!current ||
					current.cycleId !== cycleId ||
					current.status !== 'ACTIVE' ||
					!current.markerConfirmed
				) {
					return { kind: 'blocked' };
				}

				if (answers) {
					const limited = answers.slice(0, 3);
					for (let index = 0; index < limited.length; index++) {
						await this.upsertCalibrationLocked(attemptId, index, limited[index]);
					}
				}

				const stored = await this.db.calibration_answers
					.where('attemptId')
					.equals(attemptId)
					.toArray();
				const written = [0, 1, 2].every((idx) =>
					stored.some((row) => row.questionIndex === idx && row.text.trim().length > 0)
				);
				if (!written) return { kind: 'blocked' };

				const order = parseWeekOrder(freshCycle.weekOrder);
				const currentIndex = order.indexOf(current.weekNumber);
				if (currentIndex < 0) return { kind: 'blocked' };

				await this.db.week_attempts.update(attemptId, {
					status: 'COMPLETED',
					completedAt: now
				});

				const next = order[currentIndex + 1];
				if (next === undefined) {
					const full =
						freshCycle.routeKind === 'BASIC' ||
						freshCycle.routeKind === 'EMERGENCY' ||
						freshCycle.fullCycleCompleted;
					await this.db.cycles.update(cycleId, {
						status: 'COMPLETED',
						completedAt: now,
						fullCycleCompleted: full
					});
					return { kind: 'cycleCompleted', completedWeek: current.weekNumber };
				}

				await this.db.week_attempts.add({
					cycleId,
					weekNumber: next,
					attempt: 1,
					status: 'ACTIVE',
					markerConfirmed: false,
					startedAt: now,
					completedAt: null
				});
				return { kind: 'nextWeek', completedWeek: current.weekNumber, nextWeek: next };
			}
		);
	}

	async saveDiary(entry: PhaseDiaryEntryEntity): Promise<number> {
		const { id: _id, ...rest } = entry;
		return (await this.db.phase_diary.add(rest)) as number;
	}

	async deleteDiary(id: number): Promise<void> {
		await this.db.phase_diary.delete(id);
	}

	async saveWell(entry: WellEntryEntity): Promise<number> {
		const { id: _id, ...rest } = entry;
		return (await this.db.well_entries.add(rest)) as number;
	}

	async deleteWell(id: number): Promise<void> {
		await this.db.well_entries.delete(id);
	}

	async saveSpend(
		cycleId: number,
		atMillis: number,
		node: string,
		amount: bigint,
		note: string,
		cleanSheet: boolean,
		canFundMirror: boolean
	): Promise<boolean> {
		const booking: NoiseBooking =
			node === 'U4'
				? bookNoise(cleanSheet, canFundMirror)
				: { savePurchase: true, openMirror: false };
		if (!booking.savePurchase) return false;

		await this.db.transaction('rw', [this.db.spends, this.db.mirror_bills], async () => {
			const spendId = (await this.db.spends.add({
				cycleId,
				atMillis,
				node,
				amountKopecks: amount,
				note,
				cleanSheet
			})) as number;

			if (booking.openMirror) {
				await this.db.mirror_bills.add({
					cycleId,
					spendEntryId: spendId,
					amountKopecks: amount,
					openedAt: atMillis,
					settledAt: null
				});
			}
		});
		return true;
	}

	async deleteSpend(id: number): Promise<void> {
		await this.db.transaction('rw', [this.db.spends, this.db.mirror_bills], async () => {
			await this.db.mirror_bills.where('spendEntryId').equals(id).delete();
			await this.db.spends.delete(id);
		});
	}

	async settleBill(bill: MirrorBillEntity, now: number): Promise<void> {
		if (bill.id === undefined) return;
		const billId = bill.id;
		await this.db.transaction('rw', [this.db.spends, this.db.mirror_bills], async () => {
			await this.db.mirror_bills.update(billId, { settledAt: now });
			await this.db.spends.add({
				cycleId: bill.cycleId,
				atMillis: now,
				node: 'U3',
				amountKopecks: bill.amountKopecks,
				note: 'Перевод двойного тарифа',
				cleanSheet: false
			});
		});
	}

	async saveSource(source: IncomeSourceEntity): Promise<void> {
		if (!source.id) {
			const { id: _id, ...rest } = source;
			await this.db.income_sources.add(rest);
		} else {
			await this.db.income_sources.put(source);
		}
	}

	async deleteSource(id: number): Promise<void> {
		await this.db.income_sources.delete(id);
	}

	async saveRehearsal(
		entry: PriceRehearsalEntity,
		audio?: { mimeType: string; blob: Blob } | null
	): Promise<number> {
		return this.db.transaction(
			'rw',
			[this.db.price_rehearsals, this.db.rehearsal_audio],
			async () => {
				const { id: _id, ...rest } = entry;
				const rehearsalId = (await this.db.price_rehearsals.add(rest)) as number;
				if (audio) {
					await this.db.rehearsal_audio.add({
						rehearsalId,
						mimeType: audio.mimeType,
						blob: audio.blob
					});
				}
				return rehearsalId;
			}
		);
	}

	async getRehearsalAudio(rehearsalId: number): Promise<RehearsalAudioEntity | null> {
		const row = await this.db.rehearsal_audio
			.where('rehearsalId')
			.equals(rehearsalId)
			.first();
		return row ?? null;
	}

	async saveWork(item: WorkItemEntity): Promise<void> {
		if (!item.id) {
			const { id: _id, ...rest } = item;
			await this.db.work_items.add(rest);
		} else {
			await this.db.work_items.put(item);
		}
	}

	async deleteWork(id: number): Promise<void> {
		await this.db.work_items.delete(id);
	}

	async saveHour(entry: HourLogEntity): Promise<void> {
		const { id: _id, ...rest } = entry;
		await this.db.hour_logs.add(rest);
	}

	async saveFamily(plan: FamilyPlanEntity): Promise<void> {
		await this.db.family_plans.put(plan);
	}

	async saveRest(rest: RestMassEntity): Promise<void> {
		await this.db.rest_mass.put(rest);
	}

	async saveDebt(debt: DebtEntity): Promise<void> {
		const { id: _id, ...rest } = debt;
		await this.db.debts.add(rest);
	}

	async deleteDebt(id: number): Promise<void> {
		await this.db.debts.delete(id);
	}

	async withdraw(cycleId: number, amount: bigint, now: number): Promise<string | null> {
		return this.db.transaction('rw', [this.db.quarantines, this.db.rest_mass], async () => {
			const quarantines = await this.db.quarantines.where('cycleId').equals(cycleId).toArray();
			const active = quarantines.some((q) => q.kind === 'H72' && q.endsAt > now);
			if (active) return 'Карантин ещё идёт. Изъятие из массы покоя подождёт.';
			const rest = await this.db.rest_mass.get(cycleId);
			if (!rest) return 'Сначала запишите массу покоя.';
			if (amount > rest.balance) return 'В массе покоя меньше этой суммы.';
			await this.db.rest_mass.put({ ...rest, balance: rest.balance - amount });
			return null;
		});
	}

	async applyFirstCut(cycleId: number, income: bigint): Promise<void> {
		await this.db.transaction('rw', [this.db.rest_mass], async () => {
			const rest: RestMassEntity = (await this.db.rest_mass.get(cycleId)) ?? {
				cycleId,
				support: 0n,
				tool: 0n,
				obligations: 0n,
				balance: 0n,
				profile: 'HIRE',
				firstCutPercent: 5.0,
				accountOpened: false,
				strategy: 'AVALANCHE'
			};
			const cut = safeTruncBigInt((Number(income) * rest.firstCutPercent) / 100.0);
			await this.db.rest_mass.put({
				...rest,
				balance: rest.balance + cut,
				accountOpened: true
			});
		});
	}

	async saveCrisis(map: CrisisMapEntity): Promise<void> {
		await this.db.crisis_maps.put(map);
	}

	async startQuarantine(entry: QuarantineEntity): Promise<void> {
		const { id: _id, ...rest } = entry;
		await this.db.quarantines.add(rest);
	}

	async saveTranche(entry: TrancheEntity): Promise<void> {
		const { id: _id, ...rest } = entry;
		await this.db.tranches.add(rest);
	}

	async saveBranch(entry: FanBranchEntity): Promise<number> {
		const { id: _id, ...rest } = entry;
		return (await this.db.fan_branches.add(rest)) as number;
	}

	async closeBranch(id: number, now: number): Promise<boolean> {
		return this.db.transaction('rw', [this.db.fan_branches], async () => {
			const branch = await this.db.fan_branches.get(id);
			if (!branch) return false;
			if (branch.reviewAt !== null && now < branch.reviewAt) return false;
			await this.db.fan_branches.update(id, { closed: true });
			return true;
		});
	}

	async saveChannel(entry: FanChannelEntity): Promise<void> {
		const { id: _id, ...rest } = entry;
		await this.db.fan_channels.add(rest);
	}

	async savePassport(passport: InvestmentPassportEntity): Promise<void> {
		await this.db.passports.put(passport);
	}

	async savePerson(person: ClusterPersonEntity): Promise<void> {
		const { id: _id, ...rest } = person;
		await this.db.cluster_people.add(rest);
	}

	async savePosition(audit: PositionAuditEntity): Promise<void> {
		await this.db.position_audits.put(audit);
	}

	async saveRing(ring: MeaningRingEntity): Promise<void> {
		await this.db.transaction('rw', [this.db.meaning_rings], async () => {
			const existing = await this.db.meaning_rings
				.where('cycleId')
				.equals(ring.cycleId)
				.toArray();
			await saveMeaningRing(
				existing,
				async (r) => {
					const { id: _id, ...rest } = r;
					await this.db.meaning_rings.add(rest);
				},
				async (r) => {
					await this.db.meaning_rings.put(r);
				},
				ring
			);
		});
	}

	async logMaintenance(entry: MaintenanceLogEntity): Promise<void> {
		const { id: _id, ...rest } = entry;
		await this.db.maintenance_logs.add(rest);
	}

	async setMarker(entry: MarkerCheckEntity): Promise<void> {
		const { id: _id, ...rest } = entry;
		await this.db.marker_checks.add(rest);
	}

	async saveReminder(plan: ReminderPlanEntity): Promise<void> {
		await this.db.reminder_plans.put({ ...plan, id: 1 });
	}

	async reminder(): Promise<ReminderPlanEntity | null> {
		return (await this.db.reminder_plans.get(1)) ?? null;
	}

	async saveCurrency(code: string): Promise<void> {
		await this.db.app_settings.put({
			id: 1,
			currencyCode: currencyFromCode(code).code
		});
	}

	async setVacation(cycleId: number, vacation: boolean): Promise<void> {
		await this.db.transaction('rw', [this.db.cycles], async () => {
			const cycle = await this.db.cycles.get(cycleId);
			if (!cycle || cycle.status !== 'ACTIVE') return;
			await this.db.cycles.update(cycleId, { vacation });
		});
	}

	async snapshot(cycleId: number): Promise<TelemetrySnapshot> {
		const cycle = (await this.db.cycles.get(cycleId)) ?? null;
		const [
			tests,
			attempts,
			diary,
			wells,
			spends,
			bills,
			sources,
			rehearsals,
			work,
			hours,
			family,
			rest,
			debts,
			crisis,
			quarantines,
			tranches,
			branches,
			channels,
			passport,
			people,
			position,
			ringsRaw,
			maintenance,
			markers
		] = await Promise.all([
			this.db.phase_tests.where('cycleId').equals(cycleId).toArray(),
			this.db.week_attempts.where('cycleId').equals(cycleId).toArray(),
			this.db.phase_diary.where('cycleId').equals(cycleId).toArray(),
			this.db.well_entries.where('cycleId').equals(cycleId).toArray(),
			this.db.spends.where('cycleId').equals(cycleId).toArray(),
			this.db.mirror_bills.where('cycleId').equals(cycleId).toArray(),
			this.db.income_sources.where('cycleId').equals(cycleId).toArray(),
			this.db.price_rehearsals.where('cycleId').equals(cycleId).toArray(),
			this.db.work_items.where('cycleId').equals(cycleId).toArray(),
			this.db.hour_logs.where('cycleId').equals(cycleId).toArray(),
			this.db.family_plans.get(cycleId),
			this.db.rest_mass.get(cycleId),
			this.db.debts.where('cycleId').equals(cycleId).toArray(),
			this.db.crisis_maps.get(cycleId),
			this.db.quarantines.where('cycleId').equals(cycleId).toArray(),
			this.db.tranches.where('cycleId').equals(cycleId).toArray(),
			this.db.fan_branches.where('cycleId').equals(cycleId).toArray(),
			this.db.fan_channels.where('cycleId').equals(cycleId).toArray(),
			this.db.passports.get(cycleId),
			this.db.cluster_people.where('cycleId').equals(cycleId).toArray(),
			this.db.position_audits.get(cycleId),
			this.db.meaning_rings.where('cycleId').equals(cycleId).toArray(),
			this.db.maintenance_logs.where('cycleId').equals(cycleId).toArray(),
			this.db.marker_checks.where('cycleId').equals(cycleId).toArray()
		]);

		const attemptIds = attempts.map((a) => a.id).filter((v): v is number => v !== undefined);
		const calibration =
			attemptIds.length === 0
				? []
				: await this.db.calibration_answers.where('attemptId').anyOf(attemptIds).toArray();

		tests.sort((a, b) => b.createdAt - a.createdAt || (b.id ?? 0) - (a.id ?? 0));
		attempts.sort((a, b) => a.weekNumber - b.weekNumber || a.attempt - b.attempt);
		diary.sort((a, b) => a.atMillis - b.atMillis || (a.id ?? 0) - (b.id ?? 0));
		wells.sort((a, b) => a.atMillis - b.atMillis || (a.id ?? 0) - (b.id ?? 0));
		spends.sort((a, b) => a.atMillis - b.atMillis || (a.id ?? 0) - (b.id ?? 0));
		bills.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
		sources.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
		rehearsals.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
		work.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
		hours.sort((a, b) => a.day.localeCompare(b.day) || (a.id ?? 0) - (b.id ?? 0));
		debts.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
		quarantines.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
		tranches.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
		branches.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
		channels.sort((a, b) => a.echelon.localeCompare(b.echelon) || a.slot - b.slot);
		people.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
		maintenance.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
		markers.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));

		return {
			cycle,
			test: tests[0] ?? null,
			attempts,
			calibration,
			diary,
			wells,
			spends,
			bills,
			sources,
			rehearsals,
			work,
			hours,
			family: family ?? null,
			rest: rest ?? null,
			debts,
			crisis: crisis ?? null,
			quarantines,
			tranches,
			branches,
			channels,
			passport: passport ?? null,
			people,
			position: position ?? null,
			rings: latestRings(ringsRaw),
			maintenance,
			markers
		};
	}

	async exportText(cycleId: number, timeZone?: string): Promise<string> {
		const snap = await this.snapshot(cycleId);
		return exportTelemetry(snap, currencyFromCode(snap.cycle?.currency ?? 'RUB'), timeZone);
	}
}
