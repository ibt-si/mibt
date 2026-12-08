// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

package org.interferolog.mibt.ui.icons

import android.content.Context
import android.graphics.Paint
import android.graphics.Typeface
import android.os.Build
import androidx.annotation.DrawableRes
import androidx.annotation.RequiresApi
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.core.content.res.ResourcesCompat
import org.interferolog.mibt.R
import java.util.Locale
import java.util.concurrent.atomic.AtomicReferenceArray
import kotlin.math.roundToInt

/** A symbol with a selected state: [glyph] in the FILL-axis font, drawables at rest and below API 26. */
data class SelectableSymbol(
    val glyph: String,
    @DrawableRes val outlined: Int,
    @DrawableRes val filled: Int,
    val autoMirrored: Boolean = false,
)

private const val FillSteps = 16
private val IconSize = 24.dp

/**
 * Private cache of FILL-axis Typeface instances so intermediate icon animation steps never
 * evict app text fonts from Compose's 16-entry GlobalTypefaceRequestCache.
 */
@RequiresApi(Build.VERSION_CODES.O)
private object SymbolFillTypefaces {
    private val lock = Any()
    private var base: Typeface? = null
    private var loadAttempted = false
    private val steps = AtomicReferenceArray<Typeface?>(FillSteps)

    fun isAvailable(context: Context): Boolean = loadBase(context) != null

    fun forStep(context: Context, step: Int): Typeface? {
        if (step !in 1 until FillSteps) return null
        steps.get(step)?.let { return it }
        synchronized(lock) {
            steps.get(step)?.let { return it }
            val root = loadBase(context) ?: return null
            val paint = Paint().apply {
                fontVariationSettings = null // work around Paint cache bug (b/353609778)
                typeface = root
                fontVariationSettings = String.format(Locale.US, "'FILL' %.4f", step.toFloat() / FillSteps)
            }
            return paint.typeface?.also { steps.set(step, it) }
        }
    }

    private fun loadBase(context: Context): Typeface? {
        base?.let { return it }
        synchronized(lock) {
            base?.let { return it }
            if (loadAttempted) return null
            loadAttempted = true
            return runCatching {
                ResourcesCompat.getFont(context.applicationContext, R.font.material_symbols_fill)
            }.getOrNull().also { base = it }
        }
    }
}

/**
 * Animates a symbol from outlined to filled with the Material 3 Expressive effects spring.
 * API 26+ drives the font's FILL axis; older releases ignore font variations, so they cross-fade drawables.
 */
@Composable
fun SelectableSymbolIcon(
    symbol: SelectableSymbol,
    selected: Boolean,
    contentDescription: String?,
    modifier: Modifier = Modifier,
) {
    val fillState = animateFloatAsState(
        targetValue = if (selected) 1f else 0f,
        animationSpec = MaterialTheme.motionScheme.defaultEffectsSpec(),
        label = "symbolFill",
    )
    val semanticsModifier = if (contentDescription != null) {
        modifier.semantics {
            this.contentDescription = contentDescription
            this.role = Role.Image
        }
    } else {
        modifier
    }
    val context = LocalContext.current
    val supportsVariableFont = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
        remember(context) { SymbolFillTypefaces.isAvailable(context) }

    if (supportsVariableFont) {
        val restDrawable by remember(symbol) {
            derivedStateOf {
                when ((fillState.value.coerceIn(0f, 1f) * FillSteps).roundToInt()) {
                    0 -> symbol.outlined
                    FillSteps -> symbol.filled
                    else -> null
                }
            }
        }
        val drawable = restDrawable
        if (drawable != null) {
            // Render the clean merged vector drawable at rest: at FILL=1 the variable font's
            // expanding inner contours coincide with the outer cutout edges and produce 1px
            // anti-aliasing seams.
            Icon(
                painter = painterResource(drawable),
                contentDescription = contentDescription,
                modifier = modifier,
            )
        } else {
            val contentColor = LocalContentColor.current
            val paint = remember {
                Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    textAlign = Paint.Align.CENTER
                    isSubpixelText = true
                }
            }
            Canvas(semanticsModifier.size(IconSize)) {
                val step = (fillState.value.coerceIn(0f, 1f) * FillSteps).roundToInt()
                    .coerceIn(1, FillSteps - 1)
                val typeface = SymbolFillTypefaces.forStep(context, step) ?: return@Canvas
                val glyphSize = minOf(size.width, size.height)
                paint.typeface = typeface
                paint.color = contentColor.toArgb()
                paint.textSize = glyphSize
                val mirror = symbol.autoMirrored && layoutDirection == LayoutDirection.Rtl
                val drawGlyph = {
                    drawIntoCanvas { canvas ->
                        // Font metrics are normalized to ascent=em, descent=0, so baseline sits at the bottom of the em box.
                        val baseline = (size.height + glyphSize) / 2f
                        canvas.nativeCanvas.drawText(symbol.glyph, size.width / 2f, baseline, paint)
                    }
                }
                if (mirror) {
                    scale(scaleX = -1f, scaleY = 1f, pivot = center) {
                        drawGlyph()
                    }
                } else {
                    drawGlyph()
                }
            }
        }
    } else {
        Box(semanticsModifier.size(IconSize), contentAlignment = Alignment.Center) {
            Icon(
                painter = painterResource(symbol.outlined),
                contentDescription = null,
                modifier = Modifier.graphicsLayer { alpha = 1f - fillState.value.coerceIn(0f, 1f) },
            )
            Icon(
                painter = painterResource(symbol.filled),
                contentDescription = null,
                modifier = Modifier.graphicsLayer { alpha = fillState.value.coerceIn(0f, 1f) },
            )
        }
    }
}
