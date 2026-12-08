// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { BlankCanon, type BlankCanon as BlankCanonType } from './blanks';

function allTexts(blank: BlankCanonType): string[] {
	const out: string[] = [
		blank.title,
		blank.entriesTitle,
		...blank.columns,
		...blank.notes,
		...blank.rowLabels,
		...blank.totalLabels
	];
	for (const table of blank.referenceTables) {
		if (table.title) out.push(table.title);
		out.push(...table.header);
		for (const row of table.rows) out.push(...row);
	}
	for (const row of blank.examples) out.push(...row);
	return out;
}

describe('BlankCanon', () => {
	it('preserves structural invariants', () => {
		const blanks = BlankCanon.all;
		expect(blanks.map((b) => b.number)).toEqual(['1', '2а', '2', '3', '3н']);
		expect(blanks.find((b) => b.number.startsWith('2'))!.number.charCodeAt(1)).toBe(0x0430);
		for (const blank of blanks) {
			expect(blank.title).toMatch(/^Бланк \S+\. .+/);
			expect(blank.title.startsWith(`Бланк ${blank.number}.`)).toBe(true);
			for (const cell of allTexts(blank)) {
				expect(cell).not.toContain('\\.');
				expect(cell).not.toContain('\\=');
				expect(cell).not.toContain('**');
			}
			for (const table of blank.referenceTables) {
				expect(table.header.length).toBeGreaterThan(0);
				for (const row of table.rows) {
					expect(row.length).toBe(table.header.length);
				}
			}
			if (blank.entriesTitle.length > 0) {
				expect(blank.entriesTitle.endsWith(':')).toBe(false);
			}
			for (const row of blank.examples) {
				expect(row.length).toBe(blank.columns.length);
			}
		}
		expect(BlankCanon.phaseDiary.examples.length).toBeGreaterThan(0);
		expect(BlankCanon.pointC.examples.length).toBeGreaterThan(0);
		for (const b of [BlankCanon.holter, BlankCanon.sources, BlankCanon.work]) {
			expect(b.examples).toEqual([]);
		}
		const marker = blanks.find((b) => b.number === '1')!.referenceTables[0];
		expect(marker.rows.map((r) => r[0])).toEqual([
			'Дыхание',
			'Тонус и опора',
			'Ощущение времени',
			'Ожидание',
			'Послевкусие через 24 часа'
		]);
	});

	it('matches phaseDiary heading and tables', () => {
		const blank = BlankCanon.phaseDiary;
		expect(blank.title).toBe('Бланк 1. Дневник фазы');
		expect(blank.entriesTitle).toBe('Дневник');
		expect(blank.columns).toEqual([
			'Дата и время',
			'Контекст и сумма',
			'Телесный маркер за 3 секунды до оплаты',
			'Метка: П (пустота) / Н (наполненность)',
			'Факт без оценки'
		]);
		expect(blank.referenceTables).toHaveLength(1);
		expect(blank.referenceTables[0].title).toBe('Сверочная таблица телесных маркеров');
	});

	it('matches pointC heading and tables', () => {
		const blank = BlankCanon.pointC;
		expect(blank.title).toBe('Бланк 2а. Колодец или Точка C');
		expect(blank.entriesTitle).toBe('Журнал спазмов');
		expect(blank.title.charCodeAt(blank.title.length - 1)).toBe(0x43);
		expect(blank.referenceTables[0].title).toBeNull();
		expect(blank.examples[0][blank.examples[0].length - 1]).toContain('—');
	});

	it('matches holter heading, columns, and skip rule', () => {
		const blank = BlankCanon.holter;
		expect(blank.title).toBe('Бланк 2. Холтер четырёх узлов');
		expect(blank.title.charCodeAt(blank.title.indexOf('ё'))).toBe(0x0451);
		expect(blank.columns[2].charCodeAt(1)).toBe(0x2081);
		expect(blank.columns[blank.columns.length - 1].charCodeAt(0)).toBe(0x03b7);
		expect(blank.rowLabels).toEqual([
			'День 1',
			'День 2',
			'День 3',
			'День 4',
			'День 5',
			'День 6',
			'День 7',
			'Итого за неделю'
		]);
		expect(blank.notes).toEqual([
			'Правило пропусков: если вечер пропущен, примерная сумма вписывается в U₄, и запись спокойно продолжается с сегодняшнего вечера. Холтер из-за пропуска не бросается.'
		]);
	});

	it('matches sources heading, columns, and friction note', () => {
		const blank = BlankCanon.sources;
		expect(blank.title).toBe('Бланк 3. Индекс сопротивления источников');
		expect(blank.columns[0].charCodeAt(0)).toBe(0x2116);
		expect(blank.columns[3].charCodeAt(1)).toBe(0x1d62);
		expect(blank.columns[6]).toContain('–');
		expect(blank.totalLabels).toEqual(['Итого', '100%', 'Sср =', 'Строк с Fᵢ ≥ 2:']);
		expect(blank.totalLabels[2].charCodeAt(0)).toBe(0x0053);
		expect(blank.totalLabels[2].charCodeAt(1)).toBe(0x0441);
		expect(blank.notes[0]).toContain('—');
	});

	it('matches work heading, quadrants, and control rule', () => {
		const blank = BlankCanon.work;
		expect(blank.title).toBe('Бланк 3н. Дела участка');
		expect(blank.columns[5]).toContain('×');
		const table = blank.referenceTables[0];
		expect(table.title).toBe('Квадранты');
		expect(table.header).toEqual(['', 'Rᵢ ≤ 5', 'Rᵢ ≥ 6']);
		expect(table.header[1]).toContain('≤');
		expect(table.header[2]).toContain('≥');
		expect(table.rows[1][0]).toContain('<');
		expect(blank.totalLabels).toEqual(['Итого', '100%']);
		expect(blank.notes[0]).toBe(
			'Контрольное правило: дело с Fᵢ ≥ 2 считается делом квадранта IV, даже если по ощущениям оно спокойное.'
		);
	});
});
