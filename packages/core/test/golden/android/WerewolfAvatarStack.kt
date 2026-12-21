// Generated file, must not be edited by hand. Source: components/avatar-stack.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.times
import androidx.compose.ui.zIndex
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.werewolfFocusRing
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfPressScale

enum class WerewolfAvatarStackSize {
    Sm,
    Md,
    Lg,
}

@Composable
fun WerewolfAvatarStack(
    count: Int,
    modifier: Modifier = Modifier,
    label: String = "",
    max: Int = 3,
    onClick: (() -> Unit)? = null,
    size: WerewolfAvatarStackSize = WerewolfAvatarStackSize.Md,
    avatar: @Composable (Int) -> Unit,
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.gap
    val rootGap: Dp = when (size) {
        // werewolf:size=sm
        WerewolfAvatarStackSize.Sm -> (-t.spacingXs) - 2 * t.spacing2xs
        // werewolf:size=md
        WerewolfAvatarStackSize.Md -> (-t.spacingSm) - 2 * t.spacing2xs
        // werewolf:size=lg
        WerewolfAvatarStackSize.Lg -> (-t.spacingSm) - 2 * t.spacing2xs
    }
    // werewolf:property=ring.background-color
    val ringBackgroundColor = t.colorBackgroundPage
    // werewolf:property=ring.border-radius
    val ringBorderRadius = t.radiusFull
    // werewolf:property=ring.padding
    val ringPadding = t.spacing2xs
    // werewolf:property=more.background-color
    val moreBackgroundColor = t.colorBackgroundGray
    // werewolf:property=more.border-radius
    val moreBorderRadius = t.radiusFull
    // werewolf:property=more.color
    val moreColor = t.colorTextGray
    // werewolf:property=more.font-family
    val moreFontFamily = t.fontFamilySans
    // werewolf:property=more.font-size
    val moreFontSize: TextUnit = when (size) {
        // werewolf:size=sm
        WerewolfAvatarStackSize.Sm -> t.fontSizeXs
        // werewolf:size=md
        WerewolfAvatarStackSize.Md -> t.fontSizeSm
        // werewolf:size=lg
        WerewolfAvatarStackSize.Lg -> t.fontSizeMd
    }
    // werewolf:property=more.font-weight
    val moreFontWeight = t.fontWeightMedium
    // werewolf:property=more.height
    val moreHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfAvatarStackSize.Sm -> t.spacingXl
        // werewolf:size=md
        WerewolfAvatarStackSize.Md -> t.spacing2xl
        // werewolf:size=lg
        WerewolfAvatarStackSize.Lg -> t.spacing2xl + t.spacingSm
    }
    // werewolf:property=more.width
    val moreWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfAvatarStackSize.Sm -> t.spacingXl
        // werewolf:size=md
        WerewolfAvatarStackSize.Md -> t.spacing2xl
        // werewolf:size=lg
        WerewolfAvatarStackSize.Lg -> t.spacing2xl + t.spacingSm
    }
    val ringShape = CircleShape
    val moreShape = CircleShape
    val shownCount = maxOf(0, minOf(maxOf(1, max), count))
    val overflow = maxOf(0, count - shownCount)
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    val stackModifier = if (onClick != null) {
        modifier
            .let { base ->
                if (label.isNotEmpty()) base.clearAndSetSemantics {
                    role = Role.Button
                    contentDescription = label
                } else base.semantics(mergeDescendants = true) {}
            }
            .clickable(interactionSource = interactionSource, indication = null, role = Role.Button, onClick = onClick)
            .werewolfHitArea()
            .werewolfFocusRing(focusVisible, CircleShape)
            .werewolfPressScale(pressed)
    } else {
        modifier.clearAndSetSemantics {
            if (label.isEmpty()) hideFromAccessibility() else {
                contentDescription = label
                role = Role.Image
            }
        }
    }
    Row(
        modifier = stackModifier,
        horizontalArrangement = Arrangement.spacedBy(rootGap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        repeat(shownCount) { index ->
            Box(
                modifier = Modifier
                    .zIndex((shownCount - index).toFloat())
                    .background(ringBackgroundColor, ringShape)
                    .padding(ringPadding),
                contentAlignment = Alignment.Center,
            ) {
                avatar(index)
            }
        }
        if (overflow > 0) {
            Box(
                modifier = Modifier
                    .background(ringBackgroundColor, ringShape)
                    .padding(ringPadding),
                contentAlignment = Alignment.Center,
            ) {
                Box(
                    modifier = Modifier
                        .clip(moreShape)
                        .width(moreWidth)
                        .height(moreHeight)
                        .background(moreBackgroundColor, moreShape),
                    contentAlignment = Alignment.Center,
                ) {
                    BasicText(
                        text = "+$overflow",
                        maxLines = 1,
                        style = LocalWerewolfTextStyle.current.copy(
                            fontFeatureSettings = "tnum",
                            color = moreColor,
                            fontFamily = LocalWerewolfFonts.current.resolve(
                                when (moreFontFamily) {
                                    t.fontFamilySans -> WerewolfFontRole.Sans
                                    else -> WerewolfFontRole.Mono
                                },
                            ),
                            fontSize = moreFontSize,
                            fontWeight = werewolfFontWeight(moreFontWeight),
                        ),
                    )
                }
            }
        }
    }
}
