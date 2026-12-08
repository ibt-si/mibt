// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
	allCurrencyChoices,
	CRYPTO_CHOICES,
	currencyFromCode,
	systemDefaultCurrency
} from './currency';
import { formatMoney, formatRubles, parseMoney, parseRubles } from './money';

describe('Currency & Money', () => {
	it('ruble wrappers keep the book format', () => {
		expect(formatRubles(4_700_00n)).toBe('4700 ₽');
		expect(formatRubles(150_50n)).toBe('150,50 ₽');
		expect(formatRubles(-10_00n)).toBe('−10 ₽');
		expect(parseRubles('4 700 ₽')).toBe(4_700_00n);
		expect(parseRubles('150,50')).toBe(150_50n);
	});

	it('crypto uses its own bigint precision (including XMR 12 decimals)', () => {
		const btc = currencyFromCode('BTC');
		expect(btc.fractionDigits).toBe(8);
		expect(formatMoney(50_000_000n, btc)).toBe('0,50000000 ₿');
		expect(parseMoney('0,5 BTC', btc)).toBe(50_000_000n);

		const eth = currencyFromCode('ETH');
		expect(eth.fractionDigits).toBe(6);
		expect(formatMoney(250_000n, eth)).toBe('0,250000 Ξ');

		const gram = currencyFromCode('GRAM');
		expect(gram.fractionDigits).toBe(9);
		expect(formatMoney(1_500_000_000n, gram)).toBe('1,500000000 ◈');
		expect(parseMoney('1,5 ◈', gram)).toBe(1_500_000_000n);

		const xmr = currencyFromCode('XMR');
		expect(xmr.fractionDigits).toBe(12);
		const tiny = 1_000_000_000_001n;
		expect(formatMoney(tiny, xmr)).toBe('1,000000000001 ɱ');
		expect(parseMoney('1,000000000001 XMR', xmr)).toBe(tiny);

		// Beyond IEEE-754 MAX_SAFE_INTEGER (9_007_199_254_740_991)
		const largeXmr = 100_000_000_000_000_001n;
		expect(parseMoney('100000,000000000001 XMR', xmr)).toBe(largeXmr);
		expect(formatMoney(largeXmr, xmr)).toBe('100000,000000000001 ɱ');
	});

	it('handles HALF_UP rounding, invalid inputs, and signed 64-bit bounds', () => {
		expect(parseRubles('1,005')).toBe(101n);
		expect(parseRubles('1,004')).toBe(100n);
		expect(parseRubles('−1,005')).toBe(-101n);
		expect(parseRubles('')).toBeNull();
		expect(parseRubles('-')).toBeNull();
		expect(parseRubles('.')).toBeNull();
		expect(parseRubles('abc')).toBeNull();
		// Overflow beyond signed 64-bit max
		expect(parseRubles('99999999999999999999')).toBeNull();
	});

	it('fiat precision comes from Intl', () => {
		const jpy = currencyFromCode('JPY', 'en-US');
		expect(jpy.fractionDigits).toBe(0);
		expect(formatMoney(1_500n, jpy).startsWith('1500 ')).toBe(true);

		const rub = currencyFromCode('RUB', 'ru-RU');
		expect(rub.fractionDigits).toBe(2);
		expect(rub.symbol).toBe('₽');
		expect(parseMoney('12,34 ₽', rub)).toBe(12_34n);
	});

	it('system default follows locale with ruble fallback', () => {
		expect(systemDefaultCurrency('ru-RU').code).toBe('RUB');
		expect(systemDefaultCurrency('en-US').code).toBe('USD');
		expect(systemDefaultCurrency('de-DE').code).toBe('EUR');
		expect(systemDefaultCurrency('en').code).toBe('RUB');
		expect(currencyFromCode('NOPE').code).toBe('RUB');
	});

	it('picker lists crypto and active fiat currencies without retired/test codes', () => {
		const all = allCurrencyChoices('en-US');
		const codes = new Set(all.map((c) => c.code));
		for (const code of ['BTC', 'ETH', 'GRAM', 'XMR', 'BNB', 'SOL', 'XRP', 'RUB', 'USD', 'EUR']) {
			expect(codes.has(code)).toBe(true);
		}
		expect(codes.has('USDT')).toBe(false);
		expect(codes.has('XXX')).toBe(false);
		expect(codes.has('XTS')).toBe(false);
		expect(codes.has('ADP')).toBe(false);
		expect(CRYPTO_CHOICES).toHaveLength(7);
	});
});
