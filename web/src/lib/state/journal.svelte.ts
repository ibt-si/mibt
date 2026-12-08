// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { browser } from '$app/env';
import { getMibtDatabase } from '../data/db';
import {
	activeAttempt,
	currentWeekNumber,
	emptyJournalUi,
	moneyCurrency,
	type ClusterPersonEntity,
	type CrisisMapEntity,
	type DebtEntity,
	type FamilyPlanEntity,
	type FanBranchEntity,
	type FanChannelEntity,
	type IncomeSourceEntity,
	type InvestmentPassportEntity,
	type JournalUi,
	type MeaningRingEntity,
	type MirrorBillEntity,
	type PositionAuditEntity,
	type ReminderPlanEntity,
	type RestMassEntity,
	type WeekAttemptEntity,
	type WorkItemEntity
} from '../data/entities';
import { JournalRepository } from '../data/repository';
import type { Letter } from '../domain/routePlanner';
import { startInAppReminderScheduler } from '../platform/reminders';

class JournalStore {
	ui = $state.raw<JournalUi>(emptyJournalUi());
	ready = $state(false);
	notice = $state<string | null>(null);

	private repo: JournalRepository | null = null;
	private channel: BroadcastChannel | null = null;
	private stopReminders: (() => void) | null = null;
	private persistRequested = false;
	private started = false;

	currency = $derived(moneyCurrency(this.ui));
	week = $derived(currentWeekNumber(this.ui));
	priorFullCycle = $derived(this.ui.fullCycleAlreadyCompleted);

	init(): () => void {
		if (!browser || this.started) return () => {};
		this.started = true;
		const db = getMibtDatabase();
		const repo = new JournalRepository(db);
		this.repo = repo;

		const sub = repo.observe().subscribe({
			next: (snapshot) => {
				this.ui = snapshot;
				this.ready = true;
				this.rescheduleInAppReminders(snapshot.reminders);
			},
			error: (err) => {
				console.error('MiBT liveQuery error:', err);
				this.ready = true;
			}
		});

		if (typeof BroadcastChannel !== 'undefined') {
			this.channel = new BroadcastChannel('mibt-sync');
			this.channel.onmessage = () => {
				void repo.readUi().then((snap) => {
					this.ui = snap;
					this.rescheduleInAppReminders(snap.reminders);
				});
			};
		}

		return () => {
			sub.unsubscribe();
			this.channel?.close();
			this.channel = null;
			this.stopReminders?.();
			this.stopReminders = null;
			this.started = false;
		};
	}

	private rescheduleInAppReminders(plan: ReminderPlanEntity | null): void {
		this.stopReminders?.();
		this.stopReminders = startInAppReminderScheduler(plan);
	}

	private getRepo(): JournalRepository {
		if (!this.repo) {
			this.repo = new JournalRepository(getMibtDatabase());
		}
		return this.repo;
	}

	private async afterWrite(): Promise<void> {
		if (!this.persistRequested && browser && navigator.storage?.persist) {
			this.persistRequested = true;
			void navigator.storage.persist().catch(() => {});
		}
		this.channel?.postMessage({ type: 'updated', at: Date.now() });
	}

	showNotice(text: string): void {
		this.notice = text;
	}

	clearNotice(): void {
		this.notice = null;
	}

	activeAttemptFor(week?: number): WeekAttemptEntity | null {
		return activeAttempt(this.ui, week);
	}

	async submitIntake(
		money: boolean,
		noOverdue: boolean,
		letters: Letter[],
		durationMillis: number
	): Promise<void> {
		await this.getRepo().startCycle(
			{ moneyCoversMonth: money, noOverdue, items: letters },
			durationMillis,
			Date.now()
		);
		await this.afterWrite();
		this.notice = 'Маршрут записан. Дальше — шаги текущей недели, затем бланк и расчёт.';
	}

	async saveCalibration(attemptId: number, index: number, text: string): Promise<void> {
		await this.getRepo().saveCalibration(attemptId, index, text);
		await this.afterWrite();
	}

	async confirmMarker(attemptId: number): Promise<void> {
		if (await this.getRepo().confirmMarker(attemptId)) {
			await this.afterWrite();
			this.notice = 'Маркер готовности подтверждён.';
		}
	}

	async repeatWeek(attempt: WeekAttemptEntity): Promise<void> {
		if (await this.getRepo().repeatWeek(attempt, Date.now())) {
			await this.afterWrite();
			this.notice = 'Открыта повторная попытка недели.';
		}
	}

	async advance(attempt: WeekAttemptEntity, answers?: readonly string[]): Promise<void> {
		const cycle = this.ui.cycle;
		if (!cycle) return;
		const result = await this.getRepo().advance(cycle, attempt, Date.now(), answers);
		await this.afterWrite();
		if (result.kind === 'nextWeek') {
			this.notice = `Неделя ${result.completedWeek} завершена. Открыта неделя ${result.nextWeek}.`;
		} else if (result.kind === 'cycleCompleted') {
			this.notice = `Неделя ${result.completedWeek} завершена. Маршрут пройден.`;
		} else {
			this.notice = 'Сначала три письменных ответа и подтверждение маркера.';
		}
	}

	async saveDiary(
		amount: bigint | null,
		context: string,
		body: string,
		impulse: string,
		fact: string
	): Promise<void> {
		const cycleId = this.ui.cycle?.id;
		if (cycleId === undefined) return;
		await this.getRepo().saveDiary({
			cycleId,
			atMillis: Date.now(),
			amountKopecks: amount,
			context,
			bodyMarker: body,
			impulse,
			fact
		});
		await this.afterWrite();
		this.notice = 'Пауза записана.';
	}

	async deleteDiary(id: number): Promise<void> {
		await this.getRepo().deleteDiary(id);
		await this.afterWrite();
	}

	async saveWell(
		situation: string,
		amount: bigint | null,
		question: string,
		spasm: string,
		effect: string
	): Promise<void> {
		const cycleId = this.ui.cycle?.id;
		if (cycleId === undefined) return;
		await this.getRepo().saveWell({
			cycleId,
			atMillis: Date.now(),
			situation,
			amountKopecks: amount,
			question,
			spasm,
			pauseEffect: effect
		});
		await this.afterWrite();
		this.notice = 'Запись Точки C сохранена.';
	}

	async deleteWell(id: number): Promise<void> {
		await this.getRepo().deleteWell(id);
		await this.afterWrite();
	}

	async saveSpend(
		node: string,
		amount: bigint,
		note: string,
		cleanSheet: boolean,
		canFundMirror: boolean
	): Promise<void> {
		const cycleId = this.ui.cycle?.id;
		if (cycleId === undefined) return;
		const saved = await this.getRepo().saveSpend(
			cycleId,
			Date.now(),
			node,
			amount,
			note,
			cleanSheet,
			canFundMirror
		);
		await this.afterWrite();
		this.notice = saved
			? 'Трата записана.'
			: 'Покупки не будет: на двойную цену сейчас нет.';
	}

	async deleteSpend(id: number): Promise<void> {
		await this.getRepo().deleteSpend(id);
		await this.afterWrite();
	}

	async settleBill(bill: MirrorBillEntity): Promise<void> {
		await this.getRepo().settleBill(bill, Date.now());
		await this.afterWrite();
		this.notice = 'Зеркальный перевод отмечен.';
	}

	async saveSource(source: IncomeSourceEntity): Promise<void> {
		const isNew = !source.id;
		await this.getRepo().saveSource(source);
		await this.afterWrite();
		this.notice = isNew ? 'Источник добавлен.' : 'Источник сохранён.';
	}

	async deleteSource(id: number): Promise<void> {
		await this.getRepo().deleteSource(id);
		await this.afterWrite();
		this.notice = 'Источник удалён.';
	}

	async saveRehearsal(
		path: string,
		silenceHeld: boolean,
		outcome: string,
		audio?: { mimeType: string; blob: Blob } | null
	): Promise<void> {
		const cycleId = this.ui.cycle?.id;
		if (cycleId === undefined) return;
		await this.getRepo().saveRehearsal(
			{
				cycleId,
				filePath: path,
				silenceHeld,
				outcome,
				createdAt: Date.now()
			},
			audio
		);
		await this.afterWrite();
		this.notice = 'Дубль записан.';
	}

	async getRehearsalAudio(rehearsalId: number): Promise<Blob | null> {
		const row = await this.getRepo().getRehearsalAudio(rehearsalId);
		return row?.blob ?? null;
	}

	async saveWork(item: WorkItemEntity): Promise<void> {
		const isNew = !item.id;
		await this.getRepo().saveWork(item);
		await this.afterWrite();
		this.notice = isNew ? 'Дело добавлено.' : 'Дело сохранено.';
	}

	async deleteWork(id: number): Promise<void> {
		await this.getRepo().deleteWork(id);
		await this.afterWrite();
		this.notice = 'Дело удалено.';
	}

	async saveHour(day: string, hours: number, note: string): Promise<void> {
		const cycleId = this.ui.cycle?.id;
		if (cycleId === undefined) return;
		await this.getRepo().saveHour({ cycleId, day, hours, note });
		await this.afterWrite();
		this.notice = 'Часы записаны.';
	}

	async saveFamily(plan: FamilyPlanEntity): Promise<void> {
		await this.getRepo().saveFamily(plan);
		await this.afterWrite();
		this.notice = 'Контуры сохранены.';
	}

	async saveRest(rest: RestMassEntity): Promise<void> {
		await this.getRepo().saveRest(rest);
		await this.afterWrite();
		this.notice = 'Масса покоя сохранена.';
	}

	async saveDebt(debt: DebtEntity): Promise<void> {
		await this.getRepo().saveDebt(debt);
		await this.afterWrite();
		this.notice = 'Обязательство добавлено.';
	}

	async deleteDebt(id: number): Promise<void> {
		await this.getRepo().deleteDebt(id);
		await this.afterWrite();
		this.notice = 'Обязательство удалено.';
	}

	async applyFirstCut(income: bigint): Promise<void> {
		const cycleId = this.ui.cycle?.id;
		if (cycleId === undefined) return;
		await this.getRepo().applyFirstCut(cycleId, income);
		await this.afterWrite();
		this.notice = 'Первое сечение добавлено к массе покоя.';
	}

	async withdraw(amount: bigint): Promise<void> {
		const cycleId = this.ui.cycle?.id;
		if (cycleId === undefined) return;
		const blocked = await this.getRepo().withdraw(cycleId, amount, Date.now());
		await this.afterWrite();
		this.notice = blocked ?? 'Изъятие записано.';
	}

	async saveCrisis(map: CrisisMapEntity): Promise<void> {
		await this.getRepo().saveCrisis(map);
		await this.afterWrite();
		this.notice = 'Карта кризиса сохранена.';
	}

	async startQuarantine(kind: string, hours: number, reason: string): Promise<void> {
		const cycleId = this.ui.cycle?.id;
		if (cycleId === undefined) return;
		const now = Date.now();
		await this.getRepo().startQuarantine({
			cycleId,
			kind,
			startedAt: now,
			endsAt: now + hours * 3_600_000,
			reason
		});
		await this.afterWrite();
		this.notice = `Карантин на ${hours} ч запущен.`;
	}

	async saveTranche(amount: bigint, runway: number): Promise<void> {
		const cycleId = this.ui.cycle?.id;
		if (cycleId === undefined) return;
		await this.getRepo().saveTranche({
			cycleId,
			atMillis: Date.now(),
			amount,
			runwayMonths: runway
		});
		await this.afterWrite();
		this.notice = 'Транш записан.';
	}

	async saveBranch(branch: FanBranchEntity): Promise<void> {
		await this.getRepo().saveBranch(branch);
		await this.afterWrite();
		this.notice = 'Ветвь добавлена.';
	}

	async closeBranch(id: number): Promise<void> {
		const closed = await this.getRepo().closeBranch(id, Date.now());
		await this.afterWrite();
		this.notice = closed
			? 'Направление закрыто.'
			: 'Горизонт тишины ещё не дошёл до даты ревизии.';
	}

	async saveChannel(channel: FanChannelEntity): Promise<void> {
		await this.getRepo().saveChannel(channel);
		await this.afterWrite();
		this.notice = 'Канал добавлен.';
	}

	async savePassport(passport: InvestmentPassportEntity): Promise<void> {
		await this.getRepo().savePassport(passport);
		await this.afterWrite();
		this.notice = 'Паспорт сохранён.';
	}

	async savePerson(person: ClusterPersonEntity): Promise<void> {
		await this.getRepo().savePerson(person);
		await this.afterWrite();
		this.notice = 'Человек добавлен в кластер.';
	}

	async savePosition(audit: PositionAuditEntity): Promise<void> {
		await this.getRepo().savePosition(audit);
		await this.afterWrite();
		this.notice = 'Сверка позиции сохранена.';
	}

	async saveRing(ring: MeaningRingEntity): Promise<void> {
		await this.getRepo().saveRing(ring);
		await this.afterWrite();
		this.notice = 'Кольцо записано.';
	}

	async logMaintenance(rhythm: string, note: string): Promise<void> {
		const cycleId = this.ui.cycle?.id;
		if (cycleId === undefined) return;
		await this.getRepo().logMaintenance({
			cycleId,
			rhythm,
			atMillis: Date.now(),
			note
		});
		await this.afterWrite();
		this.notice = 'Ритм отмечен.';
	}

	async setMarker(marker: number, marked: boolean): Promise<void> {
		const cycleId = this.ui.cycle?.id;
		if (cycleId === undefined) return;
		await this.getRepo().setMarker({
			cycleId,
			marker,
			marked,
			atMillis: Date.now()
		});
		await this.afterWrite();
		this.notice = 'Маркер отмечен.';
	}

	async saveReminders(plan: ReminderPlanEntity): Promise<void> {
		await this.getRepo().saveReminder(plan);
		this.rescheduleInAppReminders(plan);
		await this.afterWrite();
		this.notice = 'Напоминания сохранены.';
	}

	async setVacation(vacation: boolean): Promise<void> {
		const cycle = this.ui.cycle;
		if (!cycle || cycle.id === undefined || cycle.status !== 'ACTIVE') return;
		await this.getRepo().setVacation(cycle.id, vacation);
		await this.afterWrite();
	}

	async setCurrency(code: string): Promise<void> {
		await this.getRepo().saveCurrency(code);
		await this.afterWrite();
	}

	async exportMarkdown(): Promise<string | null> {
		const cycleId = this.ui.cycle?.id;
		if (cycleId === undefined) return null;
		return this.getRepo().exportText(cycleId);
	}
}

export const journal = new JournalStore();
