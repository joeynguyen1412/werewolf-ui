// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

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
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer
import java.text.Normalizer
import java.util.Locale

@Immutable
data class WerewolfPhoneCountry(
    val code: String,
    val name: String,
    val dialCode: String,
)

object WerewolfPhoneCountries {
    val all: List<WerewolfPhoneCountry> = listOf(
        WerewolfPhoneCountry("AR", "Argentina", "+54"),
        WerewolfPhoneCountry("AU", "Australia", "+61"),
        WerewolfPhoneCountry("AT", "Austria", "+43"),
        WerewolfPhoneCountry("BD", "Bangladesh", "+880"),
        WerewolfPhoneCountry("BE", "Belgium", "+32"),
        WerewolfPhoneCountry("BR", "Brazil", "+55"),
        WerewolfPhoneCountry("BG", "Bulgaria", "+359"),
        WerewolfPhoneCountry("KH", "Cambodia", "+855"),
        WerewolfPhoneCountry("CA", "Canada", "+1"),
        WerewolfPhoneCountry("CL", "Chile", "+56"),
        WerewolfPhoneCountry("CN", "China", "+86"),
        WerewolfPhoneCountry("CO", "Colombia", "+57"),
        WerewolfPhoneCountry("CZ", "Czechia", "+420"),
        WerewolfPhoneCountry("DK", "Denmark", "+45"),
        WerewolfPhoneCountry("EG", "Egypt", "+20"),
        WerewolfPhoneCountry("ET", "Ethiopia", "+251"),
        WerewolfPhoneCountry("FI", "Finland", "+358"),
        WerewolfPhoneCountry("FR", "France", "+33"),
        WerewolfPhoneCountry("DE", "Germany", "+49"),
        WerewolfPhoneCountry("GH", "Ghana", "+233"),
        WerewolfPhoneCountry("GR", "Greece", "+30"),
        WerewolfPhoneCountry("HK", "Hong Kong", "+852"),
        WerewolfPhoneCountry("HU", "Hungary", "+36"),
        WerewolfPhoneCountry("IS", "Iceland", "+354"),
        WerewolfPhoneCountry("IN", "India", "+91"),
        WerewolfPhoneCountry("ID", "Indonesia", "+62"),
        WerewolfPhoneCountry("IQ", "Iraq", "+964"),
        WerewolfPhoneCountry("IE", "Ireland", "+353"),
        WerewolfPhoneCountry("IL", "Israel", "+972"),
        WerewolfPhoneCountry("IT", "Italy", "+39"),
        WerewolfPhoneCountry("JP", "Japan", "+81"),
        WerewolfPhoneCountry("KE", "Kenya", "+254"),
        WerewolfPhoneCountry("LA", "Laos", "+856"),
        WerewolfPhoneCountry("MY", "Malaysia", "+60"),
        WerewolfPhoneCountry("MA", "Morocco", "+212"),
        WerewolfPhoneCountry("MM", "Myanmar", "+95"),
        WerewolfPhoneCountry("NP", "Nepal", "+977"),
        WerewolfPhoneCountry("NL", "Netherlands", "+31"),
        WerewolfPhoneCountry("NZ", "New Zealand", "+64"),
        WerewolfPhoneCountry("NG", "Nigeria", "+234"),
        WerewolfPhoneCountry("NO", "Norway", "+47"),
        WerewolfPhoneCountry("PK", "Pakistan", "+92"),
        WerewolfPhoneCountry("PE", "Peru", "+51"),
        WerewolfPhoneCountry("PH", "Philippines", "+63"),
        WerewolfPhoneCountry("PL", "Poland", "+48"),
        WerewolfPhoneCountry("PT", "Portugal", "+351"),
        WerewolfPhoneCountry("QA", "Qatar", "+974"),
        WerewolfPhoneCountry("RO", "Romania", "+40"),
        WerewolfPhoneCountry("RU", "Russia", "+7"),
        WerewolfPhoneCountry("SG", "Singapore", "+65"),
        WerewolfPhoneCountry("SK", "Slovakia", "+421"),
        WerewolfPhoneCountry("SI", "Slovenia", "+386"),
        WerewolfPhoneCountry("ZA", "South Africa", "+27"),
        WerewolfPhoneCountry("KR", "South Korea", "+82"),
        WerewolfPhoneCountry("SE", "Sweden", "+46"),
        WerewolfPhoneCountry("CH", "Switzerland", "+41"),
        WerewolfPhoneCountry("TW", "Taiwan", "+886"),
        WerewolfPhoneCountry("TZ", "Tanzania", "+255"),
        WerewolfPhoneCountry("TH", "Thailand", "+66"),
        WerewolfPhoneCountry("TR", "Turkey", "+90"),
        WerewolfPhoneCountry("UA", "Ukraine", "+380"),
        WerewolfPhoneCountry("AE", "United Arab Emirates", "+971"),
        WerewolfPhoneCountry("GB", "United Kingdom", "+44"),
        WerewolfPhoneCountry("US", "United States", "+1"),
        WerewolfPhoneCountry("UY", "Uruguay", "+598"),
        WerewolfPhoneCountry("VE", "Venezuela", "+58"),
        WerewolfPhoneCountry("VN", "Vietnam", "+84"),
    )

    private val byCode: Map<String, WerewolfPhoneCountry> = all.associateBy { it.code }

    fun normalize(allowlist: List<String>?): List<WerewolfPhoneCountry> {
        if (allowlist.isNullOrEmpty()) return all
        val seen = HashSet<String>()
        val filtered = ArrayList<WerewolfPhoneCountry>()
        for (raw in allowlist) {
            val code = raw.trim().uppercase(Locale.ROOT)
            if (!seen.add(code)) continue
            val entry = byCode[code] ?: continue
            filtered.add(entry)
        }
        return if (filtered.isEmpty()) all else filtered
    }

    fun resolve(raw: String?, available: List<WerewolfPhoneCountry>): WerewolfPhoneCountry {
        if (raw != null) {
            val normalized = raw.trim().uppercase(Locale.ROOT)
            val match = available.firstOrNull { it.code == normalized }
            if (match != null) return match
        }
        return available.firstOrNull { it.code == "US" } ?: available.first()
    }

    fun fold(text: String): String {
        val decomposed = Normalizer.normalize(text.lowercase(Locale.ROOT), Normalizer.Form.NFD)
        val out = StringBuilder(decomposed.length)
        var afterLatin = false
        for (ch in decomposed) {
            when {
                ch == '\u0111' -> {
                    out.append('d')
                    afterLatin = true
                }
                afterLatin && ch in '\u0300'..'\u036F' -> Unit
                else -> {
                    out.append(ch)
                    afterLatin = (ch in 'a'..'z') || (ch in '\u00C0'..'\u024F')
                }
            }
        }
        return Normalizer.normalize(out.toString(), Normalizer.Form.NFC)
    }

    fun filter(countries: List<WerewolfPhoneCountry>, query: String): List<WerewolfPhoneCountry> {
        val trimmed = fold(query.trim())
        if (trimmed.isEmpty()) return countries
        val normalizedDial = trimmed.removePrefix("+")
        return countries.filter { item ->
            val dialDigits = item.dialCode.removePrefix("+")
            fold(item.name).contains(trimmed) ||
                item.code.lowercase(Locale.ROOT).contains(trimmed) ||
                item.dialCode.contains(trimmed) ||
                (normalizedDial.isNotEmpty() && dialDigits.contains(normalizedDial))
        }
    }
}

fun werewolfFormatPhone(dialCode: String, nationalValue: String): String {
    val trimmed = nationalValue.trim()
    if (trimmed.isEmpty()) return ""
    if (trimmed.startsWith("+")) {
        return trimmed.filter { it == '+' || it in '0'..'9' }
    }
    val digits = trimmed.filter { it in '0'..'9' }
    return if (digits.isNotEmpty()) "$dialCode$digits" else "$dialCode$trimmed"
}

@Immutable
data class WerewolfPhoneInputLabels(
    val countrySelect: String = WerewolfStrings().phoneCountrySelect,
    val searchPlaceholder: String = WerewolfStrings().phoneSearchPlaceholder,
    val emptyText: String = WerewolfStrings().phoneEmpty,
) {
    companion object {
        fun from(strings: WerewolfStrings): WerewolfPhoneInputLabels = WerewolfPhoneInputLabels(
            countrySelect = strings.phoneCountrySelect,
            searchPlaceholder = strings.phoneSearchPlaceholder,
            emptyText = strings.phoneEmpty,
        )
    }
}

@Immutable
internal data class WerewolfPhoneInputStyle(
    val groupBackgroundColor: Color,
    val groupFocusedBackgroundColor: Color,
    val groupBorderColor: Color,
    val groupHoverBorderColor: Color,
    val groupFocusedBorderColor: Color,
    val groupInvalidBorderColor: Color,
    val groupDisabledBorderColor: Color,
    val groupBorderWidth: Dp,
    val groupCornerRadius: Dp,
    val groupHeight: Dp,
    val groupFocusRingColor: Color,
    val groupFocusRingWidth: Dp,
    val groupFocusShadow: List<WerewolfShadowLayer>,
    val groupFontFamily: String,
    val groupFontSize: TextUnit,
    val groupTextColor: Color,
    val groupDisabledTextColor: Color,
    val transitionDurationMs: Int,
    val transitionEasing: WerewolfEasing,
    val triggerPaddingInline: Dp,
    val triggerGap: Dp,
    val triggerDividerColor: Color,
    val triggerHoverOverlay: Color,
    val triggerPressedOverlay: Color,
    val flagWidth: Dp,
    val chevronSize: Dp,
    val chevronColor: Color,
    val disabledChevronColor: Color,
    val disabledFlagOpacity: Float,
    val inputPaddingInline: Dp,
    val placeholderColor: Color,
    val itemMinHeight: Dp,
    val itemCornerRadius: Dp,
    val itemPaddingInline: Dp,
    val itemGap: Dp,
    val itemFontSize: TextUnit,
    val itemTextColor: Color,
    val itemDialCodeColor: Color,
    val itemHoverOverlay: Color,
    val itemPressedOverlay: Color,
    val indicatorColor: Color,
    val indicatorSize: Dp,
    val emptyPaddingInline: Dp,
    val emptyPaddingBlock: Dp,
    val emptyFontSize: TextUnit,
    val emptyColor: Color,
    val listFlagWidth: Dp,
    val flagBorderColor: Color,
    val flagBorderWidth: Dp,
    val flagCornerRadius: Dp,
    val iconColor: Color,
)

@Composable
internal fun WerewolfPhoneInputFieldView(
    value: String,
    onValueChange: (String) -> Unit,
    country: WerewolfPhoneCountry,
    placeholder: String,
    enabled: Boolean,
    readOnly: Boolean,
    invalid: Boolean,
    labels: WerewolfPhoneInputLabels,
    accessibilityLabel: String?,
    style: WerewolfPhoneInputStyle,
    onOpenPicker: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val icons = LocalWerewolfIcons.current
    val fonts = LocalWerewolfFonts.current
    val sansFont = fonts.resolve(WerewolfFontRole.Sans)
    val reduced = rememberReduceMotion()
    val groupInteraction = remember { MutableInteractionSource() }
    val triggerInteraction = remember { MutableInteractionSource() }
    val fieldFocus = remember { FocusRequester() }

    val groupHovered by groupInteraction.collectIsHoveredAsState()
    val inputFocused by groupInteraction.collectIsFocusedAsState()
    val triggerHovered by triggerInteraction.collectIsHoveredAsState()
    val triggerPressed by triggerInteraction.collectIsPressedAsState()
    val triggerFocused by triggerInteraction.collectIsFocusedAsState()

    val animSpec = remember(reduced, style.transitionDurationMs, style.transitionEasing) {
        if (reduced) snap() else tween<Color>(durationMillis = style.transitionDurationMs, easing = style.transitionEasing.toCubicBezierEasing())
    }

    val targetBackground = when {
        !enabled -> Color.Transparent
        inputFocused -> style.groupFocusedBackgroundColor
        else -> style.groupBackgroundColor
    }
    val targetBorder = when {
        !enabled -> style.groupDisabledBorderColor
        invalid -> style.groupInvalidBorderColor
        inputFocused -> style.groupFocusedBorderColor
        groupHovered -> style.groupHoverBorderColor
        else -> style.groupBorderColor
    }
    val backgroundColor by animateColorAsState(targetValue = targetBackground, animationSpec = animSpec, label = "phoneGroupBg")
    val borderColor by animateColorAsState(targetValue = targetBorder, animationSpec = animSpec, label = "phoneGroupBorder")

    val groupShape = werewolfCornerShape(style.groupCornerRadius)
    val activeFocus = inputFocused && enabled
    val textColor = if (enabled) style.groupTextColor else style.groupDisabledTextColor
    val focusShadow = if (activeFocus) style.groupFocusShadow else null
    val triggerDescription = "${labels.countrySelect}, ${country.name} (${country.dialCode})"
    val flagStyle = WerewolfLogoStyle(
        width = style.flagWidth,
        iconColor = style.iconColor,
        borderColor = style.flagBorderColor,
        borderWidth = style.flagBorderWidth,
        flagCornerRadius = style.flagCornerRadius,
    )

    Row(
        modifier = modifier
            .fillMaxWidth()
            .hoverable(interactionSource = groupInteraction)
            .heightIn(min = style.groupHeight)
            .height(IntrinsicSize.Min)
            .werewolfShadow(focusShadow, groupShape)
            .werewolfRing(
                if (activeFocus) style.groupFocusRingColor else null,
                if (activeFocus) style.groupFocusRingWidth else null,
                groupShape,
            )
            .background(backgroundColor, groupShape)
            .werewolfInsetShadow(focusShadow, groupShape, style.groupBorderWidth)
            .clip(groupShape)
            .werewolfBorder(style.groupBorderWidth, borderColor, groupShape, dashed = !enabled),
        horizontalArrangement = Arrangement.Start,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        val triggerInteractive = enabled && !readOnly
        Row(
            modifier = Modifier
                .fillMaxHeight()
                .werewolfHitArea()
                .hoverable(interactionSource = triggerInteraction, enabled = triggerInteractive)
                .werewolfFocusRing(visible = triggerFocused && triggerInteractive, shape = RectangleShape, inside = true)
                .werewolfOverlay(style.triggerHoverOverlay, RectangleShape, active = triggerInteractive && triggerHovered && !triggerPressed)
                .werewolfOverlay(style.triggerPressedOverlay, RectangleShape, active = triggerInteractive && triggerPressed)
                .drawBehind {
                    val dividerWidth = style.groupBorderWidth.toPx()
                    val atEnd = layoutDirection != LayoutDirection.Rtl
                    if (dividerWidth > 0f) {
                        drawRect(
                            color = style.triggerDividerColor,
                            topLeft = Offset(if (atEnd) size.width - dividerWidth else 0f, 0f),
                            size = Size(dividerWidth, size.height),
                        )
                    }
                }
                .clickable(
                    interactionSource = triggerInteraction,
                    indication = null,
                    enabled = enabled && !readOnly,
                    role = Role.Button,
                    onClick = onOpenPicker,
                )
                .padding(horizontal = style.triggerPaddingInline)
                .werewolfVerticalControlPadding()
                .semantics { contentDescription = triggerDescription },
            horizontalArrangement = Arrangement.spacedBy(style.triggerGap),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            val flagCountry = WerewolfLogoCountry.fromCode(country.code)
            if (flagCountry != null) {
                WerewolfLogoFlagView(
                    country = flagCountry,
                    label = null,
                    style = flagStyle,
                    modifier = if (enabled) Modifier else Modifier.alpha(style.disabledFlagOpacity),
                )
            }
            BasicText(
                text = "\u2066${country.dialCode}\u2069",
                maxLines = 1,
                style = TextStyle(
                    fontFamily = sansFont,
                    fontSize = style.groupFontSize,
                    color = textColor,
                    fontFeatureSettings = "tnum",
                ),
            )
            Image(
                imageVector = icons.chevronDown,
                contentDescription = null,
                colorFilter = ColorFilter.tint(if (enabled) style.chevronColor else style.disabledChevronColor),
                modifier = Modifier.size(style.chevronSize),
            )
        }

        val fieldStyle = TextStyle(
            fontFamily = sansFont,
            fontSize = style.groupFontSize,
            color = textColor,
        )
        BasicTextField(
            value = value,
            onValueChange = { next -> if (!readOnly) onValueChange(next) },
            enabled = enabled,
            readOnly = readOnly,
            singleLine = true,
            textStyle = fieldStyle,
            cursorBrush = SolidColor(textColor),
            keyboardOptions = KeyboardOptions(
                keyboardType = KeyboardType.Phone,
                autoCorrectEnabled = false,
            ),
            interactionSource = groupInteraction,
            modifier = Modifier
                .werewolfInvalid(invalid)
                .weight(1f)
                .padding(horizontal = style.inputPaddingInline)
                .werewolfVerticalControlPadding()
                .focusRequester(fieldFocus)
                .semantics {
                    contentType = ContentType.PhoneNumber
                    if (!accessibilityLabel.isNullOrEmpty()) {
                        contentDescription = accessibilityLabel
                    }
                },
            decorationBox = { inner ->
                Box(contentAlignment = Alignment.CenterStart) {
                    if (value.isEmpty() && placeholder.isNotEmpty()) {
                        BasicText(
                            text = placeholder,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            style = TextStyle(
                                fontFamily = sansFont,
                                fontSize = style.groupFontSize,
                                color = if (enabled) style.placeholderColor else style.groupDisabledTextColor,
                            ),
                        )
                    }
                    inner()
                }
            },
        )
    }
}

@Composable
internal fun WerewolfPhoneCountryListView(
    countries: List<WerewolfPhoneCountry>,
    selectedCode: String,
    query: String,
    labels: WerewolfPhoneInputLabels,
    style: WerewolfPhoneInputStyle,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    val theme = LocalWerewolf.current
    val icons = LocalWerewolfIcons.current
    val fonts = LocalWerewolfFonts.current
    val sansFont = fonts.resolve(WerewolfFontRole.Sans)
    val filtered = remember(countries, query) { WerewolfPhoneCountries.filter(countries, query) }

    val flagStyle = WerewolfLogoStyle(
        width = style.listFlagWidth,
        iconColor = style.iconColor,
        borderColor = style.flagBorderColor,
        borderWidth = style.flagBorderWidth,
        flagCornerRadius = style.flagCornerRadius,
    )
    val rowMinHeight = if (style.itemMinHeight >= theme.sizeTargetMin) style.itemMinHeight else theme.sizeTargetMin
    val itemShape = werewolfCornerShape(style.itemCornerRadius)

    if (filtered.isEmpty()) {
        val emptyMsg = labels.emptyText
        BasicText(
            text = emptyMsg,
            style = TextStyle(
                fontFamily = sansFont,
                fontSize = style.emptyFontSize,
                color = style.emptyColor,
            ),
            modifier = modifier
                .fillMaxWidth()
                .padding(horizontal = style.emptyPaddingInline, vertical = style.emptyPaddingBlock)
                .semantics {
                    liveRegion = LiveRegionMode.Polite
                },
        )
    } else {
        // Rendered inside WerewolfSheet's existing verticalScroll container, so use Column (never LazyColumn).
        Column(modifier = modifier.fillMaxWidth()) {
            for (item in filtered) {
                key(item.code) {
                    val isSelected = item.code == selectedCode
                    val rowInteraction = remember { MutableInteractionSource() }
                    val rowHovered by rowInteraction.collectIsHoveredAsState()
                    val rowPressed by rowInteraction.collectIsPressedAsState()
                    val rowDescription = "${item.name}, ${item.dialCode}"

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = rowMinHeight)
                            .clip(itemShape)
                            .werewolfOverlay(style.itemHoverOverlay, itemShape, active = rowHovered && !rowPressed)
                            .werewolfOverlay(style.itemPressedOverlay, itemShape, active = rowPressed)
                            .hoverable(interactionSource = rowInteraction)
                            .werewolfHitArea()
                            .clickable(
                                interactionSource = rowInteraction,
                                indication = null,
                                role = Role.Button,
                                onClick = { onSelect(item.code) },
                            )
                            .padding(horizontal = style.itemPaddingInline)
                            .werewolfVerticalControlPadding()
                            .semantics(mergeDescendants = true) {
                                contentDescription = rowDescription
                                selected = isSelected
                            },
                        horizontalArrangement = Arrangement.spacedBy(style.itemGap),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        val flagCountry = WerewolfLogoCountry.fromCode(item.code)
                        if (flagCountry != null) {
                            WerewolfLogoFlagView(country = flagCountry, label = null, style = flagStyle)
                        }
                        BasicText(
                            text = item.name,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis,
                            style = TextStyle(
                                fontFamily = sansFont,
                                fontSize = style.itemFontSize,
                                color = style.itemTextColor,
                            ),
                            modifier = Modifier.weight(1f),
                        )
                        BasicText(
                            text = "\u2066${item.dialCode}\u2069",
                            maxLines = 1,
                            style = TextStyle(
                                fontFamily = sansFont,
                                fontSize = style.itemFontSize,
                                color = style.itemDialCodeColor,
                                fontFeatureSettings = "tnum",
                            ),
                        )
                        if (isSelected) {
                            Image(
                                imageVector = icons.check,
                                contentDescription = null,
                                colorFilter = ColorFilter.tint(style.indicatorColor),
                                modifier = Modifier.size(style.indicatorSize),
                            )
                        }
                    }
                }
            }
        }
    }
}
