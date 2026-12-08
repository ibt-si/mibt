// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

package org.interferolog.mibt.ui

import android.Manifest
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SegmentedListItem
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntSize
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation3.runtime.NavBackStack
import androidx.navigation3.runtime.NavKey
import org.interferolog.mibt.JournalViewModel
import org.interferolog.mibt.content.JournalCanon
import org.interferolog.mibt.data.JournalUi
import org.interferolog.mibt.data.ReminderPlanEntity
import org.interferolog.mibt.domain.repairWeekForMarker
import org.interferolog.mibt.navigation.ExportRoute
import org.interferolog.mibt.navigation.IntakeRoute
import org.interferolog.mibt.navigation.WeekRoute
import org.interferolog.mibt.navigation.reveal
import org.interferolog.mibt.reminder.hasNotificationPermission
import org.interferolog.mibt.ui.icons.Symbols
import org.interferolog.mibt.ui.theme.MibtSpacing
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter

private val dateFormatter: DateTimeFormatter = DateTimeFormatter.ofPattern("dd.MM.yyyy")
private const val MAINTENANCE_HISTORY_LIMIT = 10
private const val REPAIR_STALE_MILLIS = 14L * 24 * 60 * 60 * 1000

internal fun markerNeedsRepair(ui: JournalUi, marker: Int, nowMillis: Long): Boolean {
    val cycle = ui.cycle ?: return false
    if (cycle.status != "COMPLETED") return false
    val anchor = cycle.completedAt ?: cycle.startedAt
    val last = ui.markers.filter { it.marker == marker && it.marked }.maxByOrNull { it.atMillis }
    return nowMillis - (last?.atMillis ?: anchor) > REPAIR_STALE_MILLIS
}

private fun formatDate(millis: Long): String =
    Instant.ofEpochMilli(millis).atZone(ZoneId.systemDefault()).toLocalDate().format(dateFormatter)

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
fun MaintenanceScreen(viewModel: JournalViewModel, backStack: NavBackStack<NavKey>) {
    val ui by viewModel.ui.collectAsStateWithLifecycle()
    var note by remember { mutableStateOf("") }
    var expandedRhythm by remember { mutableStateOf<String?>(null) }
    val scheme = MaterialTheme.colorScheme
    val motionScheme = MaterialTheme.motionScheme

    ScreenColumn {
        SectionHeader("Четыре ритма")
        Field("Заметка к отметке ритма", note, { note = it }, singleLine = false)
        SegmentedGroup(count = JournalCanon.rhythms.size) { index, shapes ->
            val (rhythm, label) = JournalCanon.rhythms[index]
            val last = ui.maintenance.filter { it.rhythm == rhythm }.maxByOrNull { it.atMillis }
            val expanded = expandedRhythm == rhythm
            Surface(
                shape = shapes.shape,
                color = scheme.surfaceContainerLow,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.fillMaxWidth()) {
                    ListItem(
                        modifier = Modifier.fillMaxWidth(),
                        supportingContent = {
                            Text(
                                if (last == null) "Записей пока нет"
                                else buildString {
                                    append("Последняя отметка: ${formatDate(last.atMillis)}")
                                    if (last.note.isNotBlank()) append("\n${last.note}")
                                },
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis,
                            )
                        },
                        trailingContent = {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                val iconRotation by animateFloatAsState(
                                    targetValue = if (expanded) 180f else 0f,
                                    animationSpec = motionScheme.defaultEffectsSpec<Float>(),
                                    label = "rhythm-history-chevron",
                                )
                                IconButton(onClick = { expandedRhythm = if (expanded) null else rhythm }) {
                                    Icon(
                                        painter = painterResource(Symbols.ExpandMore),
                                        contentDescription = if (expanded) "Свернуть историю" else "История отметок",
                                        modifier = Modifier.graphicsLayer { rotationZ = iconRotation },
                                    )
                                }
                                TonalButton(
                                    text = "Отметить",
                                    enabled = ui.cycle != null,
                                ) {
                                    viewModel.logMaintenance(rhythm, note)
                                }
                            }
                        },
                        colors = ListItemDefaults.colors(containerColor = scheme.surfaceContainerLow),
                        content = { Text(label, style = MaterialTheme.typography.bodyLarge) },
                    )
                    AnimatedVisibility(
                        visible = expanded,
                        enter = expandVertically(animationSpec = motionScheme.defaultSpatialSpec<IntSize>()) +
                            fadeIn(animationSpec = motionScheme.defaultEffectsSpec<Float>()),
                        exit = shrinkVertically(animationSpec = motionScheme.defaultSpatialSpec<IntSize>()) +
                            fadeOut(animationSpec = motionScheme.defaultEffectsSpec<Float>()),
                    ) {
                        val history = ui.maintenance.filter { it.rhythm == rhythm }
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = MibtSpacing.sm, vertical = MibtSpacing.xs),
                            verticalArrangement = Arrangement.spacedBy(MibtSpacing.xs),
                        ) {
                            if (history.isEmpty()) {
                                MetaText("Записей пока нет.")
                            } else {
                                history.take(MAINTENANCE_HISTORY_LIMIT).forEach { entry ->
                                    Column(verticalArrangement = Arrangement.spacedBy(MibtSpacing.xxs)) {
                                        MetaText(formatDate(entry.atMillis))
                                        Text(
                                            entry.note.ifBlank { "Без заметки" },
                                            style = MaterialTheme.typography.bodyMedium,
                                        )
                                    }
                                }
                                if (history.size > MAINTENANCE_HISTORY_LIMIT) {
                                    MetaText("Показаны последние $MAINTENANCE_HISTORY_LIMIT отметок.")
                                }
                            }
                        }
                    }
                }
            }
        }

        SectionHeader("Пять маркеров")
        SegmentedGroup(count = JournalCanon.markers.size) { index, shapes ->
            val label = JournalCanon.markers[index]
            val marker = index + 1
            val last = ui.markers.filter { it.marker == marker && it.marked }.maxByOrNull { it.atMillis }
            val needsRepair = markerNeedsRepair(ui, marker, System.currentTimeMillis())
            val repairWeek = repairWeekForMarker(marker)

            SegmentedListItem(
                shapes = shapes,
                modifier = Modifier.fillMaxWidth(),
                leadingContent = {
                    Icon(
                        painterResource(if (last != null) Symbols.CheckCircleFilled else Symbols.RadioButtonUnchecked),
                        contentDescription = null,
                        tint = when {
                            needsRepair -> scheme.onErrorContainer
                            last != null -> scheme.primary
                            else -> scheme.outline
                        },
                    )
                },
                supportingContent = {
                    Column(verticalArrangement = Arrangement.spacedBy(MibtSpacing.xs)) {
                        Text(
                            if (last == null) "Не отмечен" else "Отмечен ${formatDate(last.atMillis)}",
                        )
                        if (needsRepair) {
                            Text(
                                "Не отмечен дольше двух недель. Адрес ремонта — неделя $repairWeek.",
                                color = scheme.onErrorContainer,
                            )
                            TonalButton("Открыть неделю $repairWeek") {
                                backStack.reveal(WeekRoute(repairWeek))
                            }
                        }
                    }
                },
                trailingContent = {
                    TonalButton(
                        text = if (last == null) "Отметить" else "Обновить",
                        enabled = ui.cycle != null,
                    ) {
                        viewModel.setMarker(marker, true)
                    }
                },
                colors = if (needsRepair) {
                    ListItemDefaults.segmentedColors(
                        containerColor = scheme.errorContainer,
                        contentColor = scheme.onErrorContainer,
                        leadingContentColor = scheme.onErrorContainer,
                        supportingContentColor = scheme.onErrorContainer,
                    )
                } else {
                    ListItemDefaults.segmentedColors(containerColor = scheme.surfaceContainerLow)
                },
                content = { Text(label, style = MaterialTheme.typography.bodyLarge) },
            )
        }

        SectionHeader("Три бесшумных напоминания")
        SectionCard {
            ReminderEditor(viewModel, showHeader = false)
        }

        SectionHeader("Инструменты журнала")
        SectionCard {
            CurrencyEditor(viewModel)
        }
        SectionCard {
            TonalButton("Экспорт в Markdown", modifier = Modifier.fillMaxWidth()) {
                backStack.reveal(ExportRoute)
            }
            OutlinedActionButton(
                text = "Пройти тест заново",
                modifier = Modifier.fillMaxWidth(),
            ) {
                backStack.reveal(IntakeRoute)
            }
        }
    }
}

@Composable
fun ScriptsScreen() {
    ScreenColumn {
        MetaText("Реплики приведены дословно по главам книги.")
        JournalCanon.scripts.forEach { card ->
            SectionCard {
                Text(card.title, style = MaterialTheme.typography.titleMedium)
                card.intro?.let { MetaText(it) }
                if (card.quoted) {
                    AccentCallout(card.body)
                } else {
                    BodyText(card.body)
                }
                card.marker?.let { marker ->
                    OutlinedNote(marker)
                }
                MetaText(card.where)
            }
        }
    }
}

@Composable
fun ExportScreen(viewModel: JournalViewModel) {
    val create = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("text/markdown")) { uri ->
        if (uri != null) viewModel.exportTo(uri)
    }
    ScreenColumn {
        SectionCard {
            BodyText("Файл Markdown содержит суммы открытым текстом. Его можно сохранить или отправить через системное меню.")
            CommitButton("Создать файл") {
                create.launch("mibt-telemetry-${LocalDate.now()}.md")
            }
        }
    }
}

@Composable
fun ReminderEditor(viewModel: JournalViewModel, showHeader: Boolean = true) {
    val ui by viewModel.ui.collectAsStateWithLifecycle()
    val reminders = ui.reminders
    val context = LocalContext.current
    var enabled by remember(reminders) { mutableStateOf(reminders?.enabled ?: false) }
    var first by remember(reminders) { mutableIntStateOf(reminders?.minute1 ?: 9 * 60) }
    var second by remember(reminders) { mutableIntStateOf(reminders?.minute2 ?: 14 * 60) }
    var third by remember(reminders) { mutableIntStateOf(reminders?.minute3 ?: 20 * 60) }
    val notifications = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) enabled = true
    }

    if (showHeader) {
        SectionTitle("Три бесшумных напоминания")
    }
    MetaText("По сигналу — вес в стопах, выдох и вопрос Точки C.")
    SwitchRow("Напоминания включены", enabled) { on ->
        if (!on) {
            enabled = false
        } else if (!hasNotificationPermission(context)) {
            notifications.launch(Manifest.permission.POST_NOTIFICATIONS)
        } else {
            enabled = true
        }
    }
    TimePickerField("Первое напоминание", first, enabled = enabled) { first = it }
    TimePickerField("Второе напоминание", second, enabled = enabled) { second = it }
    TimePickerField("Третье напоминание", third, enabled = enabled) { third = it }
    TonalButton("Сохранить напоминания", enabled = enabled, modifier = Modifier.fillMaxWidth()) {
        viewModel.saveReminders(
            ReminderPlanEntity(
                enabled = enabled,
                minute1 = first,
                minute2 = second,
                minute3 = third,
            ),
        )
    }
}
