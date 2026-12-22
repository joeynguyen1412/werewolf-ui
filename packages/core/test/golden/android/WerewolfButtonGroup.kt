// Generated file, must not be edited by hand. Source: components/button-group.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfButtonGroup
import dev.werewolfui.runtime.LocalWerewolfFooter
import dev.werewolfui.runtime.WerewolfButtonGroupContainer
import dev.werewolfui.runtime.WerewolfButtonGroupContext
import dev.werewolfui.runtime.WerewolfButtonGroupFocus
import dev.werewolfui.runtime.WerewolfGroupButtonSize
import dev.werewolfui.runtime.WerewolfGroupButtonVariant
import dev.werewolfui.runtime.werewolfButtonGroupFinish
import dev.werewolfui.runtime.werewolfButtonGroupFocusRing
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfButtonGroupOrientation {
    Horizontal,
    Vertical,
}

enum class WerewolfButtonGroupSize {
    Sm,
    Md,
    Lg,
    Xl,
}

enum class WerewolfButtonGroupVariant {
    Secondary,
    Solid,
    Soft,
    Ghost,
    Destructive,
    DestructiveSoft,
}

private fun WerewolfButtonGroupSize.toGroupSize(): WerewolfGroupButtonSize = when (this) {
    WerewolfButtonGroupSize.Sm -> WerewolfGroupButtonSize.Sm
    WerewolfButtonGroupSize.Md -> WerewolfGroupButtonSize.Md
    WerewolfButtonGroupSize.Lg -> WerewolfGroupButtonSize.Lg
    WerewolfButtonGroupSize.Xl -> WerewolfGroupButtonSize.Xl
}

private fun WerewolfButtonGroupVariant.toGroupVariant(): WerewolfGroupButtonVariant = when (this) {
    WerewolfButtonGroupVariant.Secondary -> WerewolfGroupButtonVariant.Secondary
    WerewolfButtonGroupVariant.Solid -> WerewolfGroupButtonVariant.Solid
    WerewolfButtonGroupVariant.Soft -> WerewolfGroupButtonVariant.Soft
    WerewolfButtonGroupVariant.Ghost -> WerewolfGroupButtonVariant.Ghost
    WerewolfButtonGroupVariant.Destructive -> WerewolfGroupButtonVariant.Destructive
    WerewolfButtonGroupVariant.DestructiveSoft -> WerewolfGroupButtonVariant.DestructiveSoft
}

@Composable
fun WerewolfButtonGroup(
    modifier: Modifier = Modifier,
    attached: Boolean = true,
    fullWidth: Boolean = false,
    orientation: WerewolfButtonGroupOrientation = WerewolfButtonGroupOrientation.Horizontal,
    size: WerewolfButtonGroupSize = WerewolfButtonGroupSize.Lg,
    variant: WerewolfButtonGroupVariant = WerewolfButtonGroupVariant.Secondary,
    children: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.border-radius
    val rootBorderRadius = t.radiusElement
    // werewolf:property=root.box-shadow
    val rootBoxShadow: List<WerewolfShadowLayer>? = when (variant) {
        // werewolf:variant=secondary
        WerewolfButtonGroupVariant.Secondary -> t.shadowSeat
        // werewolf:variant=solid
        WerewolfButtonGroupVariant.Solid -> t.shadowLow
        // werewolf:variant=soft
        WerewolfButtonGroupVariant.Soft -> null
        // werewolf:variant=ghost
        WerewolfButtonGroupVariant.Ghost -> null
        // werewolf:variant=destructive
        WerewolfButtonGroupVariant.Destructive -> null
        // werewolf:variant=destructive-soft
        WerewolfButtonGroupVariant.DestructiveSoft -> null
    }
    // werewolf:property=row.gap
    val rowGap = t.spacingSm
    // werewolf:property=column.gap
    val columnGap = t.spacingSm
    val rootShape = werewolfCornerShape(rootBorderRadius)
    val isVertical = orientation == WerewolfButtonGroupOrientation.Vertical
    val groupSpacing = if (isVertical) columnGap else rowGap
    val focus = remember { WerewolfButtonGroupFocus() }
    val context = WerewolfButtonGroupContext(
        attached = attached,
        isVertical = isVertical,
        fillsWidth = fullWidth || (isVertical && LocalWerewolfFooter.current),
        size = size.toGroupSize(),
        variant = variant.toGroupVariant(),
        focus = focus,
    )
    val groupModifier = if (attached) {
        modifier.werewolfShadow(rootBoxShadow, rootShape).werewolfButtonGroupFocusRing(focus, rootBorderRadius).clip(rootShape).werewolfButtonGroupFinish(rootBoxShadow, rootShape, context.variant)
    } else {
        modifier
    }
    CompositionLocalProvider(LocalWerewolfButtonGroup provides context) {
        WerewolfButtonGroupContainer(
            attached = attached,
            isVertical = isVertical,
            fullWidth = context.fillsWidth,
            spacing = groupSpacing,
            showSeam = attached && (variant == WerewolfButtonGroupVariant.Secondary || variant == WerewolfButtonGroupVariant.DestructiveSoft),
            variant = context.variant,
            modifier = groupModifier,
            content = children,
        )
    }
}

@Composable
fun WerewolfButtonGroupSeparator(modifier: Modifier = Modifier) {
    val t = LocalWerewolf.current
    // werewolf:property=separator.border-color
    val separatorBorderColor = t.colorBorderStrong
    // werewolf:property=separator.border-inline-start-width
    val separatorBorderInlineStartWidth = t.borderWidth
    val group = LocalWerewolfButtonGroup.current
    val isVertical = group?.isVertical == true
    Box(
        modifier = modifier
            .then(if (isVertical) Modifier.fillMaxWidth().height(separatorBorderInlineStartWidth) else Modifier.width(separatorBorderInlineStartWidth).fillMaxHeight())
            .background(separatorBorderColor),
    )
}
