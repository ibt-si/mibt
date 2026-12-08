// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import type { TransitionConfig } from 'svelte/transition';
import { evaluateSpring, M3E_SPRINGS, prefersReducedMotion, type SpringName } from './springs';

type Speed = 'fast' | 'default' | 'slow';

function spatialSpec(speed: Speed): SpringName {
	if (speed === 'fast') return 'fastSpatial';
	if (speed === 'slow') return 'slowSpatial';
	return 'defaultSpatial';
}

function effectsSpec(speed: Speed): SpringName {
	if (speed === 'fast') return 'fastEffects';
	if (speed === 'slow') return 'slowEffects';
	return 'defaultEffects';
}

/**
 * Evaluates an effects spring inside a longer spatial transition timeline
 * so opacity settles on the critically damped effects curve while geometry
 * finishes settling on the spatial curve.
 */
function sampleSubCurve(t: number, totalDurationMs: number, name: SpringName): number {
	const spec = M3E_SPRINGS[name];
	if (totalDurationMs <= 0) return 1;
	const localT = Math.min(1, (t * totalDurationMs) / spec.durationMs);
	return evaluateSpring(localT, spec);
}

/** M3E effects-only fade (zero overshoot). */
export function m3Fade(
	node: Element,
	params: { speed?: Speed; delay?: number } = {}
): TransitionConfig {
	if (prefersReducedMotion()) return { duration: 0 };
	const spec = M3E_SPRINGS[effectsSpec(params.speed ?? 'default')];
	const baseOpacity = Number.parseFloat(getComputedStyle(node).opacity) || 1;

	return {
		delay: params.delay ?? 0,
		duration: spec.durationMs,
		css: (t) => {
			const e = evaluateSpring(t, spec);
			return `opacity: ${e * baseOpacity};`;
		}
	};
}

/**
 * Matches Android MibtNav's `fadeIn(defaultEffects) + scaleIn(0.8f, defaultSpatial)`
 * for top-bar navigation/action icons and FAB visibility.
 */
export function m3ScaleFade(
	node: Element,
	params: { start?: number; speed?: Speed; delay?: number } = {}
): TransitionConfig {
	if (prefersReducedMotion()) return { duration: 0 };
	const speed = params.speed ?? 'default';
	const start = params.start ?? 0.8;
	const spatial = M3E_SPRINGS[spatialSpec(speed)];
	const effectsName = effectsSpec(speed);
	const baseOpacity = Number.parseFloat(getComputedStyle(node).opacity) || 1;
	const baseTransform = getComputedStyle(node).transform;
	const prefix = baseTransform === 'none' ? '' : `${baseTransform} `;

	return {
		delay: params.delay ?? 0,
		duration: spatial.durationMs,
		css: (t) => {
			const s = evaluateSpring(t, spatial);
			const e = sampleSubCurve(t, spatial.durationMs, effectsName);
			const scale = start + (1 - start) * s;
			return `opacity: ${e * baseOpacity}; transform: ${prefix}scale(${scale});`;
		}
	};
}

/**
 * Matches Android's `expandVertically(defaultSpatial) + fadeIn(defaultEffects)`
 * used in ReferenceTable, MaintenanceView rhythm history, and SpendForm mirror prompt.
 */
export function m3Expand(
	node: Element,
	params: { speed?: Speed; delay?: number } = {}
): TransitionConfig {
	if (prefersReducedMotion()) return { duration: 0 };
	const speed = params.speed ?? 'default';
	const spatial = M3E_SPRINGS[spatialSpec(speed)];
	const effectsName = effectsSpec(speed);
	const style = getComputedStyle(node);
	const baseOpacity = Number.parseFloat(style.opacity) || 1;
	const height = Number.parseFloat(style.height) || 0;
	const paddingTop = Number.parseFloat(style.paddingTop) || 0;
	const paddingBottom = Number.parseFloat(style.paddingBottom) || 0;
	const marginTop = Number.parseFloat(style.marginTop) || 0;
	const marginBottom = Number.parseFloat(style.marginBottom) || 0;
	const borderTopWidth = Number.parseFloat(style.borderTopWidth) || 0;
	const borderBottomWidth = Number.parseFloat(style.borderBottomWidth) || 0;

	return {
		delay: params.delay ?? 0,
		duration: spatial.durationMs,
		css: (t) => {
			// Clamp height at >= 0 while preserving slight spring overshoot at the top end
			const s = Math.max(0, evaluateSpring(t, spatial));
			const e = sampleSubCurve(t, spatial.durationMs, effectsName);
			return [
				'overflow: hidden',
				`opacity: ${e * baseOpacity}`,
				`height: ${s * height}px`,
				`padding-top: ${Math.min(1, s) * paddingTop}px`,
				`padding-bottom: ${Math.min(1, s) * paddingBottom}px`,
				`margin-top: ${Math.min(1, s) * marginTop}px`,
				`margin-bottom: ${Math.min(1, s) * marginBottom}px`,
				`border-top-width: ${Math.min(1, s) * borderTopWidth}px`,
				`border-bottom-width: ${Math.min(1, s) * borderBottomWidth}px`
			].join('; ');
		}
	};
}

/**
 * Staggered spring cascade for Quick Capture FAB menu items.
 * Items closest to the FAB enter first; reverse order on exit.
 */
export function m3FabMenuItem(
	_node: Element,
	params: { index: number; total: number }
): TransitionConfig {
	if (prefersReducedMotion()) return { duration: 0 };
	const spatial = M3E_SPRINGS.fastSpatial;
	const fromBottom = Math.max(0, params.total - 1 - params.index);
	const delay = fromBottom * 35;

	return {
		delay,
		duration: spatial.durationMs,
		css: (t) => {
			const s = evaluateSpring(t, spatial);
			const e = sampleSubCurve(t, spatial.durationMs, 'fastEffects');
			const y = (1 - s) * 18;
			const scale = 0.86 + 0.14 * s;
			return `opacity: ${e}; transform: translateY(${y}px) scale(${scale}); transform-origin: right bottom;`;
		}
	};
}

/** Expressive snackbar entrance/exit (preserves horizontal centering translateX(-50%)). */
export function m3Snackbar(_node: Element): TransitionConfig {
	if (prefersReducedMotion()) return { duration: 0 };
	const spatial = M3E_SPRINGS.defaultSpatial;

	return {
		duration: spatial.durationMs,
		css: (t) => {
			const s = evaluateSpring(t, spatial);
			const e = sampleSubCurve(t, spatial.durationMs, 'defaultEffects');
			const y = (1 - s) * 16;
			const scale = 0.94 + 0.06 * s;
			return `opacity: ${e}; transform: translate(-50%, ${y}px) scale(${scale});`;
		}
	};
}

/** Expressive alert/modal dialog surface transition. */
export function m3Dialog(_node: Element): TransitionConfig {
	if (prefersReducedMotion()) return { duration: 0 };
	const spatial = M3E_SPRINGS.defaultSpatial;

	return {
		duration: spatial.durationMs,
		css: (t) => {
			const s = evaluateSpring(t, spatial);
			const e = sampleSubCurve(t, spatial.durationMs, 'defaultEffects');
			const y = (1 - s) * 14;
			const scale = 0.88 + 0.12 * s;
			return `opacity: ${e}; transform: translateY(${y}px) scale(${scale});`;
		}
	};
}

/**
 * Directional M3E shared-axis X entrance for WeekView tab panels,
 * matching Android's HorizontalPager directional flow.
 */
export function m3TabSlide(
	_node: Element,
	params: { direction: number }
): TransitionConfig {
	if (prefersReducedMotion()) return { duration: 0 };
	const spatial = M3E_SPRINGS.fastSpatial;
	const dir = params.direction >= 0 ? 1 : -1;

	return {
		duration: spatial.durationMs,
		css: (t) => {
			const s = evaluateSpring(t, spatial);
			const e = sampleSubCurve(t, spatial.durationMs, 'fastEffects');
			const x = (1 - s) * 28 * dir;
			return `opacity: ${e}; transform: translateX(${x}px);`;
		}
	};
}
