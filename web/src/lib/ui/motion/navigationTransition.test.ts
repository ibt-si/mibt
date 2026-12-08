// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { classifyNavigation, hintBackNavigation } from './navigationTransition';

describe('classifyNavigation', () => {
	it('returns none for initial load or same pathname', () => {
		expect(
			classifyNavigation({
				fromRouteId: null,
				toRouteId: '/',
				fromPathname: null,
				toPathname: '/',
				type: 'enter'
			})
		).toBe('none');

		expect(
			classifyNavigation({
				fromRouteId: '/map',
				toRouteId: '/map',
				fromPathname: '/map',
				toPathname: '/map',
				type: 'link'
			})
		).toBe('none');
	});

	it('returns top-level when switching between top-level tabs', () => {
		expect(
			classifyNavigation({
				fromRouteId: '/',
				toRouteId: '/map',
				fromPathname: '/',
				toPathname: '/map',
				type: 'link'
			})
		).toBe('top-level');

		expect(
			classifyNavigation({
				fromRouteId: '/scripts',
				toRouteId: '/maintenance',
				fromPathname: '/scripts',
				toPathname: '/maintenance',
				type: 'popstate',
				delta: -1
			})
		).toBe('top-level');
	});

	it('returns forward when pushing from top-level or between detail screens', () => {
		expect(
			classifyNavigation({
				fromRouteId: '/',
				toRouteId: '/pause',
				fromPathname: '/',
				toPathname: '/pause',
				type: 'goto'
			})
		).toBe('forward');

		expect(
			classifyNavigation({
				fromRouteId: '/week/[number]',
				toRouteId: '/silence/[target]',
				fromPathname: '/week/3',
				toPathname: '/silence/holter',
				type: 'goto'
			})
		).toBe('forward');

		expect(
			classifyNavigation({
				fromRouteId: '/silence/[target]',
				toRouteId: '/holter',
				fromPathname: '/silence/holter',
				toPathname: '/holter',
				type: 'goto'
			})
		).toBe('forward');
	});

	it('returns back on popstate with negative delta and forward on positive delta', () => {
		expect(
			classifyNavigation({
				fromRouteId: '/pause',
				toRouteId: '/',
				fromPathname: '/pause',
				toPathname: '/',
				type: 'popstate',
				delta: -1
			})
		).toBe('back');

		expect(
			classifyNavigation({
				fromRouteId: '/holter',
				toRouteId: '/week/[number]',
				fromPathname: '/holter',
				toPathname: '/week/3',
				type: 'popstate',
				delta: -1
			})
		).toBe('back');

		expect(
			classifyNavigation({
				fromRouteId: '/week/[number]',
				toRouteId: '/holter',
				fromPathname: '/week/3',
				toPathname: '/holter',
				type: 'popstate',
				delta: 1
			})
		).toBe('forward');
	});

	it('returns top-level when completing intake into home', () => {
		expect(
			classifyNavigation({
				fromRouteId: '/intake',
				toRouteId: '/',
				fromPathname: '/intake',
				toPathname: '/',
				type: 'goto'
			})
		).toBe('top-level');
	});

	it('honors one-shot hintBackNavigation for empty-history fallback back', () => {
		hintBackNavigation();
		expect(
			classifyNavigation({
				fromRouteId: '/pause',
				toRouteId: '/',
				fromPathname: '/pause',
				toPathname: '/',
				type: 'goto'
			})
		).toBe('back');

		// Hint is consumed after one navigation
		expect(
			classifyNavigation({
				fromRouteId: '/',
				toRouteId: '/pause',
				fromPathname: '/',
				toPathname: '/pause',
				type: 'goto'
			})
		).toBe('forward');
	});
});
