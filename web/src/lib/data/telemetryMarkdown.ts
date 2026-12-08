// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { BlankCanon } from '../content/blanks';
import { currencyFromCode, type CurrencyChoice } from '../domain/currency';
import { formatMoney } from '../domain/money';
import { isRouteKind, routeTitle } from '../domain/routePlanner';
import type {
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
	RestMassEntity,
	SpendEntryEntity,
	TrancheEntity,
	WeekAttemptEntity,
	WellEntryEntity,
	WorkItemEntity
} from './entities';

export interface TelemetrySnapshot {
	readonly cycle: CycleEntity | null;
	readonly test: PhaseTestEntity | null;
	readonly attempts: readonly WeekAttemptEntity[];
	readonly calibration: readonly CalibrationAnswerEntity[];
	readonly diary: readonly PhaseDiaryEntryEntity[];
	readonly wells: readonly WellEntryEntity[];
	readonly spends: readonly SpendEntryEntity[];
	readonly bills: readonly MirrorBillEntity[];
	readonly sources: readonly IncomeSourceEntity[];
	readonly rehearsals: readonly PriceRehearsalEntity[];
	readonly work: readonly WorkItemEntity[];
	readonly hours: readonly HourLogEntity[];
	readonly family: FamilyPlanEntity | null;
	readonly rest: RestMassEntity | null;
	readonly debts: readonly DebtEntity[];
	readonly crisis: CrisisMapEntity | null;
	readonly quarantines: readonly QuarantineEntity[];
	readonly tranches: readonly TrancheEntity[];
	readonly branches: readonly FanBranchEntity[];
	readonly channels: readonly FanChannelEntity[];
	readonly passport: InvestmentPassportEntity | null;
	readonly people: readonly ClusterPersonEntity[];
	readonly position: PositionAuditEntity | null;
	readonly rings: readonly MeaningRingEntity[];
	readonly maintenance: readonly MaintenanceLogEntity[];
	readonly markers: readonly MarkerCheckEntity[];
}

function formatDateTime(millis: number, timeZone?: string): string {
	const d = new Date(millis);
	if (timeZone) {
		const parts = new Intl.DateTimeFormat('en-CA', {
			timeZone,
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
			hour: '2-digit',
			minute: '2-digit',
			hourCycle: 'h23'
		}).formatToParts(d);
		const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
		const hh = get('hour') === '24' ? '00' : get('hour');
		return `${get('year')}-${get('month')}-${get('day')} ${hh}:${get('minute')}`;
	}
	const y = d.getFullYear().toString().padStart(4, '0');
	const m = (d.getMonth() + 1).toString().padStart(2, '0');
	const day = d.getDate().toString().padStart(2, '0');
	const hh = d.getHours().toString().padStart(2, '0');
	const mm = d.getMinutes().toString().padStart(2, '0');
	return `${y}-${m}-${day} ${hh}:${mm}`;
}

function yesNo(value: boolean): string {
	return value ? 'да' : 'нет';
}

function tableOrEmpty<T>(
	lines: string[],
	rows: readonly T[],
	render: (row: T) => string
): void {
	if (rows.length === 0) {
		lines.push('Записей нет.');
	} else {
		for (const row of rows) {
			lines.push(render(row));
		}
	}
}

export function exportTelemetry(
	snapshot: TelemetrySnapshot,
	currency?: CurrencyChoice,
	timeZone?: string
): string {
	const moneyCurrency = currency ?? currencyFromCode(snapshot.cycle?.currency ?? 'RUB');
	const money = (minor: bigint) => formatMoney(minor, moneyCurrency);
	const at = (millis: number) => formatDateTime(millis, timeZone);

	const lines: string[] = [];
	lines.push('# Бортовой журнал — телеметрия');
	lines.push('');
	lines.push(
		'Файл содержит суммы открытым текстом. Это читаемая копия журнала, не резервная копия базы.'
	);
	lines.push('');

	const cycle = snapshot.cycle;
	if (!cycle) {
		lines.push('Активного цикла нет.');
		return lines.join('\n');
	}

	const routeDisplay = isRouteKind(cycle.routeKind)
		? routeTitle(cycle.routeKind)
		: cycle.routeKind;
	lines.push('## Цикл');
	lines.push(`- Маршрут: ${routeDisplay}`);
	lines.push(`- Порядок недель: ${cycle.weekOrder}`);
	lines.push(`- Статус: ${cycle.status}`);
	lines.push(`- Начат: ${at(cycle.startedAt)}`);
	if (cycle.completedAt !== null) {
		lines.push(`- Завершён: ${at(cycle.completedAt)}`);
	}
	lines.push('');

	lines.push('## Входной тест');
	const test = snapshot.test;
	if (!test) {
		lines.push('Записей нет.');
	} else {
		lines.push(`- Денег хватает на месяц базовой жизни: ${yesNo(test.moneyCoversMonth)}`);
		lines.push(`- Просроченных обязательств нет: ${yesNo(test.noOverdue)}`);
		lines.push(`- Ответы: ${test.answers}`);
		lines.push(`- Длительность, минут: ${Math.trunc(test.durationMillis / 60_000)}`);
	}
	lines.push('');

	lines.push('## Попытки недель');
	if (snapshot.attempts.length === 0) {
		lines.push('Записей нет.');
	}
	for (const attempt of snapshot.attempts) {
		lines.push(`### Неделя ${attempt.weekNumber}, попытка ${attempt.attempt}`);
		lines.push(`- Статус: ${attempt.status}`);
		lines.push(`- Маркер готовности: ${yesNo(attempt.markerConfirmed)}`);
		const answers = snapshot.calibration
			.filter((c) => c.attemptId === attempt.id)
			.sort((a, b) => a.questionIndex - b.questionIndex);
		for (const ans of answers) {
			lines.push(`- Калибровка ${ans.questionIndex + 1}: ${ans.text}`);
		}
	}
	lines.push('');

	lines.push(`## ${BlankCanon.phaseDiary.title}`);
	tableOrEmpty(lines, snapshot.diary, (entry) => {
		const sum = entry.amountKopecks !== null ? money(entry.amountKopecks) : '—';
		return `| ${at(entry.atMillis)} | ${sum} | ${entry.impulse} | ${entry.bodyMarker} | ${entry.context} | ${entry.fact} |`;
	});
	lines.push('');

	lines.push(`## ${BlankCanon.pointC.title}`);
	tableOrEmpty(lines, snapshot.wells, (entry) => {
		return `| ${at(entry.atMillis)} | ${entry.situation} | ${entry.question} | ${entry.spasm} | ${entry.pauseEffect} |`;
	});
	lines.push('');

	lines.push(`## ${BlankCanon.holter.title}`);
	tableOrEmpty(lines, snapshot.spends, (entry) => {
		return `| ${at(entry.atMillis)} | ${entry.node} | ${money(entry.amountKopecks)} | ${entry.cleanSheet ? 'чистый лист' : ''} | ${entry.note} |`;
	});
	lines.push('');

	lines.push('## Зеркальные счета');
	tableOrEmpty(lines, snapshot.bills, (bill) => {
		const status = bill.settledAt !== null ? `перевод ${at(bill.settledAt)}` : 'открыт';
		return `| ${money(bill.amountKopecks)} | открыт ${at(bill.openedAt)} | ${status} |`;
	});
	lines.push('');

	lines.push(`## ${BlankCanon.sources.title}`);
	tableOrEmpty(lines, snapshot.sources, (source) => {
		return `| ${source.name} | ${money(source.netIncomeKopecks)} | ${source.contractHours}+${source.frictionHours} ч | R ${source.frictionScore} |`;
	});
	lines.push('');

	lines.push('## Тренажёр цены');
	tableOrEmpty(lines, snapshot.rehearsals, (item) => {
		return `| ${at(item.createdAt)} | тишина ${yesNo(item.silenceHeld)} | ${item.outcome} |`;
	});
	lines.push('');

	lines.push(`## ${BlankCanon.work.title}`);
	tableOrEmpty(lines, snapshot.work, (item) => {
		return `| ${item.name} | ${item.mark} | D ${item.resultShare} | h ${item.hoursShare} | R ${item.frictionScore} |`;
	});
	tableOrEmpty(lines, snapshot.hours, (item) => `| ${item.day} | ${item.hours} ч | ${item.note} |`);
	lines.push('');

	lines.push('## Бланк 4. Два контура');
	const family = snapshot.family;
	if (!family) {
		lines.push('Записей нет.');
	} else {
		lines.push(`- Доходы: ${money(family.income1)} и ${money(family.income2)}`);
		lines.push(`- Фундамент: ${money(family.foundation)}`);
		lines.push(
			`- Фонд / личные доли: ${money(family.targetFund)} / ${money(family.personal1)} / ${money(family.personal2)}`
		);
		lines.push(`- Порог: ${money(family.threshold)}`);
		lines.push(`- Фраза: ${family.phrase}`);
		if (family.saturdayNote.trim().length > 0) {
			lines.push(`- Субботняя сверка: ${family.saturdayNote}`);
		}
	}
	lines.push('');

	lines.push('## Бланк 5. Масса покоя');
	const rest = snapshot.rest;
	if (!rest) {
		lines.push('Записей нет.');
	} else {
		lines.push(
			`- Опора ${money(rest.support)}, Инструмент ${money(rest.tool)}, Обз ${money(rest.obligations)}`
		);
		lines.push(`- Масса покоя: ${money(rest.balance)}`);
		lines.push(`- Профиль: ${rest.profile}, первое сечение ${rest.firstCutPercent}%`);
		lines.push(`- Счёт открыт: ${yesNo(rest.accountOpened)}, очередь: ${rest.strategy}`);
	}
	tableOrEmpty(lines, snapshot.debts, (debt) => {
		return `| ${debt.name} | ${money(debt.balance)} | ${debt.ratePercent}% | минимум ${money(debt.minPayment)} |`;
	});
	lines.push('');

	lines.push('## Бланк 6. Карта кризиса');
	const crisis = snapshot.crisis;
	if (!crisis) {
		lines.push('Записей нет.');
	} else {
		lines.push(`- Доступно: ${money(crisis.accessible)}`);
		lines.push(`- Штатный минимум: ${money(crisis.staffMinimum)}`);
		lines.push(`- Аварийный минимум: ${money(crisis.emergencyMinimum)}`);
		lines.push(`- Отсечение: ${crisis.cutList}`);
		lines.push(`- Кольцо опоры: ${crisis.supportRing}`);
		lines.push(`- Быстрый контур: ${crisis.offers}`);
		lines.push(`- Учебная тревога: ${yesNo(crisis.drillDone)}`);
	}
	tableOrEmpty(lines, snapshot.quarantines, (item) => {
		return `| ${item.kind} | ${at(item.startedAt)} — ${at(item.endsAt)} | ${item.reason} |`;
	});
	tableOrEmpty(lines, snapshot.tranches, (item) => {
		return `| ${at(item.atMillis)} | ${money(item.amount)} | запас ${item.runwayMonths} мес. |`;
	});
	lines.push('');

	lines.push('## Бланк 7. Веер');
	tableOrEmpty(lines, snapshot.branches, (item) => {
		return `| ${item.echelon} | ${item.name} | ${item.hoursPerWeek} ч | горизонт ${item.horizonDays ?? '—'} | ${item.closed ? 'закрыта' : 'открыта'} |`;
	});
	tableOrEmpty(
		lines,
		snapshot.channels,
		(item) => `| ${item.echelon} ${item.slot} | ${item.failurePoint} |`
	);
	lines.push('');

	lines.push('## Бланк 8. Инвестиционный паспорт');
	const passport = snapshot.passport;
	if (!passport) {
		lines.push('Записей нет.');
	} else {
		lines.push(passport.massStatus);
		lines.push(passport.contributionRule);
		lines.push(passport.horizonRule);
		lines.push(passport.allocation);
		lines.push(passport.riskLimit);
		lines.push(passport.stormRule);
		lines.push(passport.hygiene);
		lines.push(
			`- Счёт: ${money(passport.accountBalance)}, взнос ${money(passport.monthlyContribution)}`
		);
		lines.push(`- Стресс-тест 50%: ${yesNo(passport.drawdownOk)}`);
	}
	lines.push('');

	lines.push('## Бланк 9. Кластер');
	tableOrEmpty(lines, snapshot.people, (person) => {
		return `| ${person.name} | ${person.role} | ${person.transparency}/${person.word}/${person.coherence} | ${person.action} |`;
	});
	lines.push('');

	lines.push('## Бланки 10 и 11');
	const position = snapshot.position;
	if (!position) {
		lines.push('Сверки позиции нет.');
	} else {
		lines.push(`- Дело: ${position.craft}`);
		lines.push(`- Профицит: ${position.surplus}`);
		lines.push(`- Люди: ${position.people}`);
		lines.push(`- Горизонт: ${position.horizon}`);
		lines.push(`- Время: ${position.timeFeel}`);
		lines.push(`- Ответ: ${position.answer}`);
	}
	tableOrEmpty(lines, snapshot.rings, (ring) => {
		return `| Кольцо ${ring.ring} | ${ring.what} | доля ${ring.growthShare} | ${ring.hoursPerWeek} ч | ${ring.firstStone} |`;
	});
	lines.push('');

	lines.push('## Обслуживание');
	tableOrEmpty(
		lines,
		snapshot.maintenance,
		(item) => `| ${item.rhythm} | ${at(item.atMillis)} | ${item.note} |`
	);
	tableOrEmpty(
		lines,
		snapshot.markers,
		(item) => `| маркер ${item.marker} | ${yesNo(item.marked)} | ${at(item.atMillis)} |`
	);
	lines.push('');

	return lines.join('\n');
}
