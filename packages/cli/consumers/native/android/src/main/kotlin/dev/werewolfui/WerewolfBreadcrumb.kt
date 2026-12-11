// Generated file, must not be edited by hand. Source: components/breadcrumb.spec.json (werewolf-ui 0.1.0-beta.9).
package dev.werewolfui

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.WerewolfBreadcrumbControl
import dev.werewolfui.runtime.WerewolfBreadcrumbItem

@Composable
fun WerewolfBreadcrumb(
    items: List<WerewolfBreadcrumbItem>,
    modifier: Modifier = Modifier,
    label: String = LocalWerewolfStrings.current.breadcrumb,
    maxItems: Int? = null,
) {
    WerewolfBreadcrumbControl(
        items = items,
        label = label,
        maxItems = maxItems,
        modifier = modifier,
    )
}
