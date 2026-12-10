// Generated file, must not be edited by hand. Source: components/sortable-list.spec.json (werewolf-ui 0.1.0-beta.8).
package dev.werewolfui

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.werewolfui.runtime.WerewolfSortableItem
import dev.werewolfui.runtime.WerewolfSortableListControl
import dev.werewolfui.runtime.WerewolfSortableListStyleSize
import dev.werewolfui.runtime.werewolfHitArea

enum class WerewolfSortableListSize { Sm, Md }

@Composable
fun WerewolfSortableList(
    label: String,
    items: List<WerewolfSortableItem>,
    modifier: Modifier = Modifier,
    value: List<String>? = null,
    defaultValue: List<String>? = null,
    onValueChange: ((List<String>) -> Unit)? = null,
    size: WerewolfSortableListSize = WerewolfSortableListSize.Md,
    disabled: Boolean = false,
) {
    WerewolfSortableListControl(
        items = items,
        value = value,
        defaultValue = defaultValue,
        onValueChange = onValueChange,
        size = if (size == WerewolfSortableListSize.Sm) WerewolfSortableListStyleSize.Sm else WerewolfSortableListStyleSize.Md,
        disabled = disabled,
        label = label,
        modifier = modifier.werewolfHitArea(),
    )
}
