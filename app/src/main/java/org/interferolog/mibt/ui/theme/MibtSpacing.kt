// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

package org.interferolog.mibt.ui.theme

import androidx.compose.ui.unit.dp

/** Material 3 4dp/8dp spacing tokens shared across MiBT screens. */
object MibtSpacing {
    val xxs = 4.dp
    val xs = 8.dp
    val smCompact = 12.dp
    val sm = 16.dp
    val md = 24.dp
    val lg = 32.dp
    val xl = 48.dp
}

/** Adaptive layout dimensions aligned with Material 3 window size guidance. */
object MibtLayout {
    val compactMargin = MibtSpacing.sm
    val expandedMargin = MibtSpacing.md
    val maxReadableWidth = 640.dp
    val maxFocusWidth = 480.dp
    val minInteractiveRowHeight = 56.dp
    val minTouchTarget = 48.dp
}
