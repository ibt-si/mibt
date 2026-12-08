<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { browser } from '$app/env';
	import { onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';
	import '#lib/ui/theme/tokens.css';
	import { journal } from '#lib/state/journal.svelte.ts';
	import SelectableSymbolIcon from '#lib/ui/icons/SelectableSymbolIcon.svelte';
	import SymbolIcon from '#lib/ui/icons/SymbolIcon.svelte';
	import type { SymbolName } from '#lib/ui/icons/paths.ts';
	import { classifyNavigation, hintBackNavigation } from '#lib/ui/motion/navigationTransition.ts';
	import { prefersReducedMotion } from '#lib/ui/motion/springs.ts';
	import {
		m3FabMenuItem,
		m3Fade,
		m3ScaleFade,
		m3Snackbar
	} from '#lib/ui/motion/transitions.ts';
	import {
		appUrl,
		isTopLevelRouteId,
		navigateTo,
		screenSubtitle,
		screenTitle
	} from '#lib/ui/navigation.ts';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	let fabExpanded = $state(false);
	let railExpanded = $state(true);
	let scrolled = $state(false);
	let windowWidth = $state(browser ? window.innerWidth : 1024);

	let isMediumOrExpanded = $derived(windowWidth >= 600);
	let isExpanded = $derived(windowWidth >= 840);

	$effect(() => {
		railExpanded = isExpanded;
	});

	$effect(() => {
		return journal.init();
	});

	// Handle startup deep links (`/?open=pause`, `/?open=pointc`, `/?open=quick-spend`)
	$effect(() => {
		if (!browser) return;
		const target = page.url.searchParams.get('open');
		if (target === 'pause') {
			void navigateTo('/pause', { replaceState: true });
		} else if (target === 'pointc') {
			void navigateTo('/pointc', { replaceState: true });
		} else if (target === 'quick-spend') {
			void navigateTo('/quick-spend', { replaceState: true });
		}
	});

	// Auto-dismiss snackbar after 4 seconds
	$effect(() => {
		const msg = journal.notice;
		if (!msg) return;
		const timer = setTimeout(() => {
			if (journal.notice === msg) journal.clearNotice();
		}, 4000);
		return () => clearTimeout(timer);
	});

	let routeId = $derived(page.route.id);
	let weekParam = $derived.by(() => {
		const raw = page.params.number;
		if (!raw) return null;
		const n = Number.parseInt(raw, 10);
		return Number.isFinite(n) ? n : null;
	});

	let hasCycle = $derived(journal.ui.cycle !== null);
	let currentWeek = $derived(journal.week);
	let activeHomeWeek = $derived(routeId === '/' ? currentWeek : null);

	// Collapse FAB menu and reset scroll header state on route or home-week change
	$effect(() => {
		void routeId;
		void weekParam;
		void activeHomeWeek;
		fabExpanded = false;
		scrolled = false;
		window.scrollTo(0, 0);
	});
	let isTopLevel = $derived(isTopLevelRouteId(routeId));
	let showTopLevelNav = $derived(hasCycle && isTopLevel);
	let showBottomBar = $derived(showTopLevelNav && !isMediumOrExpanded);
	let showRail = $derived(showTopLevelNav && isMediumOrExpanded);
	let showQuickCapture = $derived(hasCycle && (isTopLevel || routeId === '/week/[number]'));
	let showGuideAction = $derived(
		routeId !== null &&
			routeId !== '/silence/[target]' &&
			routeId !== '/guide' &&
			!(routeId === '/' && !hasCycle) &&
			(isTopLevel || routeId === '/week/[number]')
	);

	let title = $derived(screenTitle(routeId, weekParam, currentWeek, !hasCycle));
	let subtitle = $derived(screenSubtitle(routeId, weekParam, currentWeek, !hasCycle, title));

	interface NavDest {
		readonly routeId: string;
		readonly path: string;
		readonly label: string;
		readonly outlined: SymbolName;
		readonly filled: SymbolName;
	}

	let destinations = $derived<readonly NavDest[]>([
		{
			routeId: '/',
			path: '/',
			label: currentWeek === null ? 'Сегодня' : 'Неделя',
			outlined: 'Today',
			filled: 'TodayFilled'
		},
		{
			routeId: '/map',
			path: '/map',
			label: 'Маршрут',
			outlined: 'Map',
			filled: 'MapFilled'
		},
		{
			routeId: '/scripts',
			path: '/scripts',
			label: 'Скрипты',
			outlined: 'MenuBook',
			filled: 'MenuBookFilled'
		},
		{
			routeId: '/maintenance',
			path: '/maintenance',
			label: 'Обслуживание',
			outlined: 'Tune',
			filled: 'TuneFilled'
		}
	]);

	const QUICK_ITEMS: readonly { path: string; label: string; icon: SymbolName }[] = [
		{ path: '/pause', label: 'Пауза 3 секунды', icon: 'PauseFilled' },
		{ path: '/quick-spend', label: 'Быстрая запись траты', icon: 'PaymentsFilled' },
		{ path: '/pointc', label: 'Точка C', icon: 'AdjustFilled' }
	];

	function handleBack() {
		if (browser && window.history.length > 1) {
			window.history.back();
		} else {
			hintBackNavigation();
			void navigateTo('/');
		}
	}

	function handleWindowKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && fabExpanded) {
			fabExpanded = false;
		}
	}

	let fallbackEnter = $state(false);

	onNavigate((navigation) => {
		if (!browser) return;
		if (prefersReducedMotion()) return;

		// Skip custom view transition when the browser already ran a native
		// predictive-back / swipe-back visual transition (Chrome Android, Safari).
		if (
			navigation.type === 'popstate' &&
			(navigation.event as PopStateEvent & { hasUAVisualTransition?: boolean })
				?.hasUAVisualTransition
		) {
			return;
		}

		const direction = classifyNavigation({
			fromRouteId: navigation.from?.route.id ?? null,
			toRouteId: navigation.to?.route.id ?? null,
			fromPathname: navigation.from?.url.pathname ?? null,
			toPathname: navigation.to?.url.pathname ?? null,
			type: navigation.type,
			delta: navigation.type === 'popstate' ? navigation.delta : null
		});

		if (direction === 'none') return;

		if (typeof document.startViewTransition !== 'function') {
			fallbackEnter = false;
			requestAnimationFrame(() => {
				fallbackEnter = true;
			});
			return;
		}

		document.documentElement.dataset.navTransition = direction;

		return new Promise((resolve) => {
			const transition = document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
			transition.finished.finally(() => {
				delete document.documentElement.dataset.navTransition;
			});
		});
	});
</script>

<svelte:head>
	<title>{title} — MiBT</title>
</svelte:head>

<svelte:window
	onresize={() => (windowWidth = window.innerWidth)}
	onscroll={() => (scrolled = window.scrollY > 24)}
	onkeydown={handleWindowKeydown}
/>

<div class="app-shell">
	{#if showRail}
		<nav
			class={['nav-rail', railExpanded && 'nav-rail--expanded']}
			aria-label="Основная навигация"
		>
			<div class="nav-rail__header">
				<button
					type="button"
					class="m3-icon-btn"
					aria-label={railExpanded ? 'Свернуть панель' : 'Развернуть панель'}
					onclick={() => (railExpanded = !railExpanded)}
				>
					<SymbolIcon name={railExpanded ? 'MenuOpen' : 'Menu'} />
				</button>
			</div>
			<div class="nav-rail__items">
				{#each destinations as dest (dest.routeId)}
					{@const selected = routeId === dest.routeId}
					<a
						href={appUrl(dest.path)}
						class={[
							'rail-item',
							railExpanded && 'rail-item--expanded',
							selected && 'rail-item--selected'
						]}
						aria-current={selected ? 'page' : undefined}
					>
						<span class="rail-item__icon">
							<SelectableSymbolIcon
								outlined={dest.outlined}
								filled={dest.filled}
								{selected}
							/>
						</span>
						<span class="rail-item__label m3-label-medium">{dest.label}</span>
					</a>
				{/each}
			</div>
		</nav>
	{/if}

	<div class="app-main">
		<header class={['top-bar', scrolled && 'top-bar--scrolled']}>
			<div class="top-bar__row">
				{#if !isTopLevel && routeId !== null}
					<button
						type="button"
						class="m3-icon-btn"
						aria-label="Назад"
						onclick={handleBack}
						transition:m3ScaleFade={{ start: 0.8 }}
					>
						<SymbolIcon name="ArrowBack" />
					</button>
				{/if}

				<div class="top-bar__collapsed-titles" class:top-bar__collapsed-titles--visible={scrolled}>
					<div class="top-bar__title-compact m3-title-large">{title}</div>
					<div class="top-bar__subtitle-compact m3-label-medium">{subtitle}</div>
				</div>

				{#if showGuideAction}
					<a
						href={appUrl('/guide')}
						class="m3-icon-btn top-bar__action"
						aria-label="Как пользоваться"
						transition:m3ScaleFade={{ start: 0.8 }}
					>
						<SymbolIcon name="Info" />
					</a>
				{/if}
			</div>
		</header>

		<div class="expanded-header">
			<div class="expanded-header__inner">
				<h1 class="m3-display-small-emphasized expanded-header__title">{title}</h1>
				<p class="m3-title-medium expanded-header__subtitle">{subtitle}</p>
			</div>
		</div>

		<main
			class={[
				'content-area',
				showBottomBar && 'content-area--with-bottom-bar',
				fallbackEnter && 'content-area--fallback-enter'
			]}
			onanimationend={() => (fallbackEnter = false)}
		>
			{@render children()}
		</main>
	</div>
</div>

{#if showQuickCapture && fabExpanded}
	<div
		class="fab-scrim"
		role="presentation"
		aria-label="Закрыть быструю запись"
		onclick={() => (fabExpanded = false)}
		transition:m3Fade
	></div>
{/if}

{#if showQuickCapture}
	<div
		class={['fab-menu', showBottomBar && 'fab-menu--above-bar']}
		transition:m3ScaleFade={{ start: 0.75 }}
	>
		{#if fabExpanded}
			<div class="fab-menu__items" role="menu" aria-label="Быстрая запись">
				{#each QUICK_ITEMS as item, idx (item.path)}
					<button
						type="button"
						role="menuitem"
						class="fab-menu-item"
						transition:m3FabMenuItem={{ index: idx, total: QUICK_ITEMS.length }}
						onclick={() => {
							fabExpanded = false;
							void navigateTo(item.path);
						}}
					>
						<SymbolIcon name={item.icon} size={20} />
						<span class="m3-label-large">{item.label}</span>
					</button>
				{/each}
			</div>
		{/if}
		<button
			type="button"
			class={['fab-toggle', fabExpanded && 'fab-toggle--expanded']}
			aria-label="Быстрая запись"
			aria-expanded={fabExpanded}
			onclick={() => (fabExpanded = !fabExpanded)}
		>
			<span class="fab-toggle__icon-stack" aria-hidden="true">
				<span class={['fab-toggle__icon', !fabExpanded && 'fab-toggle__icon--visible']}>
					<SymbolIcon name="EditFilled" />
				</span>
				<span
					class={[
						'fab-toggle__icon',
						'fab-toggle__icon--close',
						fabExpanded && 'fab-toggle__icon--visible'
					]}
				>
					<SymbolIcon name="Close" />
				</span>
			</span>
		</button>
	</div>
{/if}

{#if journal.notice}
	<div
		class={['snackbar', showBottomBar && 'snackbar--above-bar', showQuickCapture && 'snackbar--above-fab']}
		role="status"
		aria-live="polite"
		transition:m3Snackbar
	>
		<span class="m3-body-medium snackbar__text">{journal.notice}</span>
		<button
			type="button"
			class="snackbar__close"
			aria-label="Закрыть уведомление"
			onclick={() => journal.clearNotice()}
		>
			<SymbolIcon name="Close" size={18} />
		</button>
	</div>
{/if}

{#if showBottomBar}
	<nav class="bottom-bar" aria-label="Основная навигация">
		{#each destinations as dest (dest.routeId)}
			{@const selected = routeId === dest.routeId}
			<a
				href={appUrl(dest.path)}
				class={['bottom-item', selected && 'bottom-item--selected']}
				aria-current={selected ? 'page' : undefined}
			>
				<span class="bottom-item__pill">
					<SelectableSymbolIcon outlined={dest.outlined} filled={dest.filled} {selected} />
				</span>
				<span class="bottom-item__label m3-label-medium">{dest.label}</span>
			</a>
		{/each}
	</nav>
{/if}

<style>
	.app-shell {
		display: flex;
		min-height: 100dvh;
		width: 100%;
		background-color: var(--md-sys-color-surface);
	}

	.nav-rail {
		position: sticky;
		top: 0;
		height: 100dvh;
		width: 80px;
		flex-shrink: 0;
		background-color: var(--md-sys-color-surface-container-low);
		border-right: 1px solid var(--md-sys-color-outline-variant);
		display: flex;
		flex-direction: column;
		padding: var(--mibt-space-sm) var(--mibt-space-xs);
		gap: var(--mibt-space-sm);
		view-transition-name: nav-rail;
		transition: width var(--md-sys-motion-spring-default-spatial-duration)
			var(--md-sys-motion-spring-default-spatial);
	}

	.nav-rail--expanded {
		width: 224px;
		padding-left: var(--mibt-space-sm-compact);
		padding-right: var(--mibt-space-sm-compact);
	}

	.nav-rail__header {
		display: flex;
		justify-content: flex-start;
		padding-left: var(--mibt-space-xs);
	}

	.nav-rail__items {
		display: flex;
		flex-direction: column;
		gap: var(--mibt-space-xs);
	}

	.rail-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--mibt-space-xxs);
		min-height: 56px;
		padding: var(--mibt-space-xs);
		border-radius: var(--md-sys-shape-corner-full);
		color: var(--md-sys-color-on-surface-variant);
		text-decoration: none;
		transition:
			background-color var(--md-sys-motion-spring-fast-effects-duration)
				var(--md-sys-motion-spring-fast-effects),
			color var(--md-sys-motion-spring-fast-effects-duration)
				var(--md-sys-motion-spring-fast-effects);
	}

	.rail-item--expanded {
		flex-direction: row;
		justify-content: flex-start;
		gap: var(--mibt-space-sm-compact);
		padding: 0 var(--mibt-space-sm);
		min-height: 48px;
	}

	.rail-item:hover {
		background-color: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
	}

	.rail-item--selected {
		background-color: var(--md-sys-color-secondary-container);
		color: var(--md-sys-color-on-secondary-container);
		font-weight: 600;
	}

	.rail-item__icon {
		display: inline-flex;
	}

	.rail-item__label {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.app-main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		overflow-x: clip;
	}

	.top-bar {
		position: sticky;
		top: 0;
		z-index: 20;
		height: 64px;
		background-color: var(--md-sys-color-surface);
		view-transition-name: top-bar;
		transition: background-color var(--md-sys-motion-spring-fast-effects-duration)
			var(--md-sys-motion-spring-fast-effects);
	}

	.top-bar--scrolled {
		background-color: var(--md-sys-color-surface-container);
	}

	.top-bar__row {
		height: 100%;
		padding: 0 var(--mibt-space-xs);
		display: flex;
		align-items: center;
		gap: var(--mibt-space-xs);
	}

	.top-bar__collapsed-titles {
		flex: 1;
		min-width: 0;
		padding: 0 var(--mibt-space-xs);
		opacity: 0;
		transform: translateY(6px);
		pointer-events: none;
		transition:
			opacity var(--md-sys-motion-spring-default-effects-duration)
				var(--md-sys-motion-spring-default-effects),
			transform var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial);
	}

	.top-bar__collapsed-titles--visible {
		opacity: 1;
		transform: translateY(0);
		pointer-events: auto;
	}

	.top-bar__title-compact,
	.top-bar__subtitle-compact {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.top-bar__subtitle-compact {
		color: var(--md-sys-color-on-surface-variant);
	}

	.top-bar__action {
		margin-left: auto;
	}

	.expanded-header {
		width: 100%;
		padding: 0 var(--mibt-space-sm) var(--mibt-space-sm-compact);
	}

	.expanded-header__inner {
		max-width: var(--mibt-max-readable-width);
		margin: 0 auto;
		view-transition-name: page-header;
	}

	@media (min-width: 600px) {
		.expanded-header {
			padding-left: var(--mibt-space-md);
			padding-right: var(--mibt-space-md);
		}
	}

	.expanded-header__title {
		margin: 0;
		color: var(--md-sys-color-on-surface);
	}

	.expanded-header__subtitle {
		margin: var(--mibt-space-xxs) 0 0;
		color: var(--md-sys-color-on-surface-variant);
	}

	.content-area {
		flex: 1;
		display: flex;
		flex-direction: column;
		view-transition-name: page-content;
	}

	.content-area--fallback-enter {
		animation: fallback-enter var(--md-sys-motion-spring-default-effects-duration)
			var(--md-sys-motion-spring-default-effects) both;
	}

	@keyframes fallback-enter {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.content-area--with-bottom-bar {
		padding-bottom: calc(68px + env(safe-area-inset-bottom, 0px));
	}

	.bottom-bar {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 25;
		background-color: var(--md-sys-color-surface-container);
		border-top: 1px solid var(--md-sys-color-outline-variant);
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		padding: var(--mibt-space-xs) var(--mibt-space-xs) calc(var(--mibt-space-xs) + env(safe-area-inset-bottom, 0px));
		view-transition-name: bottom-bar;
	}

	.bottom-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--mibt-space-xxs);
		text-decoration: none;
		color: var(--md-sys-color-on-surface-variant);
		min-height: 48px;
		justify-content: center;
		transition: color var(--md-sys-motion-spring-fast-effects-duration)
			var(--md-sys-motion-spring-fast-effects);
	}

	.bottom-item__pill {
		position: relative;
		isolation: isolate;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 56px;
		height: 32px;
		border-radius: var(--md-sys-shape-corner-full);
	}

	.bottom-item__pill::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		border-radius: inherit;
		background-color: var(--md-sys-color-secondary-container);
		opacity: 0;
		transform: scaleX(0.35);
		transition:
			transform var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial),
			opacity var(--md-sys-motion-spring-fast-effects-duration)
				var(--md-sys-motion-spring-fast-effects);
	}

	.bottom-item--selected {
		color: var(--md-sys-color-on-surface);
		font-weight: 600;
	}

	.bottom-item--selected .bottom-item__pill {
		color: var(--md-sys-color-on-secondary-container);
	}

	.bottom-item--selected .bottom-item__pill::before {
		opacity: 1;
		transform: scaleX(1);
	}

	.bottom-item__label {
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.fab-scrim {
		position: fixed;
		inset: 0;
		z-index: 30;
		background-color: color-mix(in srgb, var(--md-sys-color-scrim) 32%, transparent);
	}

	.fab-menu {
		position: fixed;
		right: var(--mibt-space-sm);
		bottom: calc(var(--mibt-space-sm) + env(safe-area-inset-bottom, 0px));
		z-index: 35;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: var(--mibt-space-xs);
		view-transition-name: fab-menu;
	}

	.fab-menu--above-bar {
		bottom: calc(80px + env(safe-area-inset-bottom, 0px));
	}

	.fab-menu__items {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: var(--mibt-space-xs);
	}

	.fab-menu-item {
		display: inline-flex;
		align-items: center;
		gap: var(--mibt-space-sm-compact);
		min-height: var(--mibt-min-touch-target);
		padding: 0 var(--mibt-space-md);
		border: none;
		border-radius: var(--md-sys-shape-corner-full);
		background-color: var(--md-sys-color-primary-container);
		color: var(--md-sys-color-on-primary-container);
		cursor: pointer;
		box-shadow: 0 2px 8px color-mix(in srgb, var(--md-sys-color-shadow) 18%, transparent);
		transition: transform var(--md-sys-motion-spring-fast-spatial-duration)
			var(--md-sys-motion-spring-fast-spatial);
	}

	.fab-menu-item:active {
		transform: scale(0.97);
	}

	.fab-toggle {
		width: 56px;
		height: 56px;
		border: none;
		border-radius: var(--md-sys-shape-corner-large);
		background-color: var(--md-sys-color-primary-container);
		color: var(--md-sys-color-on-primary-container);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		box-shadow: 0 3px 10px color-mix(in srgb, var(--md-sys-color-shadow) 20%, transparent);
		transition:
			background-color var(--md-sys-motion-spring-default-effects-duration)
				var(--md-sys-motion-spring-default-effects),
			color var(--md-sys-motion-spring-default-effects-duration)
				var(--md-sys-motion-spring-default-effects),
			border-radius var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial),
			transform var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial);
	}

	.fab-toggle:active {
		transform: scale(0.94);
	}

	.fab-toggle--expanded {
		background-color: var(--md-sys-color-primary);
		color: var(--md-sys-color-on-primary);
		border-radius: var(--md-sys-shape-corner-full);
	}

	.fab-toggle__icon-stack {
		position: relative;
		width: 24px;
		height: 24px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}

	.fab-toggle__icon {
		position: absolute;
		inset: 0;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		opacity: 0;
		transform: rotate(-90deg) scale(0.6);
		transition:
			opacity var(--md-sys-motion-spring-fast-effects-duration)
				var(--md-sys-motion-spring-fast-effects),
			transform var(--md-sys-motion-spring-fast-spatial-duration)
				var(--md-sys-motion-spring-fast-spatial);
	}

	.fab-toggle__icon--close {
		transform: rotate(90deg) scale(0.6);
	}

	.fab-toggle__icon--visible {
		opacity: 1;
		transform: rotate(0deg) scale(1);
	}

	.snackbar {
		position: fixed;
		left: 50%;
		transform: translateX(-50%);
		bottom: calc(var(--mibt-space-sm) + env(safe-area-inset-bottom, 0px));
		z-index: 40;
		width: min(calc(100% - 32px), 480px);
		background-color: var(--md-sys-color-inverse-surface);
		color: var(--md-sys-color-inverse-on-surface);
		border-radius: var(--md-sys-shape-corner-extra-small);
		padding: var(--mibt-space-sm-compact) var(--mibt-space-sm);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--mibt-space-sm);
		box-shadow: 0 4px 12px color-mix(in srgb, var(--md-sys-color-shadow) 24%, transparent);
		view-transition-name: snackbar;
	}

	.snackbar--above-bar {
		bottom: calc(80px + env(safe-area-inset-bottom, 0px));
	}

	.snackbar--above-fab {
		bottom: calc(84px + env(safe-area-inset-bottom, 0px));
	}

	.snackbar--above-bar.snackbar--above-fab {
		bottom: calc(148px + env(safe-area-inset-bottom, 0px));
	}

	.snackbar__text {
		flex: 1;
	}

	.snackbar__close {
		background: transparent;
		border: none;
		color: inherit;
		display: inline-flex;
		padding: var(--mibt-space-xxs);
		cursor: pointer;
	}
</style>
