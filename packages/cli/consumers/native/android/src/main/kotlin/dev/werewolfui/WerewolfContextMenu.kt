// Generated file, must not be edited by hand. Source: components/context-menu.spec.json (werewolf-ui 0.1.0-beta.6).
package dev.werewolfui

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.werewolfui.runtime.WerewolfContextMenuHost
import dev.werewolfui.runtime.WerewolfMenuSection

@Composable
fun WerewolfContextMenu(
    sections: List<WerewolfMenuSection>,
    modifier: Modifier = Modifier,
    onOpenChange: ((Boolean) -> Unit)? = null,
    disabled: Boolean = false,
    haptics: Boolean = true,
    content: @Composable () -> Unit,
) {
    WerewolfContextMenuHost(
        sections = sections,
        modifier = modifier,
        onOpenChange = onOpenChange,
        disabled = disabled,
        haptics = haptics,
        content = content,
    )
}
