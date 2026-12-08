// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { evaluateSpring, M3E_SPRINGS, springEasing, type SpringName } from './springs';

describe('M3E spring physics', () => {
	const allNames = Object.keys(M3E_SPRINGS) as SpringName[];

	it('evaluates exact boundary values 0 at t=0 and 1 at t=1 for every token', () => {
		for (const name of allNames) {
			const ease = springEasing(name);
			expect(ease(0)).toBe(0);
			expect(ease(1)).toBe(1);
			expect(evaluateSpring(-0.5, M3E_SPRINGS[name])).toBe(0);
			expect(evaluateSpring(1.5, M3E_SPRINGS[name])).toBe(1);
		}
	});

	it('spatial springs overshoot 1.0 as underdamped expressive oscillators', () => {
		const spatialNames: SpringName[] = ['fastSpatial', 'defaultSpatial', 'slowSpatial'];
		for (const name of spatialNames) {
			const ease = springEasing(name);
			let peak = 0;
			for (let i = 0; i <= 100; i++) {
				peak = Math.max(peak, ease(i / 100));
			}
			expect(peak).toBeGreaterThan(1.01);
		}

		// fastSpatial (dampingRatio 0.6) should bounce noticeably more than defaultSpatial (0.8)
		const fastPeak = Math.max(...Array.from({ length: 101 }, (_, i) => springEasing('fastSpatial')(i / 100)));
		const defaultPeak = Math.max(
			...Array.from({ length: 101 }, (_, i) => springEasing('defaultSpatial')(i / 100))
		);
		expect(fastPeak).toBeGreaterThan(1.08);
		expect(fastPeak).toBeGreaterThan(defaultPeak);
	});

	it('effects springs are strictly monotonic with zero overshoot', () => {
		const effectsNames: SpringName[] = ['fastEffects', 'defaultEffects', 'slowEffects'];
		for (const name of effectsNames) {
			const ease = springEasing(name);
			let prev = 0;
			for (let i = 1; i <= 100; i++) {
				const value = ease(i / 100);
				expect(value).toBeGreaterThanOrEqual(prev);
				expect(value).toBeLessThanOrEqual(1);
				prev = value;
			}
		}
	});
});
