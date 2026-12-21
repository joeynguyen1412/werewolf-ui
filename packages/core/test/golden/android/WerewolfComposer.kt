// Generated file, must not be edited by hand. Source: components/composer.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfBorder
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfRing
import dev.werewolfui.runtime.werewolfShadow

data class WerewolfComposerReply(
    val author: String,
    val text: String,
)

@Composable
fun WerewolfComposer(
    label: String,
    modifier: Modifier = Modifier,
    value: String? = null,
    defaultValue: String = "",
    onValueChange: ((String) -> Unit)? = null,
    onSubmit: ((String) -> Unit)? = null,
    placeholder: String = "",
    canSubmit: Boolean? = null,
    pending: Boolean = false,
    onStop: (() -> Unit)? = null,
    enabled: Boolean = true,
    maxRows: Int = 8,
    autoFocus: Boolean = false,
    actions: (@Composable () -> Unit)? = null,
    attachments: (@Composable () -> Unit)? = null,
    replyTo: WerewolfComposerReply? = null,
    onCancelReply: (() -> Unit)? = null,
    sendLabel: String = LocalWerewolfStrings.current.send,
    stopLabel: String = LocalWerewolfStrings.current.stop,
    replyingToLabel: String = LocalWerewolfStrings.current.replyingTo,
    cancelReplyLabel: String = LocalWerewolfStrings.current.cancelReply,
) {
    val t = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    val icons = LocalWerewolfIcons.current
    val reduced = rememberReduceMotion()
    val rootFontFamily = t.fontFamilySans
    var internalText by remember { mutableStateOf(defaultValue) }
    val currentText = value ?: internalText
    val isControlled = value != null
    val sendable = enabled && !pending && (canSubmit ?: currentText.isNotBlank())
    val stoppable = pending && onStop != null && enabled
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val focused by interactionSource.collectIsFocusedAsState()
    val fieldFocus = remember { FocusRequester() }
    LaunchedEffect(autoFocus, enabled) {
        if (autoFocus && enabled) fieldFocus.requestFocus()
    }
    val targetBorderColor = when {
        !enabled -> t.colorBorderStrong
        focused -> t.colorFocusRing
        hovered -> t.colorBorderControl
        else -> t.colorBorderStrong
    }
    val animatedBorderColor by animateColorAsState(
        targetValue = targetBorderColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = t.durationFastMs, easing = t.easeStandard.toCubicBezierEasing()),
        label = "composer-border",
    )
    val ringColor = if (focused && enabled) t.colorBorder else null
    val ringWidth = if (focused && enabled) t.outlineOffsetFocusRing + t.outlineWidthFocusRing else null
    val rootShadows = if (focused && enabled) t.shadowGlowAccent else null
    val rootFill = when {
        !enabled -> Color.Transparent
        focused -> t.colorBackgroundRaised
        else -> t.colorBackgroundWell
    }
    val inputColor = if (enabled) t.colorTextPrimary else t.colorTextDisabled
    val placeholderColor = if (enabled) t.colorTextSecondary else t.colorTextDisabled
    val rootShape = werewolfCornerShape(t.radiusContainer)
    fun send() {
        if (!sendable) return
        val textToSend = currentText
        onSubmit?.invoke(textToSend)
        if (!isControlled) internalText = ""
        fieldFocus.requestFocus()
    }
    val inputStyle = LocalWerewolfTextStyle.current.merge(
        TextStyle(
            color = inputColor,
            fontFamily = fonts.resolve(WerewolfFontRole.Sans),
            fontSize = t.fontSizeInput,
            lineHeight = t.bodyLeading,
        )
    )
    val placeholderStyle = LocalWerewolfTextStyle.current.merge(
        TextStyle(
            color = placeholderColor,
            fontFamily = fonts.resolve(WerewolfFontRole.Sans),
            fontSize = t.fontSizeInput,
            lineHeight = t.bodyLeading,
        )
    )
    val replyAuthorStyle = LocalWerewolfTextStyle.current.merge(
        TextStyle(
            color = t.colorTextSecondary,
            fontFamily = fonts.resolve(WerewolfFontRole.Sans),
            fontSize = t.fontSizeXs,
            fontWeight = werewolfFontWeight(t.fontWeightMedium),
        )
    )
    val replyTextStyle = LocalWerewolfTextStyle.current.merge(
        TextStyle(
            color = t.colorTextTertiary,
            fontFamily = fonts.resolve(WerewolfFontRole.Sans),
            fontSize = t.fontSizeXs,
        )
    )
    Column(
        modifier = modifier
            .fillMaxWidth()
            .werewolfShadow(rootShadows, rootShape)
            .background(rootFill, rootShape)
            .werewolfInsetShadow(rootShadows, rootShape, t.borderWidth)
            .werewolfBorder(t.borderWidth, animatedBorderColor, rootShape, dashed = !enabled)
            .werewolfRing(ringColor, ringWidth, rootShape)
            .hoverable(interactionSource = interactionSource, enabled = enabled)
            .clickable(interactionSource = remember { MutableInteractionSource() }, indication = null, enabled = enabled) { fieldFocus.requestFocus() }
            .werewolfHitArea()
            .padding(horizontal = t.spacingMd, vertical = t.spacingSm),
        verticalArrangement = Arrangement.spacedBy(t.spacingSm),
    ) {
        AnimatedVisibility(
            visible = replyTo != null,
            enter = if (reduced) EnterTransition.None else fadeIn(tween(durationMillis = t.durationFastMs, easing = t.easeEnter.toCubicBezierEasing())),
            exit = if (reduced) ExitTransition.None else fadeOut(tween(durationMillis = t.durationFastMs, easing = t.easeEnter.toCubicBezierEasing())),
        ) {
            if (replyTo != null) {
                Row(
                    modifier = Modifier.fillMaxWidth().height(IntrinsicSize.Min),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(t.spacingSm),
                ) {
                    Box(modifier = Modifier.width(t.borderWidth).fillMaxHeight().background(t.colorBorderStrong))
                    Image(
                        imageVector = icons.arrowBackUp,
                        contentDescription = null,
                        colorFilter = ColorFilter.tint(t.colorIconSecondary),
                        modifier = Modifier.size(t.sizeIconMd),
                    )
                    Column(modifier = Modifier.weight(1f)) {
                        BasicText(text = replyTo.author, style = replyAuthorStyle, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        BasicText(text = replyTo.text, style = replyTextStyle, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    if (onCancelReply != null) {
                        WerewolfButton(
                            onClick = onCancelReply,
                            iconOnly = true,
                            accessibilityLabel = cancelReplyLabel,
                            enabled = enabled,
                            size = WerewolfButtonSize.Sm,
                            variant = WerewolfButtonVariant.Ghost,
                        ) {
                            Image(
                                imageVector = icons.x,
                                contentDescription = null,
                                colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),
                                modifier = Modifier.size(t.sizeIconMd),
                            )
                        }
                    }
                }
            }
        }
        if (attachments != null) {
            Box(modifier = Modifier.fillMaxWidth()) { attachments() }
        }
        BasicTextField(
            value = currentText,
            onValueChange = { next -> if (!isControlled) internalText = next; onValueChange?.invoke(next) },
            modifier = Modifier
                .fillMaxWidth()
                .focusRequester(fieldFocus)
                .semantics { contentDescription = if (replyTo != null) "$label, $replyingToLabel ${replyTo.author}: ${replyTo.text}" else label },
            enabled = enabled,
            textStyle = inputStyle,
            cursorBrush = SolidColor(t.colorTextPrimary),
            singleLine = false,
            minLines = 1,
            maxLines = maxRows.coerceAtLeast(1),
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
            keyboardActions = KeyboardActions(onSend = { if (sendable) send() }),
            interactionSource = interactionSource,
            decorationBox = { inner ->
                Box {
                    if (currentText.isEmpty() && placeholder.isNotEmpty()) {
                        BasicText(text = placeholder, style = placeholderStyle)
                    }
                    inner()
                }
            },
        )
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(t.spacingSm),
        ) {
            if (actions != null) {
                Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(t.spacing2xs),
                ) { actions() }
            } else {
                Spacer(modifier = Modifier.weight(1f))
            }
            if (stoppable) {
                WerewolfButton(
                    onClick = { onStop?.invoke() },
                    iconOnly = true,
                    accessibilityLabel = stopLabel,
                    size = WerewolfButtonSize.Sm,
                    variant = WerewolfButtonVariant.Secondary,
                ) {
                    Image(
                        imageVector = icons.stop,
                        contentDescription = null,
                        colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),
                        modifier = Modifier.size(t.sizeIconMd),
                    )
                }
            } else {
                WerewolfButton(
                    onClick = { send() },
                    iconOnly = true,
                    accessibilityLabel = sendLabel,
                    enabled = sendable,
                    size = WerewolfButtonSize.Sm,
                    variant = WerewolfButtonVariant.Solid,
                ) {
                    Image(
                        imageVector = icons.send,
                        contentDescription = null,
                        colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),
                        modifier = Modifier.size(t.sizeIconMd),
                    )
                }
            }
        }
    }
}
