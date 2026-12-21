// Generated file, must not be edited by hand. Source: components/toast.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfToastVariant {
    Default,
    Success,
    Danger,
    Warning,
    Info,
}

@Composable
fun WerewolfToast(
    modifier: Modifier = Modifier,
    dismissible: Boolean = true,
    dismissLabel: String = LocalWerewolfStrings.current.dismiss,
    onDismiss: () -> Unit = {},
    variant: WerewolfToastVariant = WerewolfToastVariant.Default,
    action: (@Composable () -> Unit)? = null,
    description: (@Composable () -> Unit)? = null,
    icon: (@Composable () -> Unit)? = null,
    title: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    // werewolf:property=root.background-color
    val rootBackgroundColor = t.colorBackgroundRaised
    // werewolf:property=root.border-color
    val rootBorderColor = t.colorBorder
    // werewolf:property=root.border-radius
    val rootBorderRadius = t.radiusContainer
    // werewolf:property=root.border-width
    val rootBorderWidth = t.borderWidth
    // werewolf:property=root.box-shadow
    val rootBoxShadow = t.shadowMed
    // werewolf:property=root.color
    val rootColor = t.colorTextPrimary
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.gap
    val rootGap = t.spacingMd
    // werewolf:property=root.padding-block
    val rootPaddingBlock = t.spacingMd
    // werewolf:property=root.padding-inline
    val rootPaddingInline = t.spacingLg
    // werewolf:property=root.transition-duration
    val rootTransitionDuration = t.durationMediumMs
    // werewolf:property=root.transition-timing-function
    val rootTransitionTimingFunction = t.easeEnter
    // werewolf:property=icon.color
    val iconColor: Color? = when (variant) {
        // werewolf:variant=default
        WerewolfToastVariant.Default -> null
        // werewolf:variant=success
        WerewolfToastVariant.Success -> t.colorTextSuccess
        // werewolf:variant=danger
        WerewolfToastVariant.Danger -> t.colorTextDanger
        // werewolf:variant=warning
        WerewolfToastVariant.Warning -> t.colorTextWarning
        // werewolf:variant=info
        WerewolfToastVariant.Info -> t.colorTextInfo
    }
    // werewolf:property=content.gap
    val contentGap = t.spacingXs
    // werewolf:property=title.color
    val titleColor = t.colorTextPrimary
    // werewolf:property=title.font-size
    val titleFontSize = t.fontSizeSm
    // werewolf:property=title.font-weight
    val titleFontWeight = t.fontWeightMedium
    // werewolf:property=description.color
    val descriptionColor = t.colorTextSecondary
    // werewolf:property=description.font-size
    val descriptionFontSize = t.fontSizeSm
    // werewolf:property=close.border-radius
    val closeBorderRadius = t.radiusElement
    // werewolf:property=close.color
    val closeColor = t.colorIconSecondary
    // werewolf:property=close.transition-duration
    val closeTransitionDuration = t.durationFastMs
    // werewolf:property=close.transition-timing-function
    val closeTransitionTimingFunction = t.easeStandard
    // werewolf:property=closeIcon.color
    val closeIconColor = t.colorIconSecondary
    // werewolf:property=closeIcon.height
    val closeIconHeight = t.sizeIconMd
    // werewolf:property=closeIcon.width
    val closeIconWidth = t.sizeIconMd
    val rootShape = werewolfCornerShape(rootBorderRadius)
    val animatedRootBackgroundColor by animateColorAsState(
        targetValue = rootBackgroundColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "rootBackgroundColor",
    )
    val animatedRootColor by animateColorAsState(
        targetValue = rootColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "rootColor",
    )
    val animatedIconColor by animateColorAsState(
        targetValue = iconColor ?: Color.Transparent,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "iconColor",
    )
    val animatedTitleColor by animateColorAsState(
        targetValue = titleColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "titleColor",
    )
    val animatedDescriptionColor by animateColorAsState(
        targetValue = descriptionColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "descriptionColor",
    )
    val animatedCloseColor by animateColorAsState(
        targetValue = closeColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "closeColor",
    )
    val animatedCloseIconColor by animateColorAsState(
        targetValue = closeIconColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "closeIconColor",
    )
    val rootTextStyle = LocalWerewolfTextStyle.current.copy(
        fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) {     t.fontFamilySans -> WerewolfFontRole.Sans     else -> WerewolfFontRole.Mono }),
    )
    CompositionLocalProvider(
        LocalWerewolfContentColor provides animatedRootColor,
        LocalWerewolfTextStyle provides rootTextStyle,
    ) {
        Row(
            modifier = modifier
                .werewolfShadow(rootBoxShadow, rootShape)
                .background(animatedRootBackgroundColor, rootShape)
                .werewolfInsetShadow(rootBoxShadow, rootShape, rootBorderWidth)
                .border(rootBorderWidth, rootBorderColor, rootShape)
                .padding(start = rootPaddingInline, end = rootPaddingInline)
                .padding(top = rootPaddingBlock, bottom = rootPaddingBlock),
            horizontalArrangement = Arrangement.spacedBy(rootGap, Alignment.CenterHorizontally),
            verticalAlignment = if (description != null) Alignment.Top else Alignment.CenterVertically,
        ) {
            if (icon != null) {
                Box(
                    modifier = Modifier
                        .clearAndSetSemantics {},
                ) {
                    CompositionLocalProvider(LocalWerewolfContentColor provides animatedIconColor) {
                        icon()
                    }
                }
            }
            Box(Modifier.weight(1f)) {
                Column(
                    verticalArrangement = Arrangement.spacedBy(contentGap, Alignment.CenterVertically),
                    horizontalAlignment = Alignment.Start,
                ) {
                    CompositionLocalProvider(
                        LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = animatedTitleColor, fontSize = titleFontSize, fontWeight = werewolfFontWeight(titleFontWeight)),
                        LocalWerewolfContentColor provides animatedTitleColor,
                    ) {
                        title()
                    }
                    if (description != null) {
                        CompositionLocalProvider(
                            LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = animatedDescriptionColor, fontSize = descriptionFontSize),
                            LocalWerewolfContentColor provides animatedDescriptionColor,
                        ) {
                            description?.invoke()
                        }
                    }
                    if (action != null) {
                        action?.invoke()
                    }
                }
            }
            if (dismissible) {
                Box(
                    modifier = Modifier
                        .semantics { contentDescription = dismissLabel }
                        .clickable(role = Role.Button, onClick = onDismiss)
                        .werewolfHitArea(),
                    contentAlignment = Alignment.Center,
                ) {
                    Image(
                        imageVector = LocalWerewolfIcons.current.x,
                        contentDescription = null,
                        colorFilter = ColorFilter.tint(animatedCloseIconColor),
                        modifier = Modifier.size(width = closeIconWidth, height = closeIconHeight),
                    )
                }
            }
        }
    }
}
