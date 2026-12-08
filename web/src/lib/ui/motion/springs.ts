// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

export interface SpringSpec {
	readonly dampingRatio: number;
	readonly stiffness: number;
	readonly durationMs: number;
}

/**
 * Exact Material 3 Expressive spring tokens from Jetpack Compose's
 * `MotionScheme.expressive()`:
 * - Spatial springs are underdamped (dampingRatio < 1) for lively overshoot on
 *   position, size, scale, rotation, and shape.
 * - Effects springs are critically damped (dampingRatio = 1) for opacity and
 *   color with zero overshoot.
 */
export const M3E_SPRINGS = {
	fastSpatial: { dampingRatio: 0.6, stiffness: 800, durationMs: 360 },
	defaultSpatial: { dampingRatio: 0.8, stiffness: 380, durationMs: 440 },
	slowSpatial: { dampingRatio: 0.8, stiffness: 200, durationMs: 600 },
	fastEffects: { dampingRatio: 1.0, stiffness: 3800, durationMs: 150 },
	defaultEffects: { dampingRatio: 1.0, stiffness: 1600, durationMs: 240 },
	slowEffects: { dampingRatio: 1.0, stiffness: 800, durationMs: 330 }
} as const satisfies Record<string, SpringSpec>;

export type SpringName = keyof typeof M3E_SPRINGS;

/**
 * Closed-form solution to the unit-mass damped harmonic oscillator
 * x'' + 2ζω₀x' + ω₀²(x - 1) = 0 with x(0) = 0, x'(0) = 0.
 * Maps normalized progress `t` in [0, 1] over `spec.durationMs` to spring output.
 */
export function evaluateSpring(t: number, spec: SpringSpec): number {
	if (t <= 0) return 0;
	if (t >= 1) return 1;

	const seconds = (t * spec.durationMs) / 1000;
	const w0 = Math.sqrt(spec.stiffness);
	const zeta = spec.dampingRatio;

	if (zeta < 1) {
		const wd = w0 * Math.sqrt(1 - zeta * zeta);
		const decay = Math.exp(-zeta * w0 * seconds);
		return 1 - decay * (Math.cos(wd * seconds) + ((zeta * w0) / wd) * Math.sin(wd * seconds));
	}

	if (zeta === 1) {
		const decay = Math.exp(-w0 * seconds);
		return 1 - decay * (1 + w0 * seconds);
	}

	const root = Math.sqrt(zeta * zeta - 1);
	const r1 = -w0 * (zeta - root);
	const r2 = -w0 * (zeta + root);
	const c1 = r2 / (r2 - r1);
	const c2 = -r1 / (r2 - r1);
	return 1 - (c1 * Math.exp(r1 * seconds) + c2 * Math.exp(r2 * seconds));
}

export function springEasing(name: SpringName): (t: number) => number {
	const spec = M3E_SPRINGS[name];
	return (t: number) => evaluateSpring(t, spec);
}

export function prefersReducedMotion(): boolean {
	if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
		return false;
	}
	return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
