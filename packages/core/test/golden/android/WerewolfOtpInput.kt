// Generated file, must not be edited by hand. Source: components/otp-input.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.werewolfBorder
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfInvalid
import dev.werewolfui.runtime.werewolfRing
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfOtpInputPattern {
    Numeric,
    Alphanumeric,
}

enum class WerewolfOtpInputSize {
    Md,
    Lg,
    Xl,
}

enum class WerewolfOtpInputVariant {
    Joined,
    Split,
}

@Composable
fun WerewolfOtpInput(
    value: String,
    onValueChange: (String) -> Unit,
    onComplete: ((String) -> Unit)? = null,
    modifier: Modifier = Modifier,
    length: Int = 6,
    enabled: Boolean = true,
    invalid: Boolean = false,
    pattern: WerewolfOtpInputPattern = WerewolfOtpInputPattern.Numeric,
    size: WerewolfOtpInputSize = WerewolfOtpInputSize.Lg,
    variant: WerewolfOtpInputVariant = WerewolfOtpInputVariant.Joined,
) {
    val t = LocalWerewolf.current
    val codeLabel = LocalWerewolfStrings.current.verificationCode
    val interactionSource = remember { MutableInteractionSource() }
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=root.gap
    val rootGap: Dp = when (size) {
        // werewolf:size=md
        WerewolfOtpInputSize.Md -> t.spacingSm
        // werewolf:size=lg
        WerewolfOtpInputSize.Lg -> t.spacingSm
        // werewolf:size=xl
        WerewolfOtpInputSize.Xl -> t.spacingMd
    }
    // werewolf:property=group.border-radius
    val groupBorderRadius = t.radiusElement
    // werewolf:property=slot.background-color
    val slotBackgroundColor: Color? = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run null
        }
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorBackgroundRaised
        }
        // werewolf:state=default
        t.colorBackgroundWell
    }
    // werewolf:property=slot.border-color
    val slotBorderColor: Color = run {
        // werewolf:state=invalid
        if (invalid) {
            return@run t.colorBorderDanger
        }
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorFocusRing
        }
        // werewolf:state=default
        t.colorBorderStrong
    }
    // werewolf:property=slot.border-radius
    val slotBorderRadius = t.radiusElement
    // werewolf:property=slot.border-width
    val slotBorderWidth = t.borderWidth
    // werewolf:property=slot.box-shadow
    val slotBoxShadow: List<WerewolfShadowLayer>? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.shadowGlowAccent
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=slot.color
    val slotColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=default
        t.colorTextPrimary
    }
    // werewolf:property=slot.font-family
    val slotFontFamily = t.fontFamilySans
    // werewolf:property=slot.font-size
    val slotFontSize = t.fontSizeInput
    // werewolf:property=slot.height
    val slotHeight: Dp = when (size) {
        // werewolf:size=md
        WerewolfOtpInputSize.Md -> t.sizeElementMd
        // werewolf:size=lg
        WerewolfOtpInputSize.Lg -> t.sizeElementLg
        // werewolf:size=xl
        WerewolfOtpInputSize.Xl -> t.sizeElementXl
    }
    // werewolf:property=slot.ring-color
    val slotRingColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorBorder
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=slot.ring-width
    val slotRingWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing + t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=slot.transition-duration
    val slotTransitionDuration = t.durationFastMs
    // werewolf:property=slot.transition-timing-function
    val slotTransitionTimingFunction = t.easeStandard
    // werewolf:property=slot.width
    val slotWidth: Dp = when (size) {
        // werewolf:size=md
        WerewolfOtpInputSize.Md -> t.sizeElementMd
        // werewolf:size=lg
        WerewolfOtpInputSize.Lg -> t.sizeElementLg
        // werewolf:size=xl
        WerewolfOtpInputSize.Xl -> t.sizeElementXl
    }
    // werewolf:property=caret.background-color
    val caretBackgroundColor = t.colorAccentHot
    // werewolf:property=caret.border-radius
    val caretBorderRadius = t.radiusInner
    // werewolf:property=caret.box-shadow
    val caretBoxShadow = t.shadowGlowAccent
    // werewolf:property=separator.border-color
    val separatorBorderColor = t.colorBorderStrong
    // werewolf:property=separator.border-top-width
    val separatorBorderTopWidth = t.borderWidth
    // werewolf:property=input.font-family
    val inputFontFamily = t.fontFamilySans
    // werewolf:property=input.font-size
    val inputFontSize = t.fontSizeInput
    val slotShape = werewolfCornerShape(slotBorderRadius)
    val caretShape = werewolfCornerShape(caretBorderRadius)
    fun filterCode(raw: String): String = (if (pattern == WerewolfOtpInputPattern.Numeric) raw.filter { it.isDigit() } else raw.filter { it.isLetterOrDigit() }).take(length.coerceAtLeast(0))
    val current = filterCode(value)
    val count = length.coerceAtLeast(0)
    val activeIndex = if (focusVisible && count > 0) current.length.coerceAtMost(count - 1) else -1
    val caretIndex = if (focusVisible && current.length < count) current.length else -1
    val splitAt = (count + 1) shr 1
    val ranges = if (variant == WerewolfOtpInputVariant.Split && count > 1) listOf(0 until splitAt, splitAt until count) else listOf(0 until count)
    Box(modifier = modifier.werewolfHitArea(), contentAlignment = Alignment.Center) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(rootGap),
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.clearAndSetSemantics {},
        ) {
            ranges.forEachIndexed { groupIndex, range ->
                if (groupIndex > 0) {
                    Box(modifier = Modifier.width(rootGap).height(separatorBorderTopWidth).background(separatorBorderColor))
                }
                Row(
                    horizontalArrangement = Arrangement.spacedBy(-slotBorderWidth),
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier,
                ) {
                    for (index in range) {
                        val isFirst = index == range.first
                        val isLast = index == range.last
                        val isActive = focusVisible && index == activeIndex
                        val cellShape = werewolfCornerShape(topStart = if (isFirst) slotBorderRadius else 0.dp, topEnd = if (isLast) slotBorderRadius else 0.dp, bottomEnd = if (isLast) slotBorderRadius else 0.dp, bottomStart = if (isFirst) slotBorderRadius else 0.dp)
                        val borderPaint = if (isActive || !enabled || invalid) slotBorderColor else t.colorBorderStrong
                        Box(
                            modifier = Modifier
                                .zIndex(if (isActive) 1f else 0f)
                                .defaultMinSize(minWidth = slotWidth, minHeight = slotHeight)
                                .werewolfRing(if (isActive) slotRingColor else null, slotRingWidth, cellShape)
                                .background(if (enabled) (slotBackgroundColor ?: Color.Transparent) else Color.Transparent, cellShape)
                                .werewolfBorder(slotBorderWidth, borderPaint, cellShape, dashed = !enabled),
                            contentAlignment = Alignment.Center,
                        ) {
                            if (index < current.length) {
                                BasicText(
                                    text = current[index].toString(),
                                    style = TextStyle(
                                        color = slotColor,
                                        fontSize = slotFontSize,
                                        fontFamily = LocalWerewolfFonts.current.resolve(when (slotFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }),
                                        fontFeatureSettings = "tnum",
                                    ),
                                )
                            } else if (index == caretIndex) {
                                Box(modifier = Modifier.width(slotBorderWidth + slotBorderWidth).height(slotHeight / (1 + 1)).background(caretBackgroundColor, RoundedCornerShape(caretBorderRadius)))
                            }
                        }
                    }
                }
            }
        }
        BasicTextField(
            value = current,
            onValueChange = { raw ->
                val next = filterCode(raw)
                if (next != current) {
                    onValueChange(next)
                    if (next.length == count && current.length < count) onComplete?.invoke(next)
                }
            },
            modifier = Modifier
                .werewolfInvalid(invalid)
                .matchParentSize()
                .semantics { contentType = ContentType.SmsOtpCode; contentDescription = codeLabel },
            enabled = enabled,
            singleLine = true,
            cursorBrush = SolidColor(Color.Transparent),
            textStyle = TextStyle(
                color = Color.Transparent,
                fontSize = inputFontSize,
                fontFamily = LocalWerewolfFonts.current.resolve(when (inputFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }),
            ),
            keyboardOptions = KeyboardOptions(keyboardType = if (pattern == WerewolfOtpInputPattern.Numeric) KeyboardType.Number else KeyboardType.Ascii),
            interactionSource = interactionSource,
        )
    }
}
