// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { buildCrystalIcs, buildFanIcs, buildPointCRemindersIcs } from './ics';

describe('RFC 5545 .ics generator', () => {
	it('builds Fan 60/30/10 events tomorrow at 09:00', () => {
		const now = new Date(2026, 10, 2, 10, 30, 0); // Mon Nov 2, 2026
		const ics = buildFanIcs(40, now);
		expect(ics).toContain('BEGIN:VCALENDAR\r\n');
		expect(ics).toContain('SUMMARY:MiBT ядро');
		expect(ics).toContain('SUMMARY:MiBT рост');
		expect(ics).toContain('SUMMARY:MiBT поиск');
		// Tomorrow is 20261103 at 09:00
		expect(ics).toContain('DTSTART:20261103T090000');
		// 40 * 0.1 = 4 hours -> 13:00
		expect(ics).toContain('DTEND:20261103T130000');
		// 40 * 0.3 = 12 hours -> 21:00
		expect(ics).toContain('DTEND:20261103T210000');
		// 40 * 0.6 = 24 hours -> next day 09:00
		expect(ics).toContain('DTEND:20261104T090000');
	});

	it('builds Crystal event for next Monday at 09:00', () => {
		// Wednesday Nov 4, 2026 -> next Monday is Nov 9, 2026
		const wed = new Date(2026, 10, 4, 14, 0, 0);
		const ics = buildCrystalIcs(3, wed);
		expect(ics).toContain('SUMMARY:MiBT Кристалл смысла');
		expect(ics).toContain('DTSTART:20261109T090000');
		expect(ics).toContain('DTEND:20261109T120000');

		// Monday Nov 2, 2026 -> next Monday is Nov 9, 2026 (matches Android 8 - dayOfWeek.value)
		const mon = new Date(2026, 10, 2, 8, 0, 0);
		expect(buildCrystalIcs(2, mon)).toContain('DTSTART:20261109T090000');
	});

	it('builds recurring daily Point C reminders with 3 alarms', () => {
		const now = new Date(2026, 10, 2, 8, 0, 0);
		const ics = buildPointCRemindersIcs([9 * 60, 14 * 60 + 30, 20 * 60], now);
		expect(ics.match(/RRULE:FREQ=DAILY/g)).toHaveLength(3);
		expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(3);
		expect(ics).toContain('DTSTART:20261102T090000');
		expect(ics).toContain('DTSTART:20261102T143000');
		expect(ics).toContain('DTSTART:20261102T200000');
		expect(ics).toContain('SUMMARY:Точка C');
	});
});
