// Generated file, must not be edited by hand. Source: components/dropdown-menu.spec.json (werewolf-ui 0.1.0-beta.7).
package dev.werewolfui

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.werewolfui.runtime.WerewolfMenuSection
import dev.werewolfui.runtime.WerewolfMenuTrigger
import dev.werewolfui.runtime.WerewolfOverlayAlign
import dev.werewolfui.runtime.WerewolfOverlaySide

@Composable
fun WerewolfDropdownMenu(
    sections: List<WerewolfMenuSection>,
    modifier: Modifier = Modifier,
    open: Boolean? = null,
    onOpenChange: ((Boolean) -> Unit)? = null,
    side: WerewolfOverlaySide = WerewolfOverlaySide.Bottom,
    align: WerewolfOverlayAlign = WerewolfOverlayAlign.Start,
    trigger: @Composable () -> Unit,
) {
    WerewolfMenuTrigger(
        sections = sections,
        modifier = modifier,
        open = open,
        onOpenChange = onOpenChange,
        side = side,
        align = align,
        trigger = trigger,
    )
}
