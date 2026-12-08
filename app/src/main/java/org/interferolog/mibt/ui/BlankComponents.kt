// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

package org.interferolog.mibt.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.IntSize
import org.interferolog.mibt.content.BlankCanon
import org.interferolog.mibt.content.ReferenceTable as CanonReferenceTable
import org.interferolog.mibt.ui.icons.Symbols
import org.interferolog.mibt.ui.theme.MibtLayout
import org.interferolog.mibt.ui.theme.MibtSpacing

data class EntryLine(val id: Long, val cells: List<String>)

@Composable
fun BlankHeader(blank: BlankCanon) {
    SectionHeader(blank.title)
}

@Composable
fun ReferenceTable(table: CanonReferenceTable, modifier: Modifier = Modifier) {
    var expanded by remember { mutableStateOf(true) }
    val section = table.title ?: table.header.joinToString(" · ")
    val motionScheme = MaterialTheme.motionScheme
    val chevronRotation by animateFloatAsState(
        targetValue = if (expanded) 180f else 0f,
        animationSpec = motionScheme.defaultEffectsSpec(),
        label = "referenceTableChevron",
    )
    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(MibtSpacing.smCompact),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = MibtLayout.minTouchTarget)
                .semantics {
                    heading()
                    stateDescription = if (expanded) "Развёрнуто" else "Свёрнуто"
                }
                .clickable(
                    onClickLabel = if (expanded) "Свернуть" else "Развернуть",
                    onClick = { expanded = !expanded },
                ),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(MibtSpacing.xs),
        ) {
            Text(
                section,
                style = MaterialTheme.typography.titleLargeEmphasized,
                modifier = Modifier.weight(1f),
            )
            Icon(
                painter = painterResource(Symbols.ExpandMore),
                contentDescription = null,
                modifier = Modifier.graphicsLayer { rotationZ = chevronRotation },
            )
        }
        AnimatedVisibility(
            visible = expanded,
            enter = expandVertically(animationSpec = motionScheme.defaultSpatialSpec<IntSize>()) +
                fadeIn(animationSpec = motionScheme.defaultEffectsSpec()),
            exit = shrinkVertically(animationSpec = motionScheme.defaultSpatialSpec<IntSize>()) +
                fadeOut(animationSpec = motionScheme.defaultEffectsSpec()),
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(MibtSpacing.smCompact)) {
                table.rows.forEach { row ->
                    LabeledFields(table.header, row, secondary = false)
                }
            }
        }
    }
}

@Composable
fun ExampleRows(
    columns: List<String>,
    examples: List<List<String>>,
    modifier: Modifier = Modifier,
) {
    if (examples.isEmpty()) return
    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(MibtSpacing.smCompact),
    ) {
        examples.forEach { row ->
            Column(verticalArrangement = Arrangement.spacedBy(MibtSpacing.xs)) {
                ToneBadge("Пример", CardTone.Secondary)
                LabeledFields(columns, row, secondary = true)
            }
        }
    }
}

@Composable
fun EntryList(
    columns: List<String>,
    entries: List<EntryLine>,
    onDelete: (Long) -> Unit,
    modifier: Modifier = Modifier,
    onEdit: ((Long) -> Unit)? = null,
) {
    var pendingId by remember { mutableStateOf<Long?>(null) }
    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(MibtSpacing.smCompact),
    ) {
        if (entries.isEmpty()) {
            MetaText("Записей пока нет.")
        }
        entries.forEach { entry ->
            SectionCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(MibtSpacing.xs),
                    verticalAlignment = Alignment.Top,
                ) {
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(MibtSpacing.smCompact),
                    ) {
                        columns.zip(entry.cells).forEach { (label, cell) ->
                            FieldLine(label, cell, secondary = false)
                        }
                    }
                    if (onEdit != null) {
                        EditIconButton("Править") { onEdit(entry.id) }
                    }
                    DeleteIconButton("Убрать запись") { pendingId = entry.id }
                }
            }
        }
    }
    val id = pendingId
    if (id != null) {
        AlertDialog(
            onDismissRequest = { pendingId = null },
            title = { Text("Убрать запись?") },
            text = { Text("Строка исчезнет из журнала.") },
            confirmButton = {
                TextButton(
                    onClick = {
                        pendingId = null
                        onDelete(id)
                    },
                    colors = ButtonDefaults.textButtonColors(contentColor = MaterialTheme.colorScheme.error),
                ) { Text("Убрать") }
            },
            dismissButton = {
                TextButton(onClick = { pendingId = null }) { Text("Оставить") }
            },
        )
    }
}

@Composable
fun ColumnCard(
    title: String,
    columns: List<String>,
    cells: List<String>,
    modifier: Modifier = Modifier,
) {
    SectionCard(modifier = modifier) {
        Text(title, style = MaterialTheme.typography.titleMedium)
        columns.zip(cells).forEach { (label, cell) ->
            FieldLine(label, cell, secondary = false)
        }
    }
}

@Composable
private fun LabeledFields(labels: List<String>, cells: List<String>, secondary: Boolean) {
    SectionCard {
        labels.zip(cells).forEach { (label, cell) ->
            FieldLine(label, cell, secondary)
        }
    }
}

@Composable
private fun FieldLine(label: String, cell: String, secondary: Boolean) {
    Column(verticalArrangement = Arrangement.spacedBy(MibtSpacing.xxs)) {
        Text(
            label,
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Text(
            cell,
            style = if (secondary) MaterialTheme.typography.bodyMedium else MaterialTheme.typography.bodyLarge,
            color = if (secondary) {
                MaterialTheme.colorScheme.onSurfaceVariant
            } else {
                MaterialTheme.colorScheme.onSurface
            },
        )
    }
}
