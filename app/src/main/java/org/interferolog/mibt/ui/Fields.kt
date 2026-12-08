// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

package org.interferolog.mibt.ui

import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ButtonGroupDefaults
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.ListItemShapes
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderState
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TimeInput
import androidx.compose.material3.TimePicker
import androidx.compose.material3.TimePickerDialog
import androidx.compose.material3.TimePickerDialogDefaults
import androidx.compose.material3.TimePickerDisplayMode
import androidx.compose.material3.ToggleButton
import androidx.compose.material3.ToggleButtonDefaults
import androidx.compose.material3.adaptive.currentWindowAdaptiveInfoV2
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.window.core.layout.WindowSizeClass
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import kotlin.math.roundToInt
import org.interferolog.mibt.domain.CurrencyChoice
import org.interferolog.mibt.ui.icons.Symbols
import org.interferolog.mibt.ui.theme.MibtLayout
import org.interferolog.mibt.ui.theme.MibtSpacing

val LocalBottomClearance = compositionLocalOf { MibtSpacing.sm }

/** Currency of the cycle currently on screen; new cycles use the value from settings. */
val LocalMoneyCurrency = compositionLocalOf<CurrencyChoice> { CurrencyChoice.RUB }

/** True inside tinted containers (Primary/Secondary/Tertiary/Error) so secondary copy keeps paired contrast. */
private val LocalIsTonalContainer = compositionLocalOf { false }

@Composable
fun moneyCurrency(): CurrencyChoice = LocalMoneyCurrency.current

@Composable
fun ScreenColumn(
    modifier: Modifier = Modifier,
    scrollState: ScrollState = rememberScrollState(),
    clearFab: Boolean = true,
    content: @Composable ColumnScope.() -> Unit,
) {
    val windowSizeClass = currentWindowAdaptiveInfoV2().windowSizeClass
    val margin = if (windowSizeClass.isWidthAtLeastBreakpoint(WindowSizeClass.WIDTH_DP_MEDIUM_LOWER_BOUND)) {
        MibtLayout.expandedMargin
    } else {
        MibtLayout.compactMargin
    }
    val bottomPadding = if (clearFab) LocalBottomClearance.current else MibtSpacing.sm
    Box(
        modifier = modifier
            .fillMaxSize()
            .imePadding(),
        contentAlignment = Alignment.TopCenter,
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .widthIn(max = MibtLayout.maxReadableWidth)
                .verticalScroll(scrollState)
                .windowInsetsPadding(WindowInsets.navigationBars.only(WindowInsetsSides.Bottom))
                .padding(horizontal = margin)
                .padding(top = MibtSpacing.smCompact, bottom = bottomPadding),
            verticalArrangement = Arrangement.spacedBy(MibtSpacing.smCompact),
            content = content,
        )
    }
}

@Composable
fun SectionTitle(text: String) {
    Text(
        text,
        style = MaterialTheme.typography.titleLargeEmphasized,
        modifier = Modifier
            .padding(top = MibtSpacing.smCompact)
            .semantics { heading() },
    )
}

@Composable
fun SectionHeader(title: String, subtitle: String? = null) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(top = MibtSpacing.smCompact),
        verticalArrangement = Arrangement.spacedBy(MibtSpacing.xxs),
    ) {
        Text(
            title,
            style = MaterialTheme.typography.titleLargeEmphasized,
            modifier = Modifier.semantics { heading() },
        )
        if (!subtitle.isNullOrBlank()) {
            MetaText(subtitle)
        }
    }
}

@Composable
fun Field(
    label: String,
    value: String,
    onValue: (String) -> Unit,
    number: Boolean = false,
    integer: Boolean = false,
    singleLine: Boolean = true,
    suffix: String? = null,
    supportingText: String? = null,
    isError: Boolean = false,
    enabled: Boolean = true,
    imeAction: ImeAction = if (singleLine) ImeAction.Next else ImeAction.Default,
) {
    OutlinedTextField(
        value = value,
        onValueChange = onValue,
        enabled = enabled,
        label = { Text(label) },
        suffix = suffix?.let { { Text(it) } },
        supportingText = supportingText?.let { { Text(it) } },
        isError = isError,
        modifier = Modifier.fillMaxWidth(),
        singleLine = singleLine,
        keyboardOptions = KeyboardOptions(
            keyboardType = when {
                integer -> KeyboardType.Number
                number -> KeyboardType.Decimal
                else -> KeyboardType.Text
            },
            imeAction = imeAction,
        ),
    )
}

@Composable
fun BodyText(text: String) {
    Text(text, style = MaterialTheme.typography.bodyLarge)
}

@Composable
fun MetaText(text: String) {
    Text(
        text,
        style = MaterialTheme.typography.bodyMedium,
        color = if (LocalIsTonalContainer.current) {
            LocalContentColor.current
        } else {
            MaterialTheme.colorScheme.onSurfaceVariant
        },
    )
}

enum class CardTone { Surface, Primary, Secondary, Tertiary, Error }

@Composable
fun toneColors(tone: CardTone): Pair<Color, Color> {
    val scheme = MaterialTheme.colorScheme
    return when (tone) {
        CardTone.Surface -> scheme.surfaceContainerLow to scheme.onSurface
        CardTone.Primary -> scheme.primaryContainer to scheme.onPrimaryContainer
        CardTone.Secondary -> scheme.secondaryContainer to scheme.onSecondaryContainer
        CardTone.Tertiary -> scheme.tertiaryContainer to scheme.onTertiaryContainer
        CardTone.Error -> scheme.errorContainer to scheme.onErrorContainer
    }
}

@Composable
fun solidToneColors(tone: CardTone): Pair<Color, Color> {
    val scheme = MaterialTheme.colorScheme
    return when (tone) {
        CardTone.Surface -> scheme.surfaceContainerHighest to scheme.onSurface
        CardTone.Primary -> scheme.primary to scheme.onPrimary
        CardTone.Secondary -> scheme.secondary to scheme.onSecondary
        CardTone.Tertiary -> scheme.tertiary to scheme.onTertiary
        CardTone.Error -> scheme.error to scheme.onError
    }
}

@Composable
fun QuietCard(text: String, tone: CardTone = CardTone.Surface) {
    val (background, foreground) = toneColors(tone)
    Surface(
        color = background,
        contentColor = foreground,
        shape = MaterialTheme.shapes.large,
        modifier = Modifier.fillMaxWidth(),
    ) {
        CompositionLocalProvider(LocalIsTonalContainer provides (tone != CardTone.Surface)) {
            Text(
                text,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(MibtSpacing.sm),
                style = MaterialTheme.typography.bodyLarge,
            )
        }
    }
}

@Composable
fun OutlinedNote(
    text: String,
    modifier: Modifier = Modifier,
) {
    val scheme = MaterialTheme.colorScheme
    Surface(
        color = scheme.surface,
        contentColor = scheme.onSurfaceVariant,
        shape = MaterialTheme.shapes.large,
        border = CardDefaults.outlinedCardBorder(),
        modifier = modifier.fillMaxWidth(),
    ) {
        Text(
            text = text,
            modifier = Modifier
                .fillMaxWidth()
                .padding(MibtSpacing.sm),
            style = MaterialTheme.typography.bodyMedium,
        )
    }
}

@Composable
fun AccentCallout(
    text: String,
    modifier: Modifier = Modifier,
    emphasized: Boolean = false,
) {
    val scheme = MaterialTheme.colorScheme
    Surface(
        color = scheme.surfaceContainerHigh,
        contentColor = scheme.onSurface,
        shape = MaterialTheme.shapes.large,
        modifier = modifier.fillMaxWidth(),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(IntrinsicSize.Min)
                .padding(MibtSpacing.sm),
            horizontalArrangement = Arrangement.spacedBy(MibtSpacing.smCompact),
        ) {
            Box(
                modifier = Modifier
                    .width(MibtSpacing.xxs)
                    .fillMaxHeight()
                    .background(scheme.primary, CircleShape),
            )
            Text(
                text = text,
                style = if (emphasized) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyLarge,
                modifier = Modifier.weight(1f),
            )
        }
    }
}

@Composable
fun SectionCard(
    modifier: Modifier = Modifier,
    tone: CardTone = CardTone.Surface,
    content: @Composable ColumnScope.() -> Unit,
) {
    val (background, foreground) = toneColors(tone)
    Surface(
        color = background,
        contentColor = foreground,
        shape = MaterialTheme.shapes.large,
        modifier = modifier.fillMaxWidth(),
    ) {
        CompositionLocalProvider(LocalIsTonalContainer provides (tone != CardTone.Surface)) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(MibtSpacing.sm),
                verticalArrangement = Arrangement.spacedBy(MibtSpacing.smCompact),
                content = content,
            )
        }
    }
}

@Composable
fun MetricCard(
    value: String,
    caption: String,
    status: String? = null,
    tone: CardTone = CardTone.Primary,
) {
    val (background, foreground) = toneColors(tone)
    Surface(
        color = background,
        contentColor = foreground,
        shape = MaterialTheme.shapes.large,
        modifier = Modifier.fillMaxWidth(),
    ) {
        CompositionLocalProvider(LocalIsTonalContainer provides (tone != CardTone.Surface)) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(MibtSpacing.sm),
                verticalArrangement = Arrangement.spacedBy(MibtSpacing.xxs),
            ) {
                Text(value, style = MaterialTheme.typography.displaySmallEmphasized)
                Text(caption, style = MaterialTheme.typography.titleMedium)
                if (!status.isNullOrBlank()) {
                    Text(
                        status,
                        style = MaterialTheme.typography.bodyMedium,
                        modifier = Modifier.padding(top = MibtSpacing.xxs),
                    )
                }
            }
        }
    }
}

@Composable
fun ToneBadge(text: String, tone: CardTone, emphasized: Boolean = false) {
    val (background, foreground) = if (emphasized) solidToneColors(tone) else toneColors(tone)
    Surface(
        color = background,
        contentColor = foreground,
        shape = CircleShape,
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.labelMedium,
            modifier = Modifier.padding(horizontal = MibtSpacing.smCompact, vertical = MibtSpacing.xxs),
        )
    }
}

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
fun SegmentedGroup(
    count: Int,
    modifier: Modifier = Modifier,
    itemContent: @Composable (index: Int, shapes: ListItemShapes) -> Unit,
) {
    if (count <= 0) return
    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(ListItemDefaults.SegmentedGap),
    ) {
        repeat(count) { index ->
            itemContent(index, ListItemDefaults.segmentedShapes(index = index, count = count))
        }
    }
}

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
fun ChoiceGroup(
    options: List<Pair<String, String>>,
    selected: String,
    onSelect: (String) -> Unit,
) {
    val scheme = MaterialTheme.colorScheme
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .selectableGroup(),
        horizontalArrangement = Arrangement.spacedBy(ButtonGroupDefaults.ConnectedSpaceBetween),
    ) {
        options.forEachIndexed { index, (id, label) ->
            val checked = selected == id
            val shapes = when {
                options.size == 1 -> ToggleButtonDefaults.shapesFor(ToggleButtonDefaults.MinHeight)
                index == 0 -> ButtonGroupDefaults.connectedLeadingButtonShapes()
                index == options.lastIndex -> ButtonGroupDefaults.connectedTrailingButtonShapes()
                else -> ButtonGroupDefaults.connectedMiddleButtonShapes()
            }
            ToggleButton(
                checked = checked,
                onCheckedChange = { onSelect(id) },
                shapes = shapes,
                colors = ToggleButtonDefaults.colors(
                    containerColor = scheme.surfaceContainerHigh,
                    contentColor = scheme.onSurface,
                    checkedContainerColor = scheme.secondaryContainer,
                    checkedContentColor = scheme.onSecondaryContainer,
                ),
                modifier = Modifier
                    .weight(1f)
                    .semantics { role = Role.RadioButton },
            ) {
                Text(
                    label,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    style = if (checked) {
                        MaterialTheme.typography.labelLargeEmphasized
                    } else {
                        MaterialTheme.typography.labelLarge
                    },
                )
            }
        }
    }
}

@Composable
fun ActionGroup(
    options: List<Pair<String, () -> Unit>>,
    enabled: Boolean = true,
    stacked: Boolean = false,
) {
    if (stacked || options.any { it.first.length > 18 }) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(MibtSpacing.xs),
        ) {
            options.forEachIndexed { index, (label, action) ->
                if (index == 0) {
                    CommitButton(text = label, enabled = enabled, onClick = action)
                } else {
                    TonalButton(
                        text = label,
                        enabled = enabled,
                        modifier = Modifier.fillMaxWidth(),
                        onClick = action,
                    )
                }
            }
        }
    } else {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(MibtSpacing.xs),
        ) {
            options.forEachIndexed { index, (label, action) ->
                if (index == 0) {
                    CommitButton(
                        text = label,
                        enabled = enabled,
                        modifier = Modifier.weight(1f),
                        onClick = action,
                    )
                } else {
                    TonalButton(
                        text = label,
                        enabled = enabled,
                        modifier = Modifier.weight(1f),
                        onClick = action,
                    )
                }
            }
        }
    }
}

@Composable
fun ChoiceChips(
    options: List<Pair<String, String>>,
    selected: String,
    onSelect: (String) -> Unit,
) {
    FlowRow(
        modifier = Modifier.selectableGroup(),
        horizontalArrangement = Arrangement.spacedBy(MibtSpacing.xs),
        verticalArrangement = Arrangement.spacedBy(MibtSpacing.xs),
    ) {
        options.forEach { (id, label) ->
            FilterChip(
                selected = selected == id,
                onClick = { onSelect(id) },
                label = { Text(label) },
                modifier = Modifier.semantics { role = Role.RadioButton },
            )
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ScaleSlider(
    label: String,
    value: Int,
    onValueChange: (Int) -> Unit,
    range: IntRange = 1..10,
) {
    val sliderState = remember(range) {
        SliderState(
            value = value.toFloat(),
            steps = (range.last - range.first - 1).coerceAtLeast(0),
            trackRange = range.first.toFloat()..range.last.toFloat(),
        )
    }
    LaunchedEffect(value) {
        if (sliderState.value.roundToInt() != value) {
            sliderState.value = value.toFloat()
        }
    }
    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(MibtSpacing.xxs),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(label, style = MaterialTheme.typography.bodyLarge)
            ToneBadge("$value / ${range.last}", CardTone.Secondary)
        }
        Slider(
            state = sliderState,
            onValueChange = { raw ->
                sliderState.value = raw
                onValueChange(raw.roundToInt().coerceIn(range.first, range.last))
            },
            modifier = Modifier
                .fillMaxWidth()
                .semantics {
                    contentDescription = label
                    stateDescription = "$value из ${range.last}"
                },
        )
    }
}

@Composable
fun UnsettableScaleSelector(
    label: String,
    selected: Int?,
    range: IntRange = 1..10,
    onSelect: (Int) -> Unit,
) {
    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(MibtSpacing.xs),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(label, style = MaterialTheme.typography.bodyLarge)
            MetaText(selected?.let { "$it / ${range.last}" } ?: "не выбрано")
        }
        FlowRow(
            modifier = Modifier.selectableGroup(),
            horizontalArrangement = Arrangement.spacedBy(MibtSpacing.xs),
            verticalArrangement = Arrangement.spacedBy(MibtSpacing.xs),
        ) {
            range.forEach { number ->
                FilterChip(
                    selected = selected == number,
                    onClick = { onSelect(number) },
                    label = { Text(number.toString()) },
                    modifier = Modifier.semantics { role = Role.RadioButton },
                )
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TimePickerField(
    label: String,
    minuteOfDay: Int,
    enabled: Boolean = true,
    onPick: (Int) -> Unit,
) {
    var open by remember { mutableStateOf(false) }
    val formatted = "%02d:%02d".format(minuteOfDay / 60, minuteOfDay % 60)
    val disabledContentColor = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.38f)
    Surface(
        onClick = { open = true },
        enabled = enabled,
        shape = MaterialTheme.shapes.medium,
        color = MaterialTheme.colorScheme.surfaceContainer,
        modifier = Modifier
            .fillMaxWidth()
            .semantics { stateDescription = formatted },
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = MibtLayout.minInteractiveRowHeight)
                .padding(horizontal = MibtSpacing.sm, vertical = MibtSpacing.smCompact),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                label,
                style = MaterialTheme.typography.bodyLarge,
                color = if (enabled) LocalContentColor.current else disabledContentColor,
            )
            Row(
                horizontalArrangement = Arrangement.spacedBy(MibtSpacing.xs),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    formatted,
                    style = MaterialTheme.typography.titleMedium,
                    color = if (enabled) MaterialTheme.colorScheme.primary else disabledContentColor,
                )
                Icon(
                    painterResource(Symbols.Schedule),
                    contentDescription = null,
                    tint = if (enabled) MaterialTheme.colorScheme.onSurfaceVariant else disabledContentColor,
                )
            }
        }
    }
    if (open) {
        val state = rememberTimePickerState(
            initialHour = (minuteOfDay / 60).coerceIn(0, 23),
            initialMinute = (minuteOfDay % 60).coerceIn(0, 59),
            is24Hour = true,
        )
        var displayMode by remember { mutableStateOf(TimePickerDisplayMode.Picker) }
        TimePickerDialog(
            onDismissRequest = { open = false },
            confirmButton = {
                TextButton(
                    onClick = {
                        onPick(state.hour * 60 + state.minute)
                        open = false
                    },
                ) {
                    Text("Готово")
                }
            },
            dismissButton = {
                TextButton(onClick = { open = false }) { Text("Отмена") }
            },
            modeToggleButton = {
                TimePickerDialogDefaults.DisplayModeToggle(
                    onDisplayModeChange = {
                        displayMode = if (displayMode == TimePickerDisplayMode.Picker) {
                            TimePickerDisplayMode.Input
                        } else {
                            TimePickerDisplayMode.Picker
                        }
                    },
                    displayMode = displayMode,
                )
            },
            title = { Text(label, style = MaterialTheme.typography.labelMedium) },
        ) {
            if (displayMode == TimePickerDisplayMode.Picker) {
                TimePicker(state = state)
            } else {
                TimeInput(state = state)
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DatePickerField(
    label: String,
    isoDate: String,
    onDateChange: (String) -> Unit,
) {
    var open by remember { mutableStateOf(false) }
    val parsed = runCatching { LocalDate.parse(isoDate) }.getOrElse { LocalDate.now() }
    val formatted = remember(parsed) {
        parsed.format(DateTimeFormatter.ofPattern("dd.MM.yyyy"))
    }
    Surface(
        shape = MaterialTheme.shapes.medium,
        color = MaterialTheme.colorScheme.surfaceContainer,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = MibtLayout.minInteractiveRowHeight)
                .padding(end = MibtSpacing.xxs),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                modifier = Modifier
                    .weight(1f)
                    .heightIn(min = MibtLayout.minInteractiveRowHeight)
                    .clickable(onClickLabel = "Выбрать дату") { open = true }
                    .padding(horizontal = MibtSpacing.sm, vertical = MibtSpacing.xs),
                horizontalArrangement = Arrangement.spacedBy(MibtSpacing.smCompact),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(
                    painterResource(Symbols.CalendarToday),
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Column {
                    MetaText(label)
                    Text(formatted, style = MaterialTheme.typography.titleMedium)
                }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = { onDateChange(parsed.minusDays(1).toString()) }) {
                    Icon(painterResource(Symbols.KeyboardArrowLeft), contentDescription = "Предыдущий день")
                }
                IconButton(onClick = { onDateChange(parsed.plusDays(1).toString()) }) {
                    Icon(painterResource(Symbols.KeyboardArrowRight), contentDescription = "Следующий день")
                }
            }
        }
    }
    if (open) {
        val state = rememberDatePickerState(
            initialSelectedDateMillis = parsed.atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli(),
        )
        DatePickerDialog(
            onDismissRequest = { open = false },
            confirmButton = {
                TextButton(
                    onClick = {
                        state.selectedDateMillis?.let { millis ->
                            val picked = Instant.ofEpochMilli(millis).atZone(ZoneOffset.UTC).toLocalDate()
                            onDateChange(picked.toString())
                        }
                        open = false
                    },
                ) {
                    Text("Выбрать")
                }
            },
            dismissButton = {
                TextButton(onClick = { open = false }) { Text("Отмена") }
            },
        ) {
            DatePicker(state = state)
        }
    }
}

@Composable
fun SwitchRow(
    label: String,
    checked: Boolean,
    enabled: Boolean = true,
    onCheckedChange: (Boolean) -> Unit,
) {
    val textColor = if (enabled) {
        LocalContentColor.current
    } else {
        MaterialTheme.colorScheme.onSurface.copy(alpha = 0.38f)
    }
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = MibtLayout.minTouchTarget)
            .toggleable(
                value = checked,
                enabled = enabled,
                role = Role.Switch,
                onValueChange = onCheckedChange,
            ),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            label,
            modifier = Modifier
                .weight(1f)
                .padding(end = MibtSpacing.sm),
            style = MaterialTheme.typography.bodyLarge,
            color = textColor,
        )
        Switch(checked = checked, onCheckedChange = null, enabled = enabled)
    }
}

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
fun CommitButton(
    text: String,
    enabled: Boolean = true,
    modifier: Modifier = Modifier.fillMaxWidth(),
    onClick: () -> Unit,
) {
    Button(
        onClick = onClick,
        enabled = enabled,
        shapes = ButtonDefaults.shapes(),
        modifier = modifier.heightIn(min = MibtLayout.minTouchTarget),
    ) {
        Text(text, style = MaterialTheme.typography.labelLargeEmphasized)
    }
}

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
fun TonalButton(
    text: String,
    enabled: Boolean = true,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    FilledTonalButton(
        onClick = onClick,
        enabled = enabled,
        shapes = ButtonDefaults.shapes(),
        modifier = modifier,
    ) {
        Text(text)
    }
}

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
fun OutlinedActionButton(
    text: String,
    enabled: Boolean = true,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    OutlinedButton(
        onClick = onClick,
        enabled = enabled,
        shapes = ButtonDefaults.shapes(),
        modifier = modifier,
    ) {
        Text(text)
    }
}

@Composable
fun EditIconButton(contentDescription: String, onClick: () -> Unit) {
    IconButton(onClick = onClick) {
        Icon(
            painterResource(Symbols.Edit),
            contentDescription = contentDescription,
        )
    }
}

@Composable
fun DeleteIconButton(contentDescription: String, onClick: () -> Unit) {
    IconButton(onClick = onClick) {
        Icon(
            painterResource(Symbols.Delete),
            contentDescription = contentDescription,
            tint = MaterialTheme.colorScheme.error,
        )
    }
}

@Composable
fun NoCycleNotice() {
    ScreenColumn {
        OutlinedNote("Сначала пройдите входной тест, чтобы открыть рабочий бланк цикла.")
    }
}
