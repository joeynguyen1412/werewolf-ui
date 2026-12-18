// Generated file, must not be edited by hand. Source: components/input.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.WerewolfSpinnerArc
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfBorder
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfInvalid
import dev.werewolfui.runtime.werewolfRing
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.runtime.werewolfVerticalControlPadding
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfContentType {
    None,
    Name,
    Email,
    Username,
    Password,
    NewPassword,
    OneTimeCode,
    Phone,
    Url,
}

enum class WerewolfKeyboard {
    Default,
    Email,
    Number,
    Phone,
    Url,
}

enum class WerewolfReturnKey {
    Default,
    Next,
    Go,
    Done,
    Search,
    Send,
}

enum class WerewolfInputSize {
    Sm,
    Md,
    Lg,
    Xl,
}

@Composable
fun WerewolfInput(
    onValueChange: (String) -> Unit,
    placeholder: String,
    value: String,
    modifier: Modifier = Modifier,
    clearable: Boolean = false,
    clearLabel: String = LocalWerewolfStrings.current.clear,
    contentType: WerewolfContentType = WerewolfContentType.None,
    enabled: Boolean = true,
    invalid: Boolean = false,
    keyboard: WerewolfKeyboard = WerewolfKeyboard.Default,
    loading: Boolean = false,
    loadingLabel: String = LocalWerewolfStrings.current.loading,
    onClear: () -> Unit = {},
    onSubmit: () -> Unit = {},
    readOnly: Boolean = false,
    returnKey: WerewolfReturnKey = WerewolfReturnKey.Default,
    secure: Boolean = false,
    showPasswordLabel: String = LocalWerewolfStrings.current.showPassword,
    showPasswordToggle: Boolean = false,
    size: WerewolfInputSize = WerewolfInputSize.Md,
    leadingIcon: (@Composable () -> Unit)? = null,
    leadingText: (@Composable () -> Unit)? = null,
    trailingIcon: (@Composable () -> Unit)? = null,
    trailingText: (@Composable () -> Unit)? = null,
) {
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    var passwordShown by remember { mutableStateOf(false) }
    val pressedLabel = LocalWerewolfStrings.current.pressed
    val fieldFocus = remember { FocusRequester() }
    // werewolf:property=group.background-color
    val groupBackgroundColor: Color? = run {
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
    // werewolf:property=group.border-color
    val groupBorderColor: Color = run {
        // werewolf:state=invalid
        if (invalid) {
            return@run t.colorBorderDanger
        }
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorFocusRing
        }
        // werewolf:state=hover
        if (hovered) {
            return@run t.colorBorderControl
        }
        // werewolf:state=default
        t.colorBorderStrong
    }
    // werewolf:property=group.border-radius
    val groupBorderRadius = t.radiusElement
    // werewolf:property=group.border-width
    val groupBorderWidth = t.borderWidth
    // werewolf:property=group.box-shadow
    val groupBoxShadow: List<WerewolfShadowLayer>? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.shadowGlowAccent
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=group.color
    val groupColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=default
        t.colorTextPrimary
    }
    // werewolf:property=group.font-family
    val groupFontFamily = t.fontFamilySans
    // werewolf:property=group.font-size
    val groupFontSize = t.fontSizeInput
    // werewolf:property=group.gap
    val groupGap: Dp = when (size) {
        // werewolf:size=sm
        WerewolfInputSize.Sm -> t.spacingXs
        // werewolf:size=md
        WerewolfInputSize.Md -> t.spacingSm
        // werewolf:size=lg
        WerewolfInputSize.Lg -> t.spacingSm
        // werewolf:size=xl
        WerewolfInputSize.Xl -> t.spacingSm
    }
    // werewolf:property=group.height
    val groupHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfInputSize.Sm -> t.sizeElementSm
        // werewolf:size=md
        WerewolfInputSize.Md -> t.sizeElementMd
        // werewolf:size=lg
        WerewolfInputSize.Lg -> t.sizeElementLg
        // werewolf:size=xl
        WerewolfInputSize.Xl -> t.sizeElementXl
    }
    // werewolf:property=group.padding-inline
    val groupPaddingInline: Dp = when (size) {
        // werewolf:size=sm
        WerewolfInputSize.Sm -> t.spacingMd
        // werewolf:size=md
        WerewolfInputSize.Md -> t.spacingMd
        // werewolf:size=lg
        WerewolfInputSize.Lg -> t.spacingMd
        // werewolf:size=xl
        WerewolfInputSize.Xl -> t.spacingLg
    }
    // werewolf:property=group.ring-color
    val groupRingColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorBorder
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=group.ring-width
    val groupRingWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing + t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=group.transition-duration
    val groupTransitionDuration = t.durationFastMs
    // werewolf:property=group.transition-timing-function
    val groupTransitionTimingFunction = t.easeStandard
    // werewolf:property=addon.background-color
    val addonBackgroundColor: Color? = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run null
        }
        // werewolf:state=default
        t.colorBackgroundSunken
    }
    // werewolf:property=addon.border-color
    val addonBorderColor = t.colorBorder
    // werewolf:property=addon.border-inline-end-width
    val addonBorderInlineEndWidth = t.borderWidth
    // werewolf:property=addon.border-inline-start-width
    val addonBorderInlineStartWidth = t.borderWidth
    // werewolf:property=addon.color
    val addonColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=default
        t.colorTextSecondary
    }
    // werewolf:property=addon.font-family
    val addonFontFamily = t.fontFamilySans
    // werewolf:property=addon.font-size
    val addonFontSize = t.fontSizeInput
    // werewolf:property=addon.padding-inline
    val addonPaddingInline: Dp = when (size) {
        // werewolf:size=sm
        WerewolfInputSize.Sm -> t.spacingSm
        // werewolf:size=md
        WerewolfInputSize.Md -> t.spacingSm
        // werewolf:size=lg
        WerewolfInputSize.Lg -> t.spacingMd
        // werewolf:size=xl
        WerewolfInputSize.Xl -> t.spacingLg
    }
    // werewolf:property=groupIcon.color
    val groupIconColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorIconSecondary
    }
    // werewolf:property=groupIcon.height
    val groupIconHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfInputSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfInputSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfInputSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfInputSize.Xl -> t.sizeIconLg
    }
    // werewolf:property=groupIcon.width
    val groupIconWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfInputSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfInputSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfInputSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfInputSize.Xl -> t.sizeIconLg
    }
    // werewolf:property=root.background-color
    val rootBackgroundColor: Color? = run {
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
    // werewolf:property=root.border-color
    val rootBorderColor: Color = run {
        // werewolf:state=invalid
        if (invalid) {
            return@run t.colorBorderDanger
        }
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorFocusRing
        }
        // werewolf:state=hover
        if (hovered) {
            return@run t.colorBorderControl
        }
        // werewolf:state=default
        t.colorBorderStrong
    }
    // werewolf:property=root.border-radius
    val rootBorderRadius = t.radiusElement
    // werewolf:property=root.border-width
    val rootBorderWidth = t.borderWidth
    // werewolf:property=root.box-shadow
    val rootBoxShadow: List<WerewolfShadowLayer>? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.shadowGlowAccent
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.color
    val rootColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=default
        t.colorTextPrimary
    }
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.font-size
    val rootFontSize = t.fontSizeInput
    // werewolf:property=root.height
    val rootHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfInputSize.Sm -> t.sizeElementSm
        // werewolf:size=md
        WerewolfInputSize.Md -> t.sizeElementMd
        // werewolf:size=lg
        WerewolfInputSize.Lg -> t.sizeElementLg
        // werewolf:size=xl
        WerewolfInputSize.Xl -> t.sizeElementXl
    }
    // werewolf:property=root.padding-inline
    val rootPaddingInline: Dp = when (size) {
        // werewolf:size=sm
        WerewolfInputSize.Sm -> t.spacingMd
        // werewolf:size=md
        WerewolfInputSize.Md -> t.spacingMd
        // werewolf:size=lg
        WerewolfInputSize.Lg -> t.spacingMd
        // werewolf:size=xl
        WerewolfInputSize.Xl -> t.spacingLg
    }
    // werewolf:property=root.ring-color
    val rootRingColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorBorder
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.ring-width
    val rootRingWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing + t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.transition-duration
    val rootTransitionDuration = t.durationFastMs
    // werewolf:property=root.transition-timing-function
    val rootTransitionTimingFunction = t.easeStandard
    // werewolf:property=placeholder.color
    val placeholderColor = t.colorTextSecondary
    // werewolf:property=groupButton.height
    val groupButtonHeight = t.sizeInlineMd
    // werewolf:property=groupButton.min-width
    val groupButtonMinWidth = t.sizeInlineMd
    val groupShape = werewolfCornerShape(groupBorderRadius)
    val addonShape = RectangleShape
    val animatedGroupBackgroundColor by animateColorAsState(
        targetValue = groupBackgroundColor ?: Color.Transparent,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "groupBackgroundColor",
    )
    val animatedGroupColor by animateColorAsState(
        targetValue = groupColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "groupColor",
    )
    val animatedAddonBackgroundColor by animateColorAsState(
        targetValue = addonBackgroundColor ?: Color.Transparent,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "addonBackgroundColor",
    )
    val animatedAddonColor by animateColorAsState(
        targetValue = addonColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "addonColor",
    )
    val animatedGroupIconColor by animateColorAsState(
        targetValue = groupIconColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "groupIconColor",
    )
    val animatedRootBackgroundColor by animateColorAsState(
        targetValue = rootBackgroundColor ?: Color.Transparent,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "rootBackgroundColor",
    )
    val animatedRootColor by animateColorAsState(
        targetValue = rootColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "rootColor",
    )
    val animatedPlaceholderColor by animateColorAsState(
        targetValue = placeholderColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "placeholderColor",
    )
    val rootTextStyle = LocalWerewolfTextStyle.current.copy(
        fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) {     t.fontFamilySans -> WerewolfFontRole.Sans     else -> WerewolfFontRole.Mono }),
    )
    CompositionLocalProvider(
        LocalWerewolfContentColor provides animatedGroupColor,
        LocalWerewolfTextStyle provides rootTextStyle,
    ) {
        Row(
            modifier = modifier
                .semantics { if (loading) stateDescription = loadingLabel }
                .fillMaxWidth()
                .hoverable(interactionSource = interactionSource)
                .werewolfHitArea()
                .heightIn(min = groupHeight)
                .height(IntrinsicSize.Min)
                .werewolfShadow(groupBoxShadow, groupShape)
                .werewolfRing(
                    groupRingColor,
                    groupRingWidth,
                    groupShape,
                )
                .background(animatedGroupBackgroundColor, groupShape)
                .werewolfInsetShadow(groupBoxShadow, groupShape, groupBorderWidth)
                .clip(groupShape)
                .werewolfBorder(groupBorderWidth, groupBorderColor, groupShape, dashed = !enabled),
            horizontalArrangement = Arrangement.Start,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (leadingText != null) {
                Box(
                    modifier = Modifier
                        .fillMaxHeight()
                        .background(animatedAddonBackgroundColor, addonShape)
                        .drawBehind {
                            val trailing = addonBorderInlineEndWidth.toPx()
                            val trailingAtEnd = layoutDirection != LayoutDirection.Rtl
                            if (trailing > 0f) drawRect(addonBorderColor, topLeft = Offset(if (trailingAtEnd) this.size.width - trailing else 0f, 0f), size = Size(trailing, this.size.height))
                        }
                        .padding(start = addonPaddingInline, end = addonPaddingInline),
                ) {
                    CompositionLocalProvider(
                        LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = animatedAddonColor, fontFamily = LocalWerewolfFonts.current.resolve(when (addonFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = addonFontSize),
                        LocalWerewolfContentColor provides animatedAddonColor,
                    ) {
                        leadingText?.invoke()
                    }
                }
            }
            Row(
                modifier = Modifier
                    .weight(1f)
                    .padding(start = groupPaddingInline, end = groupPaddingInline)
                    .werewolfVerticalControlPadding(),
                horizontalArrangement = Arrangement.spacedBy(groupGap),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                if (leadingIcon != null) {
                    Box(
                        modifier = Modifier
                            .width(groupIconWidth)
                            .height(groupIconHeight),
                    ) {
                        CompositionLocalProvider(LocalWerewolfContentColor provides animatedGroupIconColor) {
                            leadingIcon()
                        }
                    }
                }
                val obscured = secure && !passwordShown
                val keyboardType = when (keyboard) {
                    WerewolfKeyboard.Default -> KeyboardType.Text
                    WerewolfKeyboard.Email -> KeyboardType.Email
                    WerewolfKeyboard.Number -> KeyboardType.Decimal
                    WerewolfKeyboard.Phone -> KeyboardType.Phone
                    WerewolfKeyboard.Url -> KeyboardType.Uri
                }
                val fieldKeyboardType = if (!secure) keyboardType else if (keyboardType == KeyboardType.Decimal) KeyboardType.NumberPassword else KeyboardType.Password
                val imeAction = when (returnKey) {
                    WerewolfReturnKey.Default -> ImeAction.Default
                    WerewolfReturnKey.Next -> ImeAction.Next
                    WerewolfReturnKey.Go -> ImeAction.Go
                    WerewolfReturnKey.Done -> ImeAction.Done
                    WerewolfReturnKey.Search -> ImeAction.Search
                    WerewolfReturnKey.Send -> ImeAction.Send
                }
                val autoCorrect = contentType != WerewolfContentType.Password && contentType != WerewolfContentType.NewPassword && contentType != WerewolfContentType.Email && contentType != WerewolfContentType.Username && contentType != WerewolfContentType.OneTimeCode && contentType != WerewolfContentType.Url && !secure
                val autofillType: ContentType? = when (contentType) {
                    WerewolfContentType.None -> null
                    WerewolfContentType.Name -> ContentType.PersonFullName
                    WerewolfContentType.Email -> ContentType.EmailAddress
                    WerewolfContentType.Username -> ContentType.Username
                    WerewolfContentType.Password -> ContentType.Password
                    WerewolfContentType.NewPassword -> ContentType.NewPassword
                    WerewolfContentType.OneTimeCode -> ContentType.SmsOtpCode
                    WerewolfContentType.Phone -> ContentType.PhoneNumber
                    WerewolfContentType.Url -> null
                }
                val fieldStyle = TextStyle(
                    color = animatedRootColor,
                    fontSize = rootFontSize,
                    fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }),
                )
                BasicTextField(
                    value = value,
                    onValueChange = { next -> if (!readOnly) onValueChange(next) },
                    modifier = Modifier
                        .werewolfInvalid(invalid)
                        .weight(1f)
                        .then(if (autofillType != null) Modifier.semantics { this.contentType = autofillType } else Modifier)
                        .focusRequester(fieldFocus),
                    enabled = enabled,
                    readOnly = readOnly,
                    textStyle = fieldStyle,
                    keyboardOptions = KeyboardOptions(keyboardType = fieldKeyboardType, imeAction = imeAction, autoCorrectEnabled = autoCorrect),
                    keyboardActions = KeyboardActions(onDone = { if (!readOnly) onSubmit() }, onGo = { if (!readOnly) onSubmit() }, onNext = { if (!readOnly) onSubmit() }, onSearch = { if (!readOnly) onSubmit() }, onSend = { if (!readOnly) onSubmit() }),
                    singleLine = true,
                    visualTransformation = if (obscured) PasswordVisualTransformation() else VisualTransformation.None,
                    interactionSource = interactionSource,
                    decorationBox = { inner ->
                        Box {
                            if (value.isEmpty() && placeholder.isNotEmpty()) {
                                BasicText(
                                    text = placeholder,
                                    style = TextStyle(
                                        color = animatedPlaceholderColor,
                                        fontSize = rootFontSize,
                                        fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }),
                                    ),
                                )
                            }
                            inner()
                        }
                    },
                )
                if (loading) {
                    CompositionLocalProvider(LocalWerewolfContentColor provides groupIconColor) {
                        WerewolfSpinnerArc(size = groupIconWidth)
                    }
                }
                if (clearable) {
                    if (value.isNotEmpty() && enabled && !readOnly) {
                        Box(
                            modifier = Modifier
                                .height(groupButtonHeight)
                                .widthIn(min = groupButtonMinWidth)
                                .werewolfHitArea()
                                .clickable(
                                    interactionSource = remember { MutableInteractionSource() },
                                    indication = null,
                                    role = Role.Button,
                                    onClick = { onValueChange(""); onClear(); fieldFocus.requestFocus() },
                                ),
                            contentAlignment = Alignment.Center,
                        ) {
                            Image(
                                imageVector = LocalWerewolfIcons.current.clear,
                                contentDescription = clearLabel,
                                colorFilter = ColorFilter.tint(animatedGroupIconColor),
                                modifier = Modifier.size(width = groupIconWidth, height = groupIconHeight),
                            )
                        }
                    }
                }
                if (showPasswordToggle) {
                    Box(
                        modifier = Modifier
                            .height(groupButtonHeight)
                            .widthIn(min = groupButtonMinWidth)
                            .werewolfHitArea()
                            .semantics { if (passwordShown) stateDescription = pressedLabel }
                            .clickable(
                                interactionSource = remember { MutableInteractionSource() },
                                indication = null,
                                role = Role.Button,
                                onClick = { passwordShown = !passwordShown },
                            ),
                        contentAlignment = Alignment.Center,
                    ) {
                        Image(
                            imageVector = if (passwordShown) LocalWerewolfIcons.current.eyeOff else LocalWerewolfIcons.current.eye,
                            contentDescription = showPasswordLabel,
                            colorFilter = ColorFilter.tint(animatedGroupIconColor),
                            modifier = Modifier.size(width = groupIconWidth, height = groupIconHeight),
                        )
                    }
                }
                if (trailingIcon != null) {
                    Box(
                        modifier = Modifier
                            .width(groupIconWidth)
                            .height(groupIconHeight),
                    ) {
                        CompositionLocalProvider(LocalWerewolfContentColor provides animatedGroupIconColor) {
                            trailingIcon()
                        }
                    }
                }
            }
            if (trailingText != null) {
                Box(
                    modifier = Modifier
                        .fillMaxHeight()
                        .background(animatedAddonBackgroundColor, addonShape)
                        .drawBehind {
                            val leading = addonBorderInlineStartWidth.toPx()
                            val leadingAtStart = layoutDirection != LayoutDirection.Rtl
                            if (leading > 0f) drawRect(addonBorderColor, topLeft = Offset(if (leadingAtStart) 0f else this.size.width - leading, 0f), size = Size(leading, this.size.height))
                        }
                        .padding(start = addonPaddingInline, end = addonPaddingInline),
                ) {
                    CompositionLocalProvider(
                        LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = animatedAddonColor, fontFamily = LocalWerewolfFonts.current.resolve(when (addonFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = addonFontSize),
                        LocalWerewolfContentColor provides animatedAddonColor,
                    ) {
                        trailingText?.invoke()
                    }
                }
            }
        }
    }
}
