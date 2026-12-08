// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

package org.interferolog.mibt.navigation

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedContentTransitionScope
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.ContentTransform
import androidx.compose.animation.SizeTransform
import androidx.compose.animation.core.AnimationState
import androidx.compose.animation.core.animateTo
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBars
import androidx.compose.foundation.layout.union
import androidx.annotation.DrawableRes
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.FloatingActionButtonMenu
import androidx.compose.material3.FloatingActionButtonMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.ShortNavigationBar
import androidx.compose.material3.ShortNavigationBarItem
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.ToggleFloatingActionButton
import androidx.compose.material3.ToggleFloatingActionButtonDefaults
import androidx.compose.material3.ToggleFloatingActionButtonDefaults.animateIcon
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.TwoRowsTopAppBar
import androidx.compose.material3.WideNavigationRail
import androidx.compose.material3.WideNavigationRailItem
import androidx.compose.material3.WideNavigationRailValue
import androidx.compose.material3.adaptive.currentWindowAdaptiveInfoV2
import androidx.compose.material3.rememberWideNavigationRailState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation3.runtime.NavKey
import androidx.navigation3.runtime.entryProvider
import androidx.navigation3.runtime.rememberNavBackStack
import androidx.navigation3.scene.Scene
import androidx.navigation3.ui.NavDisplay
import androidx.savedstate.serialization.SavedStateConfiguration
import androidx.window.core.layout.WindowSizeClass
import kotlinx.coroutines.launch
import kotlinx.serialization.modules.SerializersModule
import kotlinx.serialization.modules.polymorphic
import kotlinx.serialization.modules.subclass
import org.interferolog.mibt.JournalViewModel
import org.interferolog.mibt.content.BlankCanon
import org.interferolog.mibt.content.JournalCanon
import org.interferolog.mibt.currentWeekNumber
import org.interferolog.mibt.data.JournalUi
import org.interferolog.mibt.moneyCurrency
import org.interferolog.mibt.ui.CaptureScreen
import org.interferolog.mibt.ui.ClusterScreen
import org.interferolog.mibt.ui.CrisisScreen
import org.interferolog.mibt.ui.CrystalScreen
import org.interferolog.mibt.ui.ExportScreen
import org.interferolog.mibt.ui.FamilyScreen
import org.interferolog.mibt.ui.FanScreen
import org.interferolog.mibt.ui.GuideScreen
import org.interferolog.mibt.ui.HolterScreen
import org.interferolog.mibt.ui.IntakeScreen
import org.interferolog.mibt.ui.LocalBottomClearance
import org.interferolog.mibt.ui.LocalMoneyCurrency
import org.interferolog.mibt.ui.MaintenanceScreen
import org.interferolog.mibt.ui.MapScreen
import org.interferolog.mibt.ui.PassportScreen
import org.interferolog.mibt.ui.PointCScreen
import org.interferolog.mibt.ui.PriceScreen
import org.interferolog.mibt.ui.QuickSpendScreen
import org.interferolog.mibt.ui.RestScreen
import org.interferolog.mibt.ui.ScriptsScreen
import org.interferolog.mibt.ui.SilenceGateScreen
import org.interferolog.mibt.ui.SourcesScreen
import org.interferolog.mibt.ui.WeekScreen
import org.interferolog.mibt.ui.WorkScreen
import org.interferolog.mibt.ui.icons.SelectableSymbol
import org.interferolog.mibt.ui.icons.SelectableSymbolIcon
import org.interferolog.mibt.ui.icons.SelectableSymbols
import org.interferolog.mibt.ui.icons.Symbols
import org.interferolog.mibt.ui.theme.MibtSpacing

private val topLevelRoutes: Set<NavKey> = setOf(HomeRoute, MapRoute, ScriptsRoute, MaintenanceRoute)

private data class NavDestination(
    val route: NavKey,
    val label: String,
    val symbol: SelectableSymbol,
)

private val navConfig = SavedStateConfiguration {
    serializersModule = SerializersModule {
        polymorphic(NavKey::class) {
            subclass(HomeRoute::class)
            subclass(MapRoute::class)
            subclass(WeekRoute::class)
            subclass(SilenceGateRoute::class)
            subclass(HolterRoute::class)
            subclass(QuickSpendRoute::class)
            subclass(PauseRoute::class)
            subclass(PointCRoute::class)
            subclass(SourcesRoute::class)
            subclass(PriceRoute::class)
            subclass(WorkRoute::class)
            subclass(FamilyRoute::class)
            subclass(RestRoute::class)
            subclass(CrisisRoute::class)
            subclass(FanRoute::class)
            subclass(CapitalRoute::class)
            subclass(ClusterRoute::class)
            subclass(CrystalRoute::class)
            subclass(MaintenanceRoute::class)
            subclass(ScriptsRoute::class)
            subclass(ExportRoute::class)
            subclass(IntakeRoute::class)
            subclass(GuideRoute::class)
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalMaterial3ExpressiveApi::class)
@Composable
fun MibtNav(viewModel: JournalViewModel, openToken: Int, openTarget: String?) {
    val backStack = rememberNavBackStack(navConfig, HomeRoute)
    val ui by viewModel.ui.collectAsStateWithLifecycle()
    val notice by viewModel.notice.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }
    var fabMenuExpanded by remember { mutableStateOf(false) }
    val motionScheme = MaterialTheme.motionScheme
    val scope = rememberCoroutineScope()

    val windowSizeClass = currentWindowAdaptiveInfoV2().windowSizeClass
    val isMediumOrExpanded = windowSizeClass.isWidthAtLeastBreakpoint(WindowSizeClass.WIDTH_DP_MEDIUM_LOWER_BOUND)
    val isExpanded = windowSizeClass.isWidthAtLeastBreakpoint(WindowSizeClass.WIDTH_DP_EXPANDED_LOWER_BOUND)
    val railState = rememberWideNavigationRailState(
        initialValue = if (isExpanded) WideNavigationRailValue.Expanded else WideNavigationRailValue.Collapsed,
    )

    val topBarScrollBehavior = TopAppBarDefaults.exitUntilCollapsedScrollBehavior()

    val top = backStack.lastOrNull()
    val week = ui.currentWeekNumber()
    val hasCycle = ui.cycle != null
    val isTopLevel = top == HomeRoute || top == MapRoute || top == ScriptsRoute || top == MaintenanceRoute
    val showTopLevelNav = hasCycle && isTopLevel
    val showBottomBar = showTopLevelNav && !isMediumOrExpanded
    val showNavigationRail = showTopLevelNav && isMediumOrExpanded
    val showQuickCapture = hasCycle && (isTopLevel || top is WeekRoute)
    val showGuideAction = top != null &&
        top !is SilenceGateRoute &&
        top !is GuideRoute &&
        !(top == HomeRoute && !hasCycle) &&
        (isTopLevel || top is WeekRoute)

    val destinations = remember(week) {
        listOf(
            NavDestination(
                route = HomeRoute,
                label = if (week == null) "Сегодня" else "Неделя",
                symbol = SelectableSymbols.Today,
            ),
            NavDestination(
                route = MapRoute,
                label = "Маршрут",
                symbol = SelectableSymbols.Map,
            ),
            NavDestination(
                route = ScriptsRoute,
                label = "Скрипты",
                symbol = SelectableSymbols.MenuBook,
            ),
            NavDestination(
                route = MaintenanceRoute,
                label = "Обслуживание",
                symbol = SelectableSymbols.Tune,
            ),
        )
    }

    LaunchedEffect(isExpanded) {
        if (isExpanded) railState.expand() else railState.collapse()
    }
    LaunchedEffect(notice) {
        val text = notice ?: return@LaunchedEffect
        snackbar.showSnackbar(text)
        viewModel.clearNotice()
    }
    LaunchedEffect(openToken) {
        when (openTarget) {
            "pause" -> backStack.reveal(PauseRoute)
            "pointc" -> backStack.reveal(PointCRoute)
        }
    }
    val activeHomeWeek = if (top == HomeRoute) week else null
    LaunchedEffect(top, activeHomeWeek) {
        fabMenuExpanded = false
        AnimationState(initialValue = topBarScrollBehavior.state.heightOffset).animateTo(
            targetValue = 0f,
            animationSpec = motionScheme.defaultSpatialSpec(),
        ) { topBarScrollBehavior.state.heightOffset = value }
    }

    BackHandler(enabled = fabMenuExpanded) {
        fabMenuExpanded = false
    }

    val title = screenTitle(top, week, !hasCycle)
    val subtitle = screenSubtitle(top, week, !hasCycle, title)
    // Reserve space for the 56dp ToggleFloatingActionButton + 16dp margin + 16dp breathing room.
    val bottomClearance = if (showQuickCapture) MibtSpacing.xl + MibtSpacing.md + MibtSpacing.sm else MibtSpacing.sm

    // TwoRowsTopAppBar gives each row its own static title, so the collapsed row can stay
    // single-line (Material's TitleLarge in a 64.dp bar) without reflowing during a swipe.
    // It doesn't add the large bar's title bottom padding, so derive that gap from the same
    // token heights and typography the large flexible bar uses.
    val expandedTitleGap = with(LocalDensity.current) {
        fun TextStyle.lineHeightOrFontSize(): Dp =
            if (lineHeight != TextUnit.Unspecified) lineHeight.toDp() else fontSize.toDp()
        (TopAppBarDefaults.LargeFlexibleAppBarWithSubtitleExpandedHeight -
            TopAppBarDefaults.LargeAppBarCollapsedHeight -
            MaterialTheme.typography.displaySmallEmphasized.lineHeightOrFontSize() -
            MaterialTheme.typography.titleMedium.lineHeightOrFontSize())
            .coerceAtLeast(0.dp)
    }

    Row(modifier = Modifier.fillMaxSize()) {
        if (showNavigationRail) {
            val railExpanded = railState.targetValue == WideNavigationRailValue.Expanded
            WideNavigationRail(
                state = railState,
                header = {
                    IconButton(
                        onClick = {
                            scope.launch {
                                if (railExpanded) railState.collapse() else railState.expand()
                            }
                        },
                        modifier = Modifier.padding(start = MibtSpacing.sm),
                    ) {
                        Icon(
                            painter = painterResource(if (railExpanded) Symbols.MenuOpen else Symbols.Menu),
                            contentDescription = if (railExpanded) "Свернуть панель" else "Развернуть панель",
                        )
                    }
                },
            ) {
                destinations.forEach { dest ->
                    val selected = top == dest.route
                    WideNavigationRailItem(
                        railExpanded = railExpanded,
                        selected = selected,
                        onClick = { backStack.switchTopLevel(dest.route) },
                        icon = {
                            SelectableSymbolIcon(
                                symbol = dest.symbol,
                                selected = selected,
                                contentDescription = null,
                            )
                        },
                        label = { Text(dest.label, maxLines = 1, overflow = TextOverflow.Ellipsis) },
                    )
                }
            }
        }

        Scaffold(
            modifier = Modifier
                .weight(1f)
                .nestedScroll(topBarScrollBehavior.nestedScrollConnection),
            // Leave the bottom navigation bar inset unpadded when there is no bottomBar so content
            // scrolls smoothly behind it. When WideNavigationRail is active, it owns the start inset.
            contentWindowInsets = WindowInsets.systemBars.union(WindowInsets.displayCutout)
                .only(
                    if (showNavigationRail) {
                        WindowInsetsSides.End + WindowInsetsSides.Top
                    } else {
                        WindowInsetsSides.Horizontal + WindowInsetsSides.Top
                    },
                ),
            snackbarHost = {
                SnackbarHost(
                    hostState = snackbar,
                    modifier = Modifier
                        .then(
                            if (showBottomBar) {
                                Modifier
                            } else {
                                Modifier.windowInsetsPadding(WindowInsets.navigationBars.only(WindowInsetsSides.Bottom))
                            },
                        )
                        .padding(bottom = if (showQuickCapture) MibtSpacing.xl + MibtSpacing.md else 0.dp),
                )
            },
            bottomBar = {
                if (showBottomBar) {
                    ShortNavigationBar {
                        destinations.forEach { dest ->
                            val selected = top == dest.route
                            ShortNavigationBarItem(
                                selected = selected,
                                onClick = { backStack.switchTopLevel(dest.route) },
                                icon = {
                                    SelectableSymbolIcon(
                                        symbol = dest.symbol,
                                        selected = selected,
                                        contentDescription = null,
                                    )
                                },
                                label = { Text(dest.label, maxLines = 1, overflow = TextOverflow.Ellipsis) },
                            )
                        }
                    }
                }
            },
            topBar = {
                TwoRowsTopAppBar(
                    title = { expanded ->
                        AnimatedContent(
                            targetState = title,
                            transitionSpec = {
                                ContentTransform(
                                    fadeIn(animationSpec = motionScheme.defaultEffectsSpec()),
                                    fadeOut(animationSpec = motionScheme.defaultEffectsSpec()),
                                ).using(
                                    SizeTransform(clip = false) { _, _ -> motionScheme.defaultSpatialSpec() },
                                )
                            },
                            label = "topBarTitle",
                        ) { value ->
                            Text(
                                value,
                                style = if (expanded) {
                                    MaterialTheme.typography.displaySmallEmphasized
                                } else {
                                    MaterialTheme.typography.titleLarge
                                },
                                maxLines = if (expanded) 2 else 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                    },
                    subtitle = { expanded ->
                        AnimatedContent(
                            targetState = subtitle,
                            transitionSpec = {
                                ContentTransform(
                                    fadeIn(animationSpec = motionScheme.defaultEffectsSpec()),
                                    fadeOut(animationSpec = motionScheme.defaultEffectsSpec()),
                                ).using(
                                    SizeTransform(clip = false) { _, _ -> motionScheme.defaultSpatialSpec() },
                                )
                            },
                            label = "topBarSubtitle",
                        ) { value ->
                            Text(
                                value,
                                style = if (expanded) {
                                    MaterialTheme.typography.titleMedium
                                } else {
                                    MaterialTheme.typography.labelMedium
                                },
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = if (expanded) Modifier.padding(bottom = expandedTitleGap) else Modifier,
                            )
                        }
                    },
                    collapsedHeight = TopAppBarDefaults.LargeAppBarCollapsedHeight,
                    expandedHeight = TopAppBarDefaults.LargeFlexibleAppBarWithSubtitleExpandedHeight,
                    scrollBehavior = topBarScrollBehavior,
                    navigationIcon = {
                        AnimatedVisibility(
                            visible = !isTopLevel && top != null,
                            enter = fadeIn(animationSpec = motionScheme.defaultEffectsSpec()) +
                                scaleIn(initialScale = 0.8f, animationSpec = motionScheme.defaultSpatialSpec()),
                            exit = fadeOut(animationSpec = motionScheme.defaultEffectsSpec()) +
                                scaleOut(targetScale = 0.8f, animationSpec = motionScheme.defaultSpatialSpec()),
                            label = "topBarBackIcon",
                        ) {
                            IconButton(onClick = { backStack.removeLastOrNull() }) {
                                Icon(painterResource(Symbols.ArrowBack), contentDescription = "Назад")
                            }
                        }
                    },
                    actions = {
                        AnimatedVisibility(
                            visible = showGuideAction,
                            enter = fadeIn(animationSpec = motionScheme.defaultEffectsSpec()) +
                                scaleIn(initialScale = 0.8f, animationSpec = motionScheme.defaultSpatialSpec()),
                            exit = fadeOut(animationSpec = motionScheme.defaultEffectsSpec()) +
                                scaleOut(targetScale = 0.8f, animationSpec = motionScheme.defaultSpatialSpec()),
                            label = "topBarGuideAction",
                        ) {
                            IconButton(onClick = { backStack.reveal(GuideRoute) }) {
                                Icon(painterResource(Symbols.Info), contentDescription = "Как пользоваться")
                            }
                        }
                    },
                )
            },
        ) { padding ->
            Box(modifier = Modifier.fillMaxSize()) {
                CompositionLocalProvider(
                    LocalBottomClearance provides bottomClearance,
                    LocalMoneyCurrency provides ui.moneyCurrency(),
                ) {
                    val screenTransition: AnimatedContentTransitionScope<Scene<NavKey>>.(pop: Boolean) -> ContentTransform =
                        { pop ->
                            val effects = motionScheme.defaultEffectsSpec<Float>()
                            if (backStack.lastOrNull() in topLevelRoutes) {
                                ContentTransform(
                                    fadeIn(animationSpec = effects),
                                    fadeOut(animationSpec = effects),
                                )
                            } else {
                                val direction = if (pop) {
                                    AnimatedContentTransitionScope.SlideDirection.End
                                } else {
                                    AnimatedContentTransitionScope.SlideDirection.Start
                                }
                                ContentTransform(
                                    slideIntoContainer(direction, motionScheme.defaultSpatialSpec()) +
                                        fadeIn(animationSpec = effects),
                                    slideOutOfContainer(direction, motionScheme.defaultSpatialSpec()) +
                                        fadeOut(animationSpec = effects),
                                )
                            }
                        }
                    NavDisplay(
                        backStack = backStack,
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(padding)
                            .consumeWindowInsets(padding),
                        onBack = { backStack.removeLastOrNull() },
                        transitionSpec = { screenTransition(false) },
                        popTransitionSpec = { screenTransition(true) },
                        predictivePopTransitionSpec = { _ ->
                            val effects = motionScheme.defaultEffectsSpec<Float>()
                            ContentTransform(
                                slideIntoContainer(
                                    AnimatedContentTransitionScope.SlideDirection.End,
                                    motionScheme.defaultSpatialSpec(),
                                ) + fadeIn(animationSpec = effects),
                                scaleOut(
                                    targetScale = 0.92f,
                                    animationSpec = motionScheme.defaultSpatialSpec(),
                                ) + fadeOut(animationSpec = effects),
                            )
                        },
                        entryProvider = entryProvider {
                            entry<HomeRoute> {
                                when (ui.homeDestination()) {
                                    HomeDestination.GUIDE -> GuideScreen(onStartTest = { backStack.reveal(IntakeRoute) })
                                    HomeDestination.MAINTENANCE -> MaintenanceScreen(viewModel, backStack)
                                    HomeDestination.WEEK -> week?.let { currentWeek ->
                                        key(currentWeek) { WeekScreen(viewModel, currentWeek, backStack) }
                                    }
                                }
                            }
                            entry<GuideRoute> {
                                GuideScreen(onStartTest = if (ui.guideOffersTest()) ({ backStack.reveal(IntakeRoute) }) else null)
                            }
                            entry<IntakeRoute> {
                                IntakeScreen(viewModel, onRecorded = { backStack.switchTopLevel(HomeRoute) })
                            }
                            entry<MapRoute> { MapScreen(viewModel, backStack) }
                            entry<WeekRoute> { route -> WeekScreen(viewModel, route.number, backStack) }
                            entry<SilenceGateRoute> { route ->
                                SilenceGateScreen {
                                    backStack.removeLastOrNull()
                                    backStack.add(decodeGate(route.target))
                                }
                            }
                            entry<HolterRoute> { HolterScreen(viewModel) }
                            entry<QuickSpendRoute> { QuickSpendScreen(viewModel) }
                            entry<PauseRoute> { CaptureScreen(viewModel) }
                            entry<PointCRoute> { PointCScreen(viewModel) }
                            entry<SourcesRoute> { SourcesScreen(viewModel) }
                            entry<PriceRoute> { PriceScreen(viewModel) }
                            entry<WorkRoute> { WorkScreen(viewModel) }
                            entry<FamilyRoute> { FamilyScreen(viewModel) }
                            entry<RestRoute> { RestScreen(viewModel) }
                            entry<CrisisRoute> { CrisisScreen(viewModel) }
                            entry<FanRoute> { FanScreen(viewModel) }
                            entry<CapitalRoute> { PassportScreen(viewModel) }
                            entry<ClusterRoute> { ClusterScreen(viewModel) }
                            entry<CrystalRoute> { CrystalScreen(viewModel) }
                            entry<MaintenanceRoute> { MaintenanceScreen(viewModel, backStack) }
                            entry<ScriptsRoute> { ScriptsScreen() }
                            entry<ExportRoute> { ExportScreen(viewModel) }
                        },
                    )
                }

                androidx.compose.animation.AnimatedVisibility(
                    visible = showQuickCapture && fabMenuExpanded,
                    enter = fadeIn(animationSpec = motionScheme.defaultEffectsSpec()),
                    exit = fadeOut(animationSpec = motionScheme.defaultEffectsSpec()),
                    label = "fabMenuScrim",
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(MaterialTheme.colorScheme.scrim.copy(alpha = 0.32f))
                            .clickable(
                                interactionSource = remember { MutableInteractionSource() },
                                indication = null,
                                onClickLabel = "Закрыть быструю запись",
                            ) { fabMenuExpanded = false },
                    )
                }

                if (showQuickCapture) {
                    QuickCaptureFabMenu(
                        expanded = fabMenuExpanded,
                        onExpandedChange = { fabMenuExpanded = it },
                        onSelect = { route ->
                            fabMenuExpanded = false
                            backStack.reveal(route)
                        },
                        modifier = Modifier
                            .align(Alignment.BottomEnd)
                            .then(
                                if (showBottomBar) {
                                    Modifier.padding(bottom = padding.calculateBottomPadding())
                                } else {
                                    Modifier.windowInsetsPadding(WindowInsets.navigationBars.only(WindowInsetsSides.Bottom))
                                },
                            ),
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
private fun QuickCaptureFabMenu(
    expanded: Boolean,
    onExpandedChange: (Boolean) -> Unit,
    onSelect: (NavKey) -> Unit,
    modifier: Modifier = Modifier,
) {
    val scheme = MaterialTheme.colorScheme
    val items = remember {
        listOf(
            Triple(PauseRoute, "Пауза 3 секунды", Symbols.PauseFilled),
            Triple(QuickSpendRoute, "Быстрая запись траты", Symbols.PaymentsFilled),
            Triple(PointCRoute, "Точка C", Symbols.AdjustFilled),
        )
    }
    FloatingActionButtonMenu(
        expanded = expanded,
        modifier = modifier,
        button = {
            ToggleFloatingActionButton(
                checked = expanded,
                onCheckedChange = onExpandedChange,
                containerColor = ToggleFloatingActionButtonDefaults.containerColor(
                    initialColor = scheme.primaryContainer,
                    finalColor = scheme.primary,
                ),
                modifier = Modifier.semantics {
                    contentDescription = "Быстрая запись"
                    stateDescription = if (expanded) "Развёрнуто" else "Свёрнуто"
                },
            ) {
                @DrawableRes val iconRes by remember {
                    derivedStateOf {
                        if (checkedProgress > 0.5f) Symbols.Close else Symbols.EditFilled
                    }
                }
                Icon(
                    painter = painterResource(iconRes),
                    contentDescription = null,
                    modifier = Modifier.animateIcon(
                        checkedProgress = { checkedProgress },
                        color = ToggleFloatingActionButtonDefaults.iconColor(
                            initialColor = scheme.onPrimaryContainer,
                            finalColor = scheme.onPrimary,
                        ),
                    ),
                )
            }
        },
    ) {
        items.forEach { (route, label, iconRes) ->
            FloatingActionButtonMenuItem(
                onClick = { onSelect(route) },
                icon = { Icon(painterResource(iconRes), contentDescription = null) },
                text = { Text(label) },
                containerColor = scheme.primaryContainer,
                contentColor = scheme.onPrimaryContainer,
            )
        }
    }
}

private fun screenTitle(top: NavKey?, week: Int?, intake: Boolean): String = when (top) {
    null, HomeRoute -> when {
        intake -> "Как пользоваться журналом"
        week == null -> "Штатное обслуживание"
        else -> JournalCanon.week(week).title
    }
    GuideRoute -> "Как пользоваться журналом"
    MapRoute -> "Маршрут"
    is WeekRoute -> JournalCanon.week(top.number).title
    is SilenceGateRoute -> "Минута тишины"
    HolterRoute -> BlankCanon.holter.title
    QuickSpendRoute -> "Быстрая запись траты"
    PauseRoute -> BlankCanon.phaseDiary.title
    PointCRoute -> BlankCanon.pointC.title
    SourcesRoute -> BlankCanon.sources.title
    PriceRoute -> "Тренажёр цены"
    WorkRoute -> BlankCanon.work.title
    FamilyRoute -> "Два контура"
    RestRoute -> "Масса покоя"
    CrisisRoute -> "Карта кризиса"
    FanRoute -> "Карта веера"
    CapitalRoute -> "Инвестиционный паспорт"
    ClusterRoute -> "Карта кластера"
    CrystalRoute -> "Кристалл смысла"
    MaintenanceRoute -> "Штатное обслуживание"
    ScriptsRoute -> "Речевые скрипты"
    ExportRoute -> "Экспорт телеметрии"
    IntakeRoute -> "Входной тест"
    else -> "Бортовой журнал"
}

private fun screenSubtitle(top: NavKey?, week: Int?, intake: Boolean, title: String): String {
    val context = when {
        top is IntakeRoute -> "Входной тест"
        intake -> "Сначала порядок работы, затем тест"
        top is GuideRoute -> "Порядок работы с журналом"
        top is MapRoute -> "Маршрут цикла"
        top is ScriptsRoute -> "Фразы и шаблоны"
        top is ExportRoute -> "Markdown"
        top is WeekRoute -> "Неделя ${top.number}"
        top is HolterRoute || top is QuickSpendRoute -> "Неделя 3. Бланк"
        top is SourcesRoute -> "Неделя 4. Бланк"
        top is PriceRoute -> "Недели 4–5. Тренажёр цены"
        top is WorkRoute -> "Неделя 5. Бланк"
        top is FamilyRoute -> "Неделя 6. Бланк"
        top is RestRoute -> "Неделя 7. Бланк"
        top is CrisisRoute -> "Неделя 8. Бланк"
        top is FanRoute -> "Неделя 9. Бланк"
        top is CapitalRoute -> "Неделя 10. Бланк"
        top is ClusterRoute -> "Неделя 11. Бланк"
        top is CrystalRoute -> "Неделя 12. Бланк"
        top is SilenceGateRoute -> "Минута перед расчётом"
        week == null -> "Штатное обслуживание"
        else -> "Неделя $week"
    }
    return if (context == title) "Бортовой журнал" else context
}

internal enum class HomeDestination { GUIDE, MAINTENANCE, WEEK }

internal fun JournalUi.homeDestination(): HomeDestination = when {
    cycle == null -> HomeDestination.GUIDE
    currentWeekNumber() == null -> HomeDestination.MAINTENANCE
    else -> HomeDestination.WEEK
}

internal fun JournalUi.guideOffersTest(): Boolean = cycle == null
