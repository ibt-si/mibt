// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

package org.interferolog.mibt.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.input.clearText
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SearchBarDefaults
import androidx.compose.material3.SegmentedListItem
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberSearchBarState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.interferolog.mibt.JournalViewModel
import org.interferolog.mibt.domain.CurrencyChoice
import org.interferolog.mibt.ui.icons.Symbols

/** Currency choice shown in "Инструменты журнала". It applies to newly created cycles only. */
@OptIn(ExperimentalMaterial3Api::class, ExperimentalMaterial3ExpressiveApi::class)
@Composable
fun CurrencyEditor(viewModel: JournalViewModel) {
    val ui by viewModel.ui.collectAsStateWithLifecycle()
    val selected = CurrencyChoice.fromCode(ui.settings?.currencyCode ?: CurrencyChoice.systemDefault().code)
    val search = rememberTextFieldState()
    val searchBarState = rememberSearchBarState()
    val query = search.text.toString().trim()
    val choices = remember(query) {
        CurrencyChoice.allChoices().filter { choice ->
            query.isEmpty() || listOf(choice.code, choice.label, choice.symbol)
                .any { it.contains(query, ignoreCase = true) }
        }
    }
    val colors = MaterialTheme.colorScheme

    SectionTitle("Валюта новых циклов")
    MetaText("Суммы в текущем и старых циклах сохраняют валюту, в которой записаны.")
    ui.cycle?.let { cycle ->
        val current = CurrencyChoice.fromCode(cycle.currency)
        MetaText("Валюта текущего цикла: ${current.label} (${current.code})")
    }
    Surface(
        shape = CircleShape,
        color = colors.surfaceContainerHigh,
        modifier = Modifier.fillMaxWidth(),
    ) {
        SearchBarDefaults.InputField(
            textFieldState = search,
            searchBarState = searchBarState,
            onSearch = {},
            placeholder = { Text("Поиск валюты") },
            leadingIcon = { Icon(painterResource(Symbols.Search), contentDescription = null) },
            trailingIcon = if (query.isNotEmpty()) {
                {
                    IconButton(onClick = { search.clearText() }) {
                        Icon(painterResource(Symbols.Close), contentDescription = "Очистить поиск")
                    }
                }
            } else null,
            modifier = Modifier.fillMaxWidth(),
        )
    }
    LazyColumn(
        modifier = Modifier
            .fillMaxWidth()
            .height(360.dp)
            .selectableGroup(),
        verticalArrangement = Arrangement.spacedBy(ListItemDefaults.SegmentedGap),
    ) {
        itemsIndexed(choices, key = { _, item -> item.code }) { index, choice ->
            val active = choice.code == selected.code
            SegmentedListItem(
                selected = active,
                onClick = { viewModel.setCurrency(choice.code) },
                shapes = ListItemDefaults.segmentedShapes(index = index, count = choices.size),
                modifier = Modifier
                    .fillMaxWidth()
                    .semantics { role = Role.RadioButton },
                supportingContent = {
                    Text("${choice.code} · ${choice.symbol}")
                },
                trailingContent = {
                    if (active) {
                        Icon(
                            painterResource(Symbols.Check),
                            contentDescription = "Выбрано",
                        )
                    }
                },
                colors = ListItemDefaults.segmentedColors(
                    containerColor = colors.surfaceContainerLowest,
                    selectedContainerColor = colors.primaryContainer,
                    selectedContentColor = colors.onPrimaryContainer,
                    selectedSupportingContentColor = colors.onPrimaryContainer,
                    selectedTrailingContentColor = colors.onPrimaryContainer,
                ),
                content = {
                    Text(choice.label, style = MaterialTheme.typography.bodyLarge)
                },
            )
        }
    }
}
