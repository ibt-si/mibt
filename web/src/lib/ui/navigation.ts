// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { BlankCanon } from '../content/blanks';
import { JournalCanon } from '../content/journalCanon';

export type GateTarget = 'holter' | 'sources' | 'rest' | 'crisis' | 'capital';

const GATE_ROUTES: Record<string, GateTarget> = {
	'/holter': 'holter',
	'/sources': 'sources',
	'/rest': 'rest',
	'/crisis': 'crisis',
	'/capital': 'capital'
};

export function decodeGateRoute(target: string): string {
	switch (target) {
		case 'holter':
			return '/holter';
		case 'sources':
			return '/sources';
		case 'rest':
			return '/rest';
		case 'crisis':
			return '/crisis';
		case 'capital':
			return '/capital';
		default:
			return '/';
	}
}

export function appUrl(path: string): string {
	return resolve(path as '/');
}

export async function navigateTo(path: string, opts?: { replaceState?: boolean }): Promise<void> {
	await goto(appUrl(path), opts);
}

/** Navigates through the 60-second SilenceGate for financial calculation sheets. */
export async function openInstrument(path: string): Promise<void> {
	const gate = GATE_ROUTES[path];
	if (gate) {
		await navigateTo(`/silence/${gate}`);
	} else {
		await navigateTo(path);
	}
}

export function isTopLevelRouteId(routeId: string | null): boolean {
	return (
		routeId === '/' ||
		routeId === '/map' ||
		routeId === '/scripts' ||
		routeId === '/maintenance'
	);
}

export function screenTitle(
	routeId: string | null,
	weekParam: number | null,
	currentWeek: number | null,
	intake: boolean
): string {
	switch (routeId) {
		case null:
		case '/':
			if (intake) return 'Как пользоваться журналом';
			if (currentWeek === null) return 'Штатное обслуживание';
			return JournalCanon.week(currentWeek).title;
		case '/guide':
			return 'Как пользоваться журналом';
		case '/map':
			return 'Маршрут';
		case '/week/[number]':
			return weekParam !== null && weekParam >= 1 && weekParam <= 12
				? JournalCanon.week(weekParam).title
				: 'Бортовой журнал';
		case '/silence/[target]':
			return 'Минута тишины';
		case '/holter':
			return BlankCanon.holter.title;
		case '/quick-spend':
			return 'Быстрая запись траты';
		case '/pause':
			return BlankCanon.phaseDiary.title;
		case '/pointc':
			return BlankCanon.pointC.title;
		case '/sources':
			return BlankCanon.sources.title;
		case '/price':
			return 'Тренажёр цены';
		case '/work':
			return BlankCanon.work.title;
		case '/family':
			return 'Два контура';
		case '/rest':
			return 'Масса покоя';
		case '/crisis':
			return 'Карта кризиса';
		case '/fan':
			return 'Карта веера';
		case '/capital':
			return 'Инвестиционный паспорт';
		case '/cluster':
			return 'Карта кластера';
		case '/crystal':
			return 'Кристалл смысла';
		case '/maintenance':
			return 'Штатное обслуживание';
		case '/scripts':
			return 'Речевые скрипты';
		case '/export':
			return 'Экспорт телеметрии';
		case '/intake':
			return 'Входной тест';
		default:
			return 'Бортовой журнал';
	}
}

export function screenSubtitle(
	routeId: string | null,
	weekParam: number | null,
	currentWeek: number | null,
	intake: boolean,
	title: string
): string {
	let context: string;
	if (routeId === '/intake') context = 'Входной тест';
	else if (intake) context = 'Сначала порядок работы, затем тест';
	else if (routeId === '/guide') context = 'Порядок работы с журналом';
	else if (routeId === '/map') context = 'Маршрут цикла';
	else if (routeId === '/scripts') context = 'Фразы и шаблоны';
	else if (routeId === '/export') context = 'Markdown';
	else if (routeId === '/week/[number]' && weekParam !== null) context = `Неделя ${weekParam}`;
	else if (routeId === '/holter' || routeId === '/quick-spend') context = 'Неделя 3. Бланк';
	else if (routeId === '/sources') context = 'Неделя 4. Бланк';
	else if (routeId === '/price') context = 'Недели 4–5. Тренажёр цены';
	else if (routeId === '/work') context = 'Неделя 5. Бланк';
	else if (routeId === '/family') context = 'Неделя 6. Бланк';
	else if (routeId === '/rest') context = 'Неделя 7. Бланк';
	else if (routeId === '/crisis') context = 'Неделя 8. Бланк';
	else if (routeId === '/fan') context = 'Неделя 9. Бланк';
	else if (routeId === '/capital') context = 'Неделя 10. Бланк';
	else if (routeId === '/cluster') context = 'Неделя 11. Бланк';
	else if (routeId === '/crystal') context = 'Неделя 12. Бланк';
	else if (routeId === '/silence/[target]') context = 'Минута перед расчётом';
	else if (currentWeek === null) context = 'Штатное обслуживание';
	else context = `Неделя ${currentWeek}`;

	return context === title ? 'Бортовой журнал' : context;
}
