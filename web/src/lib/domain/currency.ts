// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

export interface CurrencyChoice {
	readonly code: string;
	readonly label: string;
	readonly symbol: string;
	readonly fractionDigits: number;
	readonly crypto: boolean;
	/** One whole unit, expressed in stored minor units (10^fractionDigits). */
	readonly unit: bigint;
}

const UNIT_CACHE: readonly bigint[] = Array.from({ length: 13 }, (_, n) => 10n ** BigInt(n));

export function currencyUnit(fractionDigits: number): bigint {
	return UNIT_CACHE[fractionDigits] ?? 10n ** BigInt(Math.max(0, fractionDigits));
}

function makeChoice(
	code: string,
	label: string,
	symbol: string,
	fractionDigits: number,
	crypto = false
): CurrencyChoice {
	return {
		code,
		label,
		symbol,
		fractionDigits,
		crypto,
		unit: currencyUnit(fractionDigits)
	};
}

/** The book's currency, used for legacy rows and as a safe fallback. */
export const RUB: CurrencyChoice = makeChoice('RUB', 'Российский рубль', '₽', 2, false);

/** The 7 cryptocurrencies offered alongside the active fiat currency list. */
export const CRYPTO_CHOICES: readonly CurrencyChoice[] = [
	makeChoice('BTC', 'Bitcoin (BTC)', '₿', 8, true),
	makeChoice('ETH', 'Ethereum (ETH)', 'Ξ', 6, true),
	makeChoice('GRAM', 'Gram (GRAM)', '◈', 9, true),
	makeChoice('XMR', 'Monero (XMR)', 'ɱ', 12, true),
	makeChoice('BNB', 'BNB (BNB)', 'BNB', 8, true),
	makeChoice('SOL', 'Solana (SOL)', 'SOL', 9, true),
	makeChoice('XRP', 'Ripple (XRP)', 'XRP', 6, true)
];

/**
 * Active ISO-3166 alpha-2 region -> circulating ISO-4217 currency code.
 * Keeps retired national currencies and fund/metal/test codes (XXX, XTS) out of the picker.
 */
const REGION_TO_CURRENCY: Readonly<Record<string, string>> = {
	AD: 'EUR', AE: 'AED', AF: 'AFN', AG: 'XCD', AI: 'XCD', AL: 'ALL', AM: 'AMD', AO: 'AOA',
	AR: 'ARS', AS: 'USD', AT: 'EUR', AU: 'AUD', AW: 'AWG', AX: 'EUR', AZ: 'AZN', BA: 'BAM',
	BB: 'BBD', BD: 'BDT', BE: 'EUR', BF: 'XOF', BG: 'BGN', BH: 'BHD', BI: 'BIF', BJ: 'XOF',
	BL: 'EUR', BM: 'BMD', BN: 'BND', BO: 'BOB', BQ: 'USD', BR: 'BRL', BS: 'BSD', BT: 'BTN',
	BV: 'NOK', BW: 'BWP', BY: 'BYN', BZ: 'BZD', CA: 'CAD', CC: 'AUD', CD: 'CDF', CF: 'XAF',
	CG: 'XAF', CH: 'CHF', CI: 'XOF', CK: 'NZD', CL: 'CLP', CM: 'XAF', CN: 'CNY', CO: 'COP',
	CR: 'CRC', CU: 'CUP', CV: 'CVE', CW: 'XCG', CX: 'AUD', CY: 'EUR', CZ: 'CZK', DE: 'EUR',
	DJ: 'DJF', DK: 'DKK', DM: 'XCD', DO: 'DOP', DZ: 'DZD', EC: 'USD', EE: 'EUR', EG: 'EGP',
	EH: 'MAD', ER: 'ERN', ES: 'EUR', ET: 'ETB', FI: 'EUR', FJ: 'FJD', FK: 'FKP', FM: 'USD',
	FO: 'DKK', FR: 'EUR', GA: 'XAF', GB: 'GBP', GD: 'XCD', GE: 'GEL', GF: 'EUR', GG: 'GBP',
	GH: 'GHS', GI: 'GIP', GL: 'DKK', GM: 'GMD', GN: 'GNF', GP: 'EUR', GQ: 'XAF', GR: 'EUR',
	GS: 'GBP', GT: 'GTQ', GU: 'USD', GW: 'XOF', GY: 'GYD', HK: 'HKD', HM: 'AUD', HN: 'HNL',
	HR: 'EUR', HT: 'HTG', HU: 'HUF', ID: 'IDR', IE: 'EUR', IL: 'ILS', IM: 'GBP', IN: 'INR',
	IO: 'USD', IQ: 'IQD', IR: 'IRR', IS: 'ISK', IT: 'EUR', JE: 'GBP', JM: 'JMD', JO: 'JOD',
	JP: 'JPY', KE: 'KES', KG: 'KGS', KH: 'KHR', KI: 'AUD', KM: 'KMF', KN: 'XCD', KP: 'KPW',
	KR: 'KRW', KW: 'KWD', KY: 'KYD', KZ: 'KZT', LA: 'LAK', LB: 'LBP', LC: 'XCD', LI: 'CHF',
	LK: 'LKR', LR: 'LRD', LS: 'LSL', LT: 'EUR', LU: 'EUR', LV: 'EUR', LY: 'LYD', MA: 'MAD',
	MC: 'EUR', MD: 'MDL', ME: 'EUR', MF: 'EUR', MG: 'MGA', MH: 'USD', MK: 'MKD', ML: 'XOF',
	MM: 'MMK', MN: 'MNT', MO: 'MOP', MP: 'USD', MQ: 'EUR', MR: 'MRU', MS: 'XCD', MT: 'EUR',
	MU: 'MUR', MV: 'MVR', MW: 'MWK', MX: 'MXN', MY: 'MYR', MZ: 'MZN', NA: 'NAD', NC: 'XPF',
	NE: 'XOF', NF: 'AUD', NG: 'NGN', NI: 'NIO', NL: 'EUR', NO: 'NOK', NP: 'NPR', NR: 'AUD',
	NU: 'NZD', NZ: 'NZD', OM: 'OMR', PA: 'PAB', PE: 'PEN', PF: 'XPF', PG: 'PGK', PH: 'PHP',
	PK: 'PKR', PL: 'PLN', PM: 'EUR', PN: 'NZD', PR: 'USD', PS: 'ILS', PT: 'EUR', PW: 'USD',
	PY: 'PYG', QA: 'QAR', RE: 'EUR', RO: 'RON', RS: 'RSD', RU: 'RUB', RW: 'RWF', SA: 'SAR',
	SB: 'SBD', SC: 'SCR', SD: 'SDG', SE: 'SEK', SG: 'SGD', SH: 'SHP', SI: 'EUR', SJ: 'NOK',
	SK: 'EUR', SL: 'SLE', SM: 'EUR', SN: 'XOF', SO: 'SOS', SR: 'SRD', SS: 'SSP', ST: 'STN',
	SV: 'USD', SX: 'XCG', SY: 'SYP', SZ: 'SZL', TC: 'USD', TD: 'XAF', TF: 'EUR', TG: 'XOF',
	TH: 'THB', TJ: 'TJS', TK: 'NZD', TL: 'USD', TM: 'TMT', TN: 'TND', TO: 'TOP', TR: 'TRY',
	TT: 'TTD', TV: 'AUD', TW: 'TWD', TZ: 'TZS', UA: 'UAH', UG: 'UGX', UM: 'USD', US: 'USD',
	UY: 'UYU', UZ: 'UZS', VA: 'EUR', VC: 'XCD', VE: 'VES', VG: 'USD', VI: 'USD', VN: 'VND',
	VU: 'VUV', WF: 'XPF', WS: 'WST', XK: 'EUR', YE: 'YER', YT: 'EUR', ZA: 'ZAR', ZM: 'ZMW',
	ZW: 'ZWG'
};

const ACTIVE_FIAT_CODES: ReadonlySet<string> = new Set(Object.values(REGION_TO_CURRENCY));

function defaultLocale(): string {
	if (typeof navigator !== 'undefined' && navigator.language) {
		return navigator.language;
	}
	return Intl.DateTimeFormat().resolvedOptions().locale || 'ru-RU';
}

function resolveCurrencyParts(code: string, locale: string): CurrencyChoice | null {
	const upper = code.trim().toUpperCase();
	if (!/^[A-Z]{3}$/.test(upper)) return null;
	try {
		const nf = new Intl.NumberFormat(locale, {
			style: 'currency',
			currency: upper,
			currencyDisplay: 'narrowSymbol'
		});
		const opts = nf.resolvedOptions();
		const fractionDigits = opts.maximumFractionDigits ?? 2;
		const symbolPart = nf.formatToParts(1).find((p) => p.type === 'currency')?.value ?? upper;
		let label = upper;
		try {
			const dn = new Intl.DisplayNames([locale], { type: 'currency' });
			label = dn.of(upper) ?? upper;
		} catch {
			label = upper;
		}
		return makeChoice(upper, label, symbolPart, fractionDigits, false);
	} catch {
		return null;
	}
}

export function fiatChoices(locale: string = defaultLocale()): CurrencyChoice[] {
	let candidates: string[];
	try {
		const supported = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] })
			.supportedValuesOf?.('currency');
		candidates = supported
			? supported.filter((c) => ACTIVE_FIAT_CODES.has(c) && c !== 'XXX' && c !== 'XTS')
			: Array.from(ACTIVE_FIAT_CODES);
	} catch {
		candidates = Array.from(ACTIVE_FIAT_CODES);
	}

	const list: CurrencyChoice[] = [];
	for (const code of candidates) {
		const choice = resolveCurrencyParts(code, locale);
		if (choice) list.push(choice);
	}
	list.sort((a, b) => a.label.localeCompare(b.label, locale, { sensitivity: 'base' }));
	return list;
}

export function allCurrencyChoices(locale: string = defaultLocale()): CurrencyChoice[] {
	return [...CRYPTO_CHOICES, ...fiatChoices(locale)];
}

/** Currency of the device locale, falling back to rubles when the locale has no region. */
export function systemDefaultCurrency(locale: string = defaultLocale()): CurrencyChoice {
	try {
		const parsed = new Intl.Locale(locale);
		const region = parsed.region;
		if (!region) return RUB;
		const code = REGION_TO_CURRENCY[region.toUpperCase()];
		if (!code) return RUB;
		return resolveCurrencyParts(code, locale) ?? RUB;
	} catch {
		return RUB;
	}
}

export function currencyFromCode(code: string, locale: string = defaultLocale()): CurrencyChoice {
	const upper = code.trim().toUpperCase();
	const crypto = CRYPTO_CHOICES.find((c) => c.code === upper);
	if (crypto) return crypto;
	if (upper === 'XXX' || upper === 'XTS') return RUB;
	// Validate against supported ISO-4217 currency codes if available so bogus 3-letter strings fall back to RUB
	try {
		const supported = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] })
			.supportedValuesOf?.('currency');
		if (supported && !supported.includes(upper)) {
			return RUB;
		}
	} catch {
		// fall through to Intl.NumberFormat validation
	}
	return resolveCurrencyParts(upper, locale) ?? RUB;
}
