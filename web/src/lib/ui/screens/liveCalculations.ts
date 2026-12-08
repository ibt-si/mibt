// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import {
	moneyCurrency,
	parseLetters,
	type JournalUi
} from '../../data/entities';
import {
	carryingMinimum,
	circleLabel,
	circleOf,
	cohesion,
	echelonHours,
	eta,
	etaBand,
	etaBandLabel,
	familyRemainder,
	fiZone,
	fiZoneLabel,
	futureValue,
	hourlyRate,
	profileMonths,
	quadrant,
	quadrantLabel,
	resistanceByRates,
	resistanceByShares,
	runwayMonths,
	runwayZone,
	runwayZoneLabel,
	splitCoupon,
	weeklyTranche,
	weeklyTrancheRemainder,
	type EtaBand,
	type RunwayZone
} from '../../domain/formulas';
import { epochMillisToIsoDate } from '../../domain/holter';
import { formatHours, formatMoney, formatRatio, safeTruncBigInt } from '../../domain/money';
import { routeExplanation } from '../../domain/routePlanner';
import type { CardTone } from '../components/SectionCard.svelte';

export function runwayTone(zone: RunwayZone): CardTone {
	if (zone === 'CRITICAL' || zone === 'VULNERABLE') return 'error';
	if (zone === 'BELOW_NORM') return 'tertiary';
	return 'primary';
}

export function etaTone(band: EtaBand): CardTone {
	if (band === 'OVERHEATED') return 'error';
	if (band === 'WORKING') return 'primary';
	return 'tertiary';
}

export function routeReason(ui: JournalUi): string | null {
	const cycle = ui.cycle;
	const test = ui.test;
	if (!cycle || !test) return null;
	const letters = parseLetters(test.answers);
	if (letters.length !== 7) return null;
	return routeExplanation(
		{
			moneyCoversMonth: test.moneyCoversMonth,
			noOverdue: test.noOverdue,
			items: letters
		},
		cycle.fullCycleCompleted
	);
}

export function impulseShareLine(entries: number, empty: number): string | null {
	if (entries === 0) return null;
	return `Доля импульсов из пустоты: ${formatRatio(empty / entries)}.`;
}

export function currentEta(ui: JournalUi): number | null {
	const sum = (node: string) =>
		ui.spends.reduce((acc, s) => (s.node === node ? acc + s.amountKopecks : acc), 0n);
	return eta(sum('U1'), sum('U2'), sum('U3'), sum('U4'));
}

export function etaLine(ui: JournalUi): string {
	const currency = moneyCurrency(ui);
	const sum = (node: string) =>
		ui.spends.reduce((acc, s) => (s.node === node ? acc + s.amountKopecks : acc), 0n);
	const ratio = eta(sum('U1'), sum('U2'), sum('U3'), sum('U4'));
	if (ratio === null) return 'η появится после первой траты вне обязательств.';
	return `η = ${formatRatio(ratio)}. ${etaBandLabel(etaBand(ratio))}. Обязательства ${formatMoney(sum('OBZ'), currency)} в формулу не входят.`;
}

export function filledEvenings(ui: JournalUi): number {
	return new Set(ui.spends.map((s) => epochMillisToIsoDate(s.atMillis))).size;
}

export function loggedHourDays(ui: JournalUi): number {
	return new Set(ui.hours.map((h) => h.day)).size;
}

export function markerReady(ui: JournalUi, number: number): boolean {
	if (number === 3) return filledEvenings(ui) >= 12;
	if (number === 5) return loggedHourDays(ui) >= 14;
	return true;
}

export function markerBlocked(ui: JournalUi, number: number): string {
	if (number === 3) {
		return `Маркер откроется после 12 заполненных вечеров. Сейчас ${filledEvenings(ui)}.`;
	}
	if (number === 5) {
		return `Маркер откроется после 14 дней с часами. Сейчас ${loggedHourDays(ui)}.`;
	}
	return '';
}

export function liveCalculationTone(ui: JournalUi, number: number): CardTone {
	if (number === 3) {
		const ratio = currentEta(ui);
		return ratio === null ? 'surface' : etaTone(etaBand(ratio));
	}
	if (number === 7) {
		const rest = ui.rest;
		if (!rest) return 'surface';
		const months = runwayMonths(
			rest.balance,
			carryingMinimum(rest.support, rest.tool, rest.obligations)
		);
		const profile = profileMonths(rest.profile);
		return months === null ? 'surface' : runwayTone(runwayZone(months, profile));
	}
	return 'secondary';
}

export function liveCalculation(ui: JournalUi, number: number): string {
	const currency = moneyCurrency(ui);
	switch (number) {
		case 1:
			return (
				impulseShareLine(
					ui.diary.length,
					ui.diary.filter((d) => d.impulse === 'EMPTY').length
				) ?? 'Записей пока нет.'
			);
		case 2: {
			const all = ui.wells.length;
			const well = ui.wells.filter((w) => w.question === 'WELL').length;
			return all === 0
				? 'Записей пока нет.'
				: `Доля решений из колодца: ${formatRatio(well / all)}.`;
		}
		case 3:
			return etaLine(ui);
		case 4: {
			if (ui.sources.length === 0) {
				return 'Источников пока нет. S и Fᵢ появятся после первой строки.';
			}
			const rates = ui.sources.map((s) =>
				hourlyRate(s.netIncomeKopecks, s.compensatoryNoiseKopecks, s.contractHours, s.frictionHours)
			);
			const known = rates.filter((r): r is number => r !== null);
			const average = known.length === 0 ? null : known.reduce((a, b) => a + b, 0) / known.length;
			return ui.sources
				.map((source, idx) => {
					const rate = rates[idx];
					const resistance =
						rate !== null && average !== null
							? resistanceByRates(source.frictionScore, average, rate)
							: null;
					const rateText =
						rate !== null ? `${formatMoney(safeTruncBigInt(rate), currency)}/ч` : '—';
					const indexText =
						resistance !== null
							? `${resistance.toFixed(2)}. ${fiZoneLabel(fiZone(resistance))}`
							: '—';
					return `${source.name}: S ${rateText}, Fᵢ ${indexText}`;
				})
				.join('\n');
		}
		case 5: {
			const header = `Дней с часами: ${loggedHourDays(ui)} из 14.`;
			if (ui.work.length === 0) return `${header} Квадранты появятся после первого дела.`;
			const lines = ui.work
				.map((item) => {
					const yieldRatio = item.hoursShare === 0 ? 0 : item.resultShare / item.hoursShare;
					const idx = resistanceByShares(item.frictionScore, item.hoursShare, item.resultShare) ?? 0;
					return `${item.name}: ${quadrantLabel(quadrant(yieldRatio, item.frictionScore, idx))}, Fᵢ ${idx.toFixed(2)}`;
				})
				.join('\n');
			return `${header}\n${lines}`;
		}
		case 6: {
			const plan = ui.family;
			if (!plan) return 'Два контура ещё не сохранены.';
			const left = familyRemainder(plan.income1, plan.income2, plan.foundation);
			return `Фундамент ${formatMoney(plan.foundation, currency)}, целевой фонд ${formatMoney(plan.targetFund, currency)}, личные доли ${formatMoney(plan.personal1, currency)} и ${formatMoney(plan.personal2, currency)}. Остаток после фундамента ${formatMoney(left, currency)}.`;
		}
		case 7: {
			const rest = ui.rest;
			if (!rest) return 'Масса покоя ещё не записана.';
			const minimum = carryingMinimum(rest.support, rest.tool, rest.obligations);
			const months = runwayMonths(rest.balance, minimum);
			const profile = profileMonths(rest.profile);
			const zone = months !== null ? runwayZoneLabel(runwayZone(months, profile), profile) : '—';
			const runway = months !== null ? `${months.toFixed(1)} мес.` : '—';
			return `Emin ${formatMoney(minimum, currency)}. M = B / Emin = ${runway}. ${zone}. Первое сечение ${rest.firstCutPercent.toFixed(0)}%.`;
		}
		case 8: {
			const map = ui.crisis;
			if (!map) return 'Карта кризиса ещё не сохранена.';
			const tranche = weeklyTranche(map.emergencyMinimum);
			const remainder = weeklyTrancheRemainder(map.emergencyMinimum);
			const leftover =
				remainder === 0n ? '' : ` Остаток ${formatMoney(remainder, currency)} остаётся в запасе.`;
			const open = ui.quarantines.some((q) => q.endsAt > Date.now());
			const gate = open ? 'Карантин на резкие решения ещё идёт.' : 'Открытого карантина нет.';
			return `Аварийный минимум ${formatMoney(map.emergencyMinimum, currency)}. Недельный транш ${formatMoney(tranche, currency)}.${leftover} ${gate}`;
		}
		case 9: {
			const hours = (echelon: string) =>
				ui.branches
					.filter((b) => b.echelon === echelon && !b.closed)
					.reduce((acc, b) => acc + b.hoursPerWeek, 0);
			const total = hours('CORE') + hours('GROWTH') + hours('SEARCH');
			const base = total === 0 ? 40.0 : total;
			return `Ядро ${formatHours(hours('CORE'))} ч при цели ${formatHours(echelonHours(base, 0.6))}, рост ${formatHours(hours('GROWTH'))} ч при цели ${formatHours(echelonHours(base, 0.3))}, поиск ${formatHours(hours('SEARCH'))} ч при цели ${formatHours(echelonHours(base, 0.1))}.`;
		}
		case 10: {
			const passport = ui.passport;
			if (!passport) return 'Паспорт ещё не сохранён.';
			const half = passport.accountBalance / 2n;
			const illustrated = futureValue(
				passport.monthlyContribution,
				passport.annualRate,
				passport.years * 12
			);
			const [reinvest, support, crystal] = splitCoupon(
				passport.monthlyContribution,
				passport.reinvestPercent,
				passport.supportPercent,
				passport.crystalPercent
			);
			return `Просадка 50% оставляет ${formatMoney(half, currency)}. Иллюстрация счёта ${formatMoney(safeTruncBigInt(illustrated), currency)}. Делёж взноса: реинвест ${formatMoney(reinvest, currency)}, Опора ${formatMoney(support, currency)}, Кристалл ${formatMoney(crystal, currency)}.`;
		}
		case 11: {
			if (ui.people.length === 0) return 'В кластере пока никого нет.';
			return ui.people
				.map((person) => {
					const idx = cohesion(person.transparency, person.word, person.coherence);
					return `${person.name}: Kᵢ ${idx.toFixed(1)}, ${circleLabel(circleOf(idx, person.transparency, person.word, person.coherence))}`;
				})
				.join('\n');
		}
		case 12: {
			if (ui.rings.length === 0) return 'Кольца ещё не записаны.';
			return ui.rings
				.map(
					(ring) =>
						`Кольцо ${ring.ring}: ${formatHours(ring.hoursPerWeek)} ч, доля узла Рост ${ring.growthShare.toFixed(0)}%.`
				)
				.join('\n');
		}
		default:
			return '';
	}
}
