// Generated file, must not be edited by hand. Source: components/phone-input.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.ColorFilter
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.WerewolfPhoneCountries
import dev.werewolfui.runtime.WerewolfPhoneCountryListView
import dev.werewolfui.runtime.WerewolfPhoneInputFieldView
import dev.werewolfui.runtime.WerewolfPhoneInputLabels
import dev.werewolfui.runtime.WerewolfPhoneInputStyle
import dev.werewolfui.runtime.werewolfHitArea

enum class WerewolfPhoneInputSize {
    Sm,
    Md,
    Lg,
    Xl,
}

@Composable
fun WerewolfPhoneInput(
    modifier: Modifier = Modifier,
    value: String? = null,
    defaultValue: String = "",
    onValueChange: ((String) -> Unit)? = null,
    country: String? = null,
    defaultCountry: String = "US",
    onCountryChange: ((String) -> Unit)? = null,
    countries: List<String>? = null,
    size: WerewolfPhoneInputSize = WerewolfPhoneInputSize.Md,
    placeholder: String = "",
    enabled: Boolean = true,
    readOnly: Boolean = false,
    invalid: Boolean = false,
    labels: WerewolfPhoneInputLabels? = null,
    accessibilityLabel: String? = null,
) {
    val t = LocalWerewolf.current
    val icons = LocalWerewolfIcons.current
    val strings = LocalWerewolfStrings.current
    val resolvedLabels = labels ?: WerewolfPhoneInputLabels.from(strings)
    var storedValue by remember { mutableStateOf(defaultValue) }
    var storedCountry by remember { mutableStateOf(defaultCountry) }
    var sheetOpen by remember { mutableStateOf(false) }
    var searchQuery by remember { mutableStateOf("") }
    val available = remember(countries) { WerewolfPhoneCountries.normalize(countries) }
    val currentCountry = remember(country, storedCountry, available) {
        WerewolfPhoneCountries.resolve(country ?: storedCountry, available)
    }
    val currentValue = value ?: storedValue
    val groupHeight = when (size) {
        WerewolfPhoneInputSize.Sm -> t.sizeElementSm
        WerewolfPhoneInputSize.Md -> t.sizeElementMd
        WerewolfPhoneInputSize.Lg -> t.sizeElementLg
        WerewolfPhoneInputSize.Xl -> t.sizeElementXl
    }
    val triggerPaddingInline = when (size) {
        WerewolfPhoneInputSize.Sm -> t.spacingSm
        WerewolfPhoneInputSize.Md -> t.spacingSm
        WerewolfPhoneInputSize.Lg -> t.spacingMd
        WerewolfPhoneInputSize.Xl -> t.spacingLg
    }
    val triggerGap = when (size) {
        WerewolfPhoneInputSize.Sm -> t.spacingXs
        WerewolfPhoneInputSize.Md -> t.spacingXs
        WerewolfPhoneInputSize.Lg -> t.spacingXs
        WerewolfPhoneInputSize.Xl -> t.spacingSm
    }
    val inputPaddingInline = when (size) {
        WerewolfPhoneInputSize.Sm -> t.spacingMd
        WerewolfPhoneInputSize.Md -> t.spacingMd
        WerewolfPhoneInputSize.Lg -> t.spacingMd
        WerewolfPhoneInputSize.Xl -> t.spacingLg
    }
    val flagWidth = if (size == WerewolfPhoneInputSize.Xl) t.sizeIconLg else t.sizeIconMd
    val chevronSize = if (size == WerewolfPhoneInputSize.Xl) t.sizeIconLg else t.sizeIconMd
    val style = WerewolfPhoneInputStyle(
        groupBackgroundColor = t.colorBackgroundWell,
        groupFocusedBackgroundColor = t.colorBackgroundRaised,
        groupBorderColor = t.colorBorderStrong,
        groupHoverBorderColor = t.colorBorderControl,
        groupFocusedBorderColor = t.colorFocusRing,
        groupInvalidBorderColor = t.colorBorderDanger,
        groupDisabledBorderColor = t.colorBorderStrong,
        groupBorderWidth = t.borderWidth,
        groupCornerRadius = t.radiusElement,
        groupHeight = groupHeight,
        groupFocusRingColor = t.colorBorder,
        groupFocusRingWidth = t.outlineOffsetFocusRing + t.outlineWidthFocusRing,
        groupFocusShadow = t.shadowGlowAccent,
        groupFontFamily = t.fontFamilySans,
        groupFontSize = t.fontSizeInput,
        groupTextColor = t.colorTextPrimary,
        groupDisabledTextColor = t.colorTextDisabled,
        transitionDurationMs = t.durationFastMs,
        transitionEasing = t.easeStandard,
        triggerPaddingInline = triggerPaddingInline,
        triggerGap = triggerGap,
        triggerDividerColor = t.colorBorder,
        triggerHoverOverlay = t.colorOverlayHover,
        triggerPressedOverlay = t.colorOverlayPressed,
        flagWidth = flagWidth,
        chevronSize = chevronSize,
        chevronColor = t.colorIconSecondary,
        disabledChevronColor = t.colorIconDisabled,
        disabledFlagOpacity = t.opacityDisabled,
        inputPaddingInline = inputPaddingInline,
        placeholderColor = t.colorTextSecondary,
        itemMinHeight = t.sizeElementMd,
        itemCornerRadius = t.radiusItem,
        itemPaddingInline = t.spacingSm,
        itemGap = t.spacingSm,
        itemFontSize = t.fontSizeSm,
        itemTextColor = t.colorTextPrimary,
        itemDialCodeColor = t.colorTextSecondary,
        itemHoverOverlay = t.colorOverlayHover,
        itemPressedOverlay = t.colorOverlayPressed,
        indicatorColor = t.colorIconPrimary,
        indicatorSize = t.sizeIconMd,
        emptyPaddingInline = t.spacingSm,
        emptyPaddingBlock = t.spacingSm,
        emptyFontSize = t.fontSizeSm,
        emptyColor = t.colorTextSecondary,
        listFlagWidth = t.sizeIconLg,
        flagBorderColor = t.colorBorder,
        flagBorderWidth = t.borderWidth,
        flagCornerRadius = t.radiusInner,
        iconColor = t.colorIconPrimary,
    )
    WerewolfPhoneInputFieldView(
        value = currentValue,
        onValueChange = { next ->
            if (value == null) storedValue = next
            onValueChange?.invoke(next)
        },
        country = currentCountry,
        placeholder = placeholder,
        enabled = enabled,
        readOnly = readOnly,
        invalid = invalid,
        labels = resolvedLabels,
        accessibilityLabel = accessibilityLabel,
        style = style,
        onOpenPicker = {
            searchQuery = ""
            sheetOpen = true
        },
        modifier = modifier.werewolfHitArea(),
    )
    WerewolfSheet(
        open = sheetOpen,
        onOpenChange = { sheetOpen = it },
        title = resolvedLabels.countrySelect,
        size = WerewolfSheetSize.Lg,
    ) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(t.spacingSm),
        ) {
            WerewolfInput(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                placeholder = resolvedLabels.searchPlaceholder,
                leadingIcon = {
                    Image(
                        imageVector = icons.search,
                        contentDescription = null,
                        colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),
                        modifier = Modifier.size(t.sizeIconMd),
                    )
                },
                clearable = true,
                onClear = { searchQuery = "" },
                size = WerewolfInputSize.Md,
            )
            WerewolfPhoneCountryListView(
                countries = available,
                selectedCode = currentCountry.code,
                query = searchQuery,
                labels = resolvedLabels,
                style = style,
                onSelect = { code ->
                    if (country == null) storedCountry = code
                    onCountryChange?.invoke(code)
                    sheetOpen = false
                },
            )
        }
    }
}
