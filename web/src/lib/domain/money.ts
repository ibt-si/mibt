// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { RUB, type CurrencyChoice } from './currency';

const INT64_MIN = -9223372036854775808n;
const INT64_MAX = 9223372036854775807n;

/**
 * Safely truncates a JS number to a signed 64-bit bigint, matching Kotlin's `Double.toLong()`
 * saturation semantics instead of throwing RangeError on NaN or Infinity.
 */
export function safeTruncBigInt(value: number): bigint {
	if (Number.isNaN(value)) return 0n;
	if (!Number.isFinite(value)) return value > 0 ? INT64_MAX : INT64_MIN;
	const truncated = Math.trunc(value);
	if (truncated >= 9223372036854775808) return INT64_MAX;
	if (truncated <= -9223372036854775808) return INT64_MIN;
	return BigInt(truncated);
}

function escapeRegex(text: string): string {
	return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Parses a typed amount into exact bigint minor units of `currency`.
 * Accepts both comma and dot decimals, applies HALF_UP rounding, and checks signed 64-bit bounds.
 */
export function parseMoney(text: string, currency: CurrencyChoice): bigint | null {
	let cleaned = text
		.trim()
		.replace(/[ \u00a0\u202f]/g, '');

	if (currency.symbol) {
		cleaned = cleaned.split(currency.symbol).join('');
	}
	if (currency.code) {
		cleaned = cleaned.replace(new RegExp(escapeRegex(currency.code), 'gi'), '');
	}
	cleaned = cleaned.split('₽').join('').split('−').join('-').split(',').join('.');

	if (!cleaned || cleaned === '-' || cleaned === '+' || cleaned === '.') {
		return null;
	}

	const match = /^([+-])?(?:(\d+)(?:\.(\d*))?|\.(\d+))$/.exec(cleaned);
	if (!match) return null;

	const negative = match[1] === '-';
	const intPart = match[2] ?? '0';
	const fracPart = match[3] ?? match[4] ?? '';

	const scale = currency.fractionDigits;
	let scaledDigits: string;
	let roundUp = false;

	if (fracPart.length <= scale) {
		scaledDigits = intPart + fracPart.padEnd(scale, '0');
	} else {
		scaledDigits = intPart + fracPart.slice(0, scale);
		const nextDigit = fracPart.charCodeAt(scale) - 48;
		roundUp = nextDigit >= 5;
	}

	let magnitude = BigInt(scaledDigits);
	if (roundUp) magnitude += 1n;

	const result = negative ? -magnitude : magnitude;
	if (result < INT64_MIN || result > INT64_MAX) return null;
	return result;
}

/** Formats minor units of `currency` using a comma decimal separator and a symbol suffix. */
export function formatMoney(minor: bigint, currency: CurrencyChoice): string {
	const negative = minor < 0n;
	const value = negative ? -minor : minor;
	const unit = currency.unit;
	let body: string;
	if (currency.fractionDigits === 0 || value % unit === 0n) {
		body = (value / unit).toString();
	} else {
		const whole = value / unit;
		const fraction = (value % unit).toString().padStart(currency.fractionDigits, '0');
		body = `${whole},${fraction}`;
	}
	return `${negative ? '−' : ''}${body} ${currency.symbol}`;
}

export function parseRubles(text: string): bigint | null {
	return parseMoney(text, RUB);
}

export function formatRubles(kopecks: bigint): string {
	return formatMoney(kopecks, RUB);
}

export function formatRatio(ratio: number): string {
	const percent = ratio * 100.0;
	const rounded = Math.round(percent * 10.0) / 10.0;
	const text = rounded % 1.0 === 0.0 ? Math.trunc(rounded).toString() : rounded.toFixed(1);
	return `${text}%`;
}

export function formatHours(hours: number): string {
	const rounded = Math.round(hours * 10.0) / 10.0;
	return rounded % 1.0 === 0.0 ? Math.trunc(rounded).toString() : rounded.toFixed(1);
}

export function formatPoints(points: number): string {
	const rounded = Math.round(points * 10.0) / 10.0;
	const text = rounded % 1.0 === 0.0 ? Math.trunc(rounded).toString() : rounded.toFixed(1);
	return `${text}%`;
}

export function formatIndex(index: number): string {
	return index.toFixed(2);
}

export function formatPerHour(minorPerHour: number, currency: CurrencyChoice = RUB): string {
	const truncated = Number.isFinite(minorPerHour) ? BigInt(Math.trunc(minorPerHour)) : 0n;
	return `${formatMoney(truncated, currency)}/ч`;
}

export function formatYield(ratio: number): string {
	const rounded = Math.round(ratio * 100.0) / 100.0;
	return rounded % 1.0 === 0.0 ? Math.trunc(rounded).toString() : rounded.toFixed(2);
}
