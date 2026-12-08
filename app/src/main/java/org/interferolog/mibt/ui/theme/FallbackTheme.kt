// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

package org.interferolog.mibt.ui.theme

import androidx.compose.material3.ColorScheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.ui.graphics.Color

// Palette from a Material Theme Builder export. Used only on API < 31, where
// dynamic color (Material You) is unavailable. Regenerate rather than tweaking
// individual colors here. Typeface settings from the export are deliberately
// ignored: the app uses its own M3 expressive typography.

private val primaryLight = Color(0xFF2C6A45)
private val onPrimaryLight = Color(0xFFFFFFFF)
private val primaryContainerLight = Color(0xFFB0F1C3)
private val onPrimaryContainerLight = Color(0xFF0E512F)
private val secondaryLight = Color(0xFF4F6354)
private val onSecondaryLight = Color(0xFFFFFFFF)
private val secondaryContainerLight = Color(0xFFD1E8D5)
private val onSecondaryContainerLight = Color(0xFF384B3D)
private val tertiaryLight = Color(0xFF3B6470)
private val onTertiaryLight = Color(0xFFFFFFFF)
private val tertiaryContainerLight = Color(0xFFBEEAF7)
private val onTertiaryContainerLight = Color(0xFF214C57)
private val errorLight = Color(0xFFBA1A1A)
private val onErrorLight = Color(0xFFFFFFFF)
private val errorContainerLight = Color(0xFFFFDAD6)
private val onErrorContainerLight = Color(0xFF93000A)
private val backgroundLight = Color(0xFFF6FBF3)
private val onBackgroundLight = Color(0xFF181D19)
private val surfaceLight = Color(0xFFF6FBF3)
private val onSurfaceLight = Color(0xFF181D19)
private val surfaceVariantLight = Color(0xFFDCE5DB)
private val onSurfaceVariantLight = Color(0xFF414942)
private val outlineLight = Color(0xFF717971)
private val outlineVariantLight = Color(0xFFC0C9C0)
private val scrimLight = Color(0xFF000000)
private val inverseSurfaceLight = Color(0xFF2C322D)
private val inverseOnSurfaceLight = Color(0xFFEDF2EB)
private val inversePrimaryLight = Color(0xFF94D5A8)
private val surfaceDimLight = Color(0xFFD6DBD4)
private val surfaceBrightLight = Color(0xFFF6FBF3)
private val surfaceContainerLowestLight = Color(0xFFFFFFFF)
private val surfaceContainerLowLight = Color(0xFFF0F5EE)
private val surfaceContainerLight = Color(0xFFEAEFE8)
private val surfaceContainerHighLight = Color(0xFFE5EAE2)
private val surfaceContainerHighestLight = Color(0xFFDFE4DD)

private val primaryDark = Color(0xFF94D5A8)
private val onPrimaryDark = Color(0xFF00391E)
private val primaryContainerDark = Color(0xFF0E512F)
private val onPrimaryContainerDark = Color(0xFFB0F1C3)
private val secondaryDark = Color(0xFFB6CCB9)
private val onSecondaryDark = Color(0xFF213527)
private val secondaryContainerDark = Color(0xFF384B3D)
private val onSecondaryContainerDark = Color(0xFFD1E8D5)
private val tertiaryDark = Color(0xFFA3CDDB)
private val onTertiaryDark = Color(0xFF023640)
private val tertiaryContainerDark = Color(0xFF214C57)
private val onTertiaryContainerDark = Color(0xFFBEEAF7)
private val errorDark = Color(0xFFFFB4AB)
private val onErrorDark = Color(0xFF690005)
private val errorContainerDark = Color(0xFF93000A)
private val onErrorContainerDark = Color(0xFFFFDAD6)
private val backgroundDark = Color(0xFF0F1511)
private val onBackgroundDark = Color(0xFFDFE4DD)
private val surfaceDark = Color(0xFF0F1511)
private val onSurfaceDark = Color(0xFFDFE4DD)
private val surfaceVariantDark = Color(0xFF414942)
private val onSurfaceVariantDark = Color(0xFFC0C9C0)
private val outlineDark = Color(0xFF8A938B)
private val outlineVariantDark = Color(0xFF414942)
private val scrimDark = Color(0xFF000000)
private val inverseSurfaceDark = Color(0xFFDFE4DD)
private val inverseOnSurfaceDark = Color(0xFF2C322D)
private val inversePrimaryDark = Color(0xFF2C6A45)
private val surfaceDimDark = Color(0xFF0F1511)
private val surfaceBrightDark = Color(0xFF353B36)
private val surfaceContainerLowestDark = Color(0xFF0A0F0B)
private val surfaceContainerLowDark = Color(0xFF181D19)
private val surfaceContainerDark = Color(0xFF1C211D)
private val surfaceContainerHighDark = Color(0xFF262B27)
private val surfaceContainerHighestDark = Color(0xFF313631)

private val lightScheme = lightColorScheme(
    primary = primaryLight,
    onPrimary = onPrimaryLight,
    primaryContainer = primaryContainerLight,
    onPrimaryContainer = onPrimaryContainerLight,
    secondary = secondaryLight,
    onSecondary = onSecondaryLight,
    secondaryContainer = secondaryContainerLight,
    onSecondaryContainer = onSecondaryContainerLight,
    tertiary = tertiaryLight,
    onTertiary = onTertiaryLight,
    tertiaryContainer = tertiaryContainerLight,
    onTertiaryContainer = onTertiaryContainerLight,
    error = errorLight,
    onError = onErrorLight,
    errorContainer = errorContainerLight,
    onErrorContainer = onErrorContainerLight,
    background = backgroundLight,
    onBackground = onBackgroundLight,
    surface = surfaceLight,
    onSurface = onSurfaceLight,
    surfaceVariant = surfaceVariantLight,
    onSurfaceVariant = onSurfaceVariantLight,
    outline = outlineLight,
    outlineVariant = outlineVariantLight,
    scrim = scrimLight,
    inverseSurface = inverseSurfaceLight,
    inverseOnSurface = inverseOnSurfaceLight,
    inversePrimary = inversePrimaryLight,
    surfaceDim = surfaceDimLight,
    surfaceBright = surfaceBrightLight,
    surfaceContainerLowest = surfaceContainerLowestLight,
    surfaceContainerLow = surfaceContainerLowLight,
    surfaceContainer = surfaceContainerLight,
    surfaceContainerHigh = surfaceContainerHighLight,
    surfaceContainerHighest = surfaceContainerHighestLight,
)

private val darkScheme = darkColorScheme(
    primary = primaryDark,
    onPrimary = onPrimaryDark,
    primaryContainer = primaryContainerDark,
    onPrimaryContainer = onPrimaryContainerDark,
    secondary = secondaryDark,
    onSecondary = onSecondaryDark,
    secondaryContainer = secondaryContainerDark,
    onSecondaryContainer = onSecondaryContainerDark,
    tertiary = tertiaryDark,
    onTertiary = onTertiaryDark,
    tertiaryContainer = tertiaryContainerDark,
    onTertiaryContainer = onTertiaryContainerDark,
    error = errorDark,
    onError = onErrorDark,
    errorContainer = errorContainerDark,
    onErrorContainer = onErrorContainerDark,
    background = backgroundDark,
    onBackground = onBackgroundDark,
    surface = surfaceDark,
    onSurface = onSurfaceDark,
    surfaceVariant = surfaceVariantDark,
    onSurfaceVariant = onSurfaceVariantDark,
    outline = outlineDark,
    outlineVariant = outlineVariantDark,
    scrim = scrimDark,
    inverseSurface = inverseSurfaceDark,
    inverseOnSurface = inverseOnSurfaceDark,
    inversePrimary = inversePrimaryDark,
    surfaceDim = surfaceDimDark,
    surfaceBright = surfaceBrightDark,
    surfaceContainerLowest = surfaceContainerLowestDark,
    surfaceContainerLow = surfaceContainerLowDark,
    surfaceContainer = surfaceContainerDark,
    surfaceContainerHigh = surfaceContainerHighDark,
    surfaceContainerHighest = surfaceContainerHighestDark,
)

fun fallbackColorScheme(dark: Boolean): ColorScheme = if (dark) darkScheme else lightScheme
