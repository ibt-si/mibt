// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { isTopLevelRouteId } from '../navigation';

export type NavTransitionKind = 'none' | 'top-level' | 'forward' | 'back';

export interface NavClassificationInput {
	readonly fromRouteId: string | null;
	readonly toRouteId: string | null;
	readonly fromPathname: string | null;
	readonly toPathname: string | null;
	readonly type: string;
	readonly delta?: number | null;
}

let pendingDirection: NavTransitionKind | null = null;

/**
 * Signals that the next programmatic navigation is a fallback back action
 * (e.g., when clicking the in-app Back button with empty browser history).
 */
export function hintBackNavigation(): void {
	pendingDirection = 'back';
}

export function consumePendingNavDirection(): NavTransitionKind | null {
	const dir = pendingDirection;
	pendingDirection = null;
	return dir;
}

/**
 * Classifies a SvelteKit navigation into an M3E screen transition:
 * - `'none'`: initial load or same-pathname navigation
 * - `'top-level'`: switching between top-level destinations (cross-fade)
 * - `'back'`: popping back in history or returning via in-app back button
 * - `'forward'`: pushing into a detail/week/silence/instrument screen
 */
export function classifyNavigation(input: NavClassificationInput): NavTransitionKind {
	const hinted = consumePendingNavDirection();

	if (input.fromRouteId === null || input.toRouteId === null) {
		return 'none';
	}
	if (input.fromPathname !== null && input.fromPathname === input.toPathname) {
		return 'none';
	}

	if (hinted !== null) {
		return hinted;
	}

	const fromTop = isTopLevelRouteId(input.fromRouteId);
	const toTop = isTopLevelRouteId(input.toRouteId);

	if (input.type === 'popstate') {
		if (fromTop && toTop) return 'top-level';
		if (typeof input.delta === 'number' && input.delta < 0) return 'back';
		if (typeof input.delta === 'number' && input.delta > 0) return 'forward';
		return toTop ? 'back' : 'forward';
	}

	// Switching between top-level destinations or completing intake into home
	if ((fromTop && toTop) || (input.fromRouteId === '/intake' && toTop)) {
		return 'top-level';
	}

	// Navigating from a sub-screen directly to a top-level tab via link/goto
	if (!fromTop && toTop) {
		return 'back';
	}

	return 'forward';
}
