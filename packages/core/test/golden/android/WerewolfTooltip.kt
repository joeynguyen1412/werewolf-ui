// Generated file, must not be edited by hand. Source: components/tooltip.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.WerewolfOverlayAlign
import dev.werewolfui.runtime.WerewolfOverlaySide
import dev.werewolfui.runtime.WerewolfTip
import dev.werewolfui.runtime.WerewolfTooltipLabel
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfShadow

@Composable
fun WerewolfTooltip(
    content: String,
    modifier: Modifier = Modifier,
    side: WerewolfOverlaySide = WerewolfOverlaySide.Top,
    align: WerewolfOverlayAlign = WerewolfOverlayAlign.Center,
    disabled: Boolean = false,
    open: Boolean? = null,
    onOpenChange: ((Boolean) -> Unit)? = null,
    trigger: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.background-color
    val rootBackgroundColor = t.colorBackgroundInverse
    // werewolf:property=root.color
    val rootColor = t.colorTextInverse
    // werewolf:property=root.border-width
    val rootBorderWidth = t.borderWidth
    // werewolf:property=root.border-radius
    val rootBorderRadius = t.radiusElement
    // werewolf:property=root.box-shadow
    val rootBoxShadow = t.shadowMed
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.font-size
    val rootFontSize = t.fontSizeSm
    // werewolf:property=root.padding-inline
    val rootPaddingInline = t.spacingSm
    // werewolf:property=root.padding-block
    val rootPaddingBlock = t.spacingXs
    WerewolfTip(
        content = content,
        modifier = modifier,
        side = side,
        align = align,
        disabled = disabled,
        open = open,
        onOpenChange = onOpenChange,
        bubble = {
            val shape = werewolfCornerShape(rootBorderRadius)
            Box(
                modifier = Modifier
                    .werewolfShadow(rootBoxShadow, shape)
                    .clip(shape)
                    .background(rootBackgroundColor)
                    .werewolfInsetShadow(rootBoxShadow, shape, rootBorderWidth)
                    .border(rootBorderWidth, Color.Transparent, shape)
                    .padding(horizontal = rootPaddingInline, vertical = rootPaddingBlock),
            ) {
                WerewolfTooltipLabel(
                    text = content,
                    color = rootColor,
                    fontFamily = rootFontFamily,
                    fontSize = rootFontSize,
                )
            }
        },
        trigger = trigger,
    )
}
