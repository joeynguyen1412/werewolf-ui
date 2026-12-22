// Do not edit. Generated from @werewolf-ui/tokens.
package dev.werewolfui.tokens

import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp

@Immutable
data class WerewolfShadowLayer(
    val color: Color,
    val x: Dp,
    val y: Dp,
    val blur: Dp,
    val spread: Dp,
    val inset: Boolean,
)

@Immutable
data class WerewolfEasing(val x1: Float, val y1: Float, val x2: Float, val y2: Float)

/** A radius preset chosen at run time, matching the web presets (the `radius-base` names): it replaces the five radius
 *  steps and the corner smoothing of the seed. Pass it to `WerewolfTheme(radius = ...)`. */
@Immutable
enum class WerewolfRadius(
    internal val inner: Dp,
    internal val item: Dp,
    internal val element: Dp,
    internal val container: Dp,
    internal val page: Dp,
    internal val shell: Dp,
    internal val cornerSmoothing: Float,
) {
    Sharp(2.dp, 2.dp, 4.dp, 6.dp, 8.dp, 12.dp, 0f),
    Default(6.dp, 14.dp, 14.dp, 20.dp, 28.dp, 36.dp, 0.6f),
    Round(6.dp, 18.dp, 24.dp, 24.dp, 32.dp, 44.dp, 0.6f),
    Pill(6.dp, 18.dp, 24.dp, 24.dp, 32.dp, 44.dp, 0f);
}

// Internal, not public: the runtime (WerewolfTheme) builds a preset theme; apps pick one through it.
@Immutable
class WerewolfTokens internal constructor(val isDark: Boolean, radius: WerewolfRadius? = null) {
    private val radiusPreset: WerewolfRadius? = radius
    val colorBackgroundPage: Color = if (isDark) WerewolfDark.colorBackgroundPage else WerewolfLight.colorBackgroundPage
    val colorBackgroundSurface: Color = if (isDark) WerewolfDark.colorBackgroundSurface else WerewolfLight.colorBackgroundSurface
    val colorBackgroundRaised: Color = if (isDark) WerewolfDark.colorBackgroundRaised else WerewolfLight.colorBackgroundRaised
    val colorBackgroundSunken: Color = if (isDark) WerewolfDark.colorBackgroundSunken else WerewolfLight.colorBackgroundSunken
    val colorBackgroundInverse: Color = if (isDark) WerewolfDark.colorBackgroundInverse else WerewolfLight.colorBackgroundInverse
    val colorBackgroundDisabled: Color = if (isDark) WerewolfDark.colorBackgroundDisabled else WerewolfLight.colorBackgroundDisabled
    val colorBackgroundSeatTop: Color = if (isDark) WerewolfDark.colorBackgroundSeatTop else WerewolfLight.colorBackgroundSeatTop
    val colorBackgroundSeatBottom: Color = if (isDark) WerewolfDark.colorBackgroundSeatBottom else WerewolfLight.colorBackgroundSeatBottom
    val colorBackgroundPickedTop: Color = if (isDark) WerewolfDark.colorBackgroundPickedTop else WerewolfLight.colorBackgroundPickedTop
    val colorBackgroundPickedBottom: Color = if (isDark) WerewolfDark.colorBackgroundPickedBottom else WerewolfLight.colorBackgroundPickedBottom
    val colorBackgroundWell: Color = if (isDark) WerewolfDark.colorBackgroundWell else WerewolfLight.colorBackgroundWell
    val colorBackgroundTrack: Color = if (isDark) WerewolfDark.colorBackgroundTrack else WerewolfLight.colorBackgroundTrack
    val colorBackgroundKnob: Color = if (isDark) WerewolfDark.colorBackgroundKnob else WerewolfLight.colorBackgroundKnob
    val colorBackgroundMaterialThin: Color = if (isDark) WerewolfDark.colorBackgroundMaterialThin else WerewolfLight.colorBackgroundMaterialThin
    val colorBackgroundMaterialThick: Color = if (isDark) WerewolfDark.colorBackgroundMaterialThick else WerewolfLight.colorBackgroundMaterialThick
    val colorBackgroundMaterialRefract: Color = if (isDark) WerewolfDark.colorBackgroundMaterialRefract else WerewolfLight.colorBackgroundMaterialRefract
    val colorBackgroundMaterialClear: Color = if (isDark) WerewolfDark.colorBackgroundMaterialClear else WerewolfLight.colorBackgroundMaterialClear
    val colorBackgroundMaterialChrome: Color = if (isDark) WerewolfDark.colorBackgroundMaterialChrome else WerewolfLight.colorBackgroundMaterialChrome
    val colorBackgroundGray: Color = if (isDark) WerewolfDark.colorBackgroundGray else WerewolfLight.colorBackgroundGray
    val colorBackgroundRed: Color = if (isDark) WerewolfDark.colorBackgroundRed else WerewolfLight.colorBackgroundRed
    val colorBackgroundOrange: Color = if (isDark) WerewolfDark.colorBackgroundOrange else WerewolfLight.colorBackgroundOrange
    val colorBackgroundYellow: Color = if (isDark) WerewolfDark.colorBackgroundYellow else WerewolfLight.colorBackgroundYellow
    val colorBackgroundGreen: Color = if (isDark) WerewolfDark.colorBackgroundGreen else WerewolfLight.colorBackgroundGreen
    val colorBackgroundTeal: Color = if (isDark) WerewolfDark.colorBackgroundTeal else WerewolfLight.colorBackgroundTeal
    val colorBackgroundBlue: Color = if (isDark) WerewolfDark.colorBackgroundBlue else WerewolfLight.colorBackgroundBlue
    val colorBackgroundPurple: Color = if (isDark) WerewolfDark.colorBackgroundPurple else WerewolfLight.colorBackgroundPurple
    val colorBackgroundPink: Color = if (isDark) WerewolfDark.colorBackgroundPink else WerewolfLight.colorBackgroundPink
    val colorBackgroundDanger: Color = if (isDark) WerewolfDark.colorBackgroundDanger else WerewolfLight.colorBackgroundDanger
    val colorBackgroundSuccess: Color = if (isDark) WerewolfDark.colorBackgroundSuccess else WerewolfLight.colorBackgroundSuccess
    val colorBackgroundWarning: Color = if (isDark) WerewolfDark.colorBackgroundWarning else WerewolfLight.colorBackgroundWarning
    val colorBackgroundInfo: Color = if (isDark) WerewolfDark.colorBackgroundInfo else WerewolfLight.colorBackgroundInfo
    val colorBackgroundChart1: Color = if (isDark) WerewolfDark.colorBackgroundChart1 else WerewolfLight.colorBackgroundChart1
    val colorBackgroundChart2: Color = if (isDark) WerewolfDark.colorBackgroundChart2 else WerewolfLight.colorBackgroundChart2
    val colorBackgroundChart3: Color = if (isDark) WerewolfDark.colorBackgroundChart3 else WerewolfLight.colorBackgroundChart3
    val colorBackgroundChart4: Color = if (isDark) WerewolfDark.colorBackgroundChart4 else WerewolfLight.colorBackgroundChart4
    val colorBackgroundChart5: Color = if (isDark) WerewolfDark.colorBackgroundChart5 else WerewolfLight.colorBackgroundChart5
    val colorBackgroundChart6: Color = if (isDark) WerewolfDark.colorBackgroundChart6 else WerewolfLight.colorBackgroundChart6
    val colorBackgroundChart7: Color = if (isDark) WerewolfDark.colorBackgroundChart7 else WerewolfLight.colorBackgroundChart7
    val colorBackgroundChart8: Color = if (isDark) WerewolfDark.colorBackgroundChart8 else WerewolfLight.colorBackgroundChart8
    val colorBackgroundChartStrong1: Color = if (isDark) WerewolfDark.colorBackgroundChartStrong1 else WerewolfLight.colorBackgroundChartStrong1
    val colorBackgroundChartStrong2: Color = if (isDark) WerewolfDark.colorBackgroundChartStrong2 else WerewolfLight.colorBackgroundChartStrong2
    val colorBackgroundChartStrong3: Color = if (isDark) WerewolfDark.colorBackgroundChartStrong3 else WerewolfLight.colorBackgroundChartStrong3
    val colorBackgroundChartStrong4: Color = if (isDark) WerewolfDark.colorBackgroundChartStrong4 else WerewolfLight.colorBackgroundChartStrong4
    val colorBackgroundChartStrong5: Color = if (isDark) WerewolfDark.colorBackgroundChartStrong5 else WerewolfLight.colorBackgroundChartStrong5
    val colorBackgroundChartStrong6: Color = if (isDark) WerewolfDark.colorBackgroundChartStrong6 else WerewolfLight.colorBackgroundChartStrong6
    val colorBackgroundChartStrong7: Color = if (isDark) WerewolfDark.colorBackgroundChartStrong7 else WerewolfLight.colorBackgroundChartStrong7
    val colorBackgroundChartStrong8: Color = if (isDark) WerewolfDark.colorBackgroundChartStrong8 else WerewolfLight.colorBackgroundChartStrong8
    val colorTextPrimary: Color = if (isDark) WerewolfDark.colorTextPrimary else WerewolfLight.colorTextPrimary
    val colorTextSecondary: Color = if (isDark) WerewolfDark.colorTextSecondary else WerewolfLight.colorTextSecondary
    val colorTextTertiary: Color = if (isDark) WerewolfDark.colorTextTertiary else WerewolfLight.colorTextTertiary
    val colorTextDisabled: Color = if (isDark) WerewolfDark.colorTextDisabled else WerewolfLight.colorTextDisabled
    val colorTextInverse: Color = if (isDark) WerewolfDark.colorTextInverse else WerewolfLight.colorTextInverse
    val colorTextAccent: Color = if (isDark) WerewolfDark.colorTextAccent else WerewolfLight.colorTextAccent
    val colorTextOnAccent: Color = if (isDark) WerewolfDark.colorTextOnAccent else WerewolfLight.colorTextOnAccent
    val colorTextOnMuted: Color = if (isDark) WerewolfDark.colorTextOnMuted else WerewolfLight.colorTextOnMuted
    val colorTextGray: Color = if (isDark) WerewolfDark.colorTextGray else WerewolfLight.colorTextGray
    val colorTextRed: Color = if (isDark) WerewolfDark.colorTextRed else WerewolfLight.colorTextRed
    val colorTextOrange: Color = if (isDark) WerewolfDark.colorTextOrange else WerewolfLight.colorTextOrange
    val colorTextYellow: Color = if (isDark) WerewolfDark.colorTextYellow else WerewolfLight.colorTextYellow
    val colorTextGreen: Color = if (isDark) WerewolfDark.colorTextGreen else WerewolfLight.colorTextGreen
    val colorTextTeal: Color = if (isDark) WerewolfDark.colorTextTeal else WerewolfLight.colorTextTeal
    val colorTextBlue: Color = if (isDark) WerewolfDark.colorTextBlue else WerewolfLight.colorTextBlue
    val colorTextPurple: Color = if (isDark) WerewolfDark.colorTextPurple else WerewolfLight.colorTextPurple
    val colorTextPink: Color = if (isDark) WerewolfDark.colorTextPink else WerewolfLight.colorTextPink
    val colorTextDanger: Color = if (isDark) WerewolfDark.colorTextDanger else WerewolfLight.colorTextDanger
    val colorTextSuccess: Color = if (isDark) WerewolfDark.colorTextSuccess else WerewolfLight.colorTextSuccess
    val colorTextWarning: Color = if (isDark) WerewolfDark.colorTextWarning else WerewolfLight.colorTextWarning
    val colorTextInfo: Color = if (isDark) WerewolfDark.colorTextInfo else WerewolfLight.colorTextInfo
    val colorTextOnDanger: Color = if (isDark) WerewolfDark.colorTextOnDanger else WerewolfLight.colorTextOnDanger
    val colorTextOnSuccess: Color = if (isDark) WerewolfDark.colorTextOnSuccess else WerewolfLight.colorTextOnSuccess
    val colorTextOnWarning: Color = if (isDark) WerewolfDark.colorTextOnWarning else WerewolfLight.colorTextOnWarning
    val colorTextOnInfo: Color = if (isDark) WerewolfDark.colorTextOnInfo else WerewolfLight.colorTextOnInfo
    val colorTextOnGray: Color = if (isDark) WerewolfDark.colorTextOnGray else WerewolfLight.colorTextOnGray
    val colorTextOnRed: Color = if (isDark) WerewolfDark.colorTextOnRed else WerewolfLight.colorTextOnRed
    val colorTextOnOrange: Color = if (isDark) WerewolfDark.colorTextOnOrange else WerewolfLight.colorTextOnOrange
    val colorTextOnYellow: Color = if (isDark) WerewolfDark.colorTextOnYellow else WerewolfLight.colorTextOnYellow
    val colorTextOnGreen: Color = if (isDark) WerewolfDark.colorTextOnGreen else WerewolfLight.colorTextOnGreen
    val colorTextOnTeal: Color = if (isDark) WerewolfDark.colorTextOnTeal else WerewolfLight.colorTextOnTeal
    val colorTextOnBlue: Color = if (isDark) WerewolfDark.colorTextOnBlue else WerewolfLight.colorTextOnBlue
    val colorTextOnPurple: Color = if (isDark) WerewolfDark.colorTextOnPurple else WerewolfLight.colorTextOnPurple
    val colorTextOnPink: Color = if (isDark) WerewolfDark.colorTextOnPink else WerewolfLight.colorTextOnPink
    val colorTextOnChart1: Color = if (isDark) WerewolfDark.colorTextOnChart1 else WerewolfLight.colorTextOnChart1
    val colorTextOnChart2: Color = if (isDark) WerewolfDark.colorTextOnChart2 else WerewolfLight.colorTextOnChart2
    val colorTextOnChart3: Color = if (isDark) WerewolfDark.colorTextOnChart3 else WerewolfLight.colorTextOnChart3
    val colorTextOnChart4: Color = if (isDark) WerewolfDark.colorTextOnChart4 else WerewolfLight.colorTextOnChart4
    val colorTextOnChart5: Color = if (isDark) WerewolfDark.colorTextOnChart5 else WerewolfLight.colorTextOnChart5
    val colorTextOnChart6: Color = if (isDark) WerewolfDark.colorTextOnChart6 else WerewolfLight.colorTextOnChart6
    val colorTextOnChart7: Color = if (isDark) WerewolfDark.colorTextOnChart7 else WerewolfLight.colorTextOnChart7
    val colorTextOnChart8: Color = if (isDark) WerewolfDark.colorTextOnChart8 else WerewolfLight.colorTextOnChart8
    val colorIconPrimary: Color = if (isDark) WerewolfDark.colorIconPrimary else WerewolfLight.colorIconPrimary
    val colorIconSecondary: Color = if (isDark) WerewolfDark.colorIconSecondary else WerewolfLight.colorIconSecondary
    val colorIconDisabled: Color = if (isDark) WerewolfDark.colorIconDisabled else WerewolfLight.colorIconDisabled
    val colorIconAccent: Color = if (isDark) WerewolfDark.colorIconAccent else WerewolfLight.colorIconAccent
    val colorIconOnAccent: Color = if (isDark) WerewolfDark.colorIconOnAccent else WerewolfLight.colorIconOnAccent
    val colorIconOnDanger: Color = if (isDark) WerewolfDark.colorIconOnDanger else WerewolfLight.colorIconOnDanger
    val colorIconOnSuccess: Color = if (isDark) WerewolfDark.colorIconOnSuccess else WerewolfLight.colorIconOnSuccess
    val colorIconOnWarning: Color = if (isDark) WerewolfDark.colorIconOnWarning else WerewolfLight.colorIconOnWarning
    val colorIconOnInfo: Color = if (isDark) WerewolfDark.colorIconOnInfo else WerewolfLight.colorIconOnInfo
    val colorBorderChartMarker: Color = if (isDark) WerewolfDark.colorBorderChartMarker else WerewolfLight.colorBorderChartMarker
    val colorBorder: Color = if (isDark) WerewolfDark.colorBorder else WerewolfLight.colorBorder
    val colorBorderStrong: Color = if (isDark) WerewolfDark.colorBorderStrong else WerewolfLight.colorBorderStrong
    val colorBorderControl: Color = if (isDark) WerewolfDark.colorBorderControl else WerewolfLight.colorBorderControl
    val colorBorderMaterialEdge: Color = if (isDark) WerewolfDark.colorBorderMaterialEdge else WerewolfLight.colorBorderMaterialEdge
    val colorBorderGray: Color = if (isDark) WerewolfDark.colorBorderGray else WerewolfLight.colorBorderGray
    val colorBorderRed: Color = if (isDark) WerewolfDark.colorBorderRed else WerewolfLight.colorBorderRed
    val colorBorderOrange: Color = if (isDark) WerewolfDark.colorBorderOrange else WerewolfLight.colorBorderOrange
    val colorBorderYellow: Color = if (isDark) WerewolfDark.colorBorderYellow else WerewolfLight.colorBorderYellow
    val colorBorderGreen: Color = if (isDark) WerewolfDark.colorBorderGreen else WerewolfLight.colorBorderGreen
    val colorBorderTeal: Color = if (isDark) WerewolfDark.colorBorderTeal else WerewolfLight.colorBorderTeal
    val colorBorderBlue: Color = if (isDark) WerewolfDark.colorBorderBlue else WerewolfLight.colorBorderBlue
    val colorBorderPurple: Color = if (isDark) WerewolfDark.colorBorderPurple else WerewolfLight.colorBorderPurple
    val colorBorderPink: Color = if (isDark) WerewolfDark.colorBorderPink else WerewolfLight.colorBorderPink
    val colorBorderDanger: Color = if (isDark) WerewolfDark.colorBorderDanger else WerewolfLight.colorBorderDanger
    val colorBorderSuccess: Color = if (isDark) WerewolfDark.colorBorderSuccess else WerewolfLight.colorBorderSuccess
    val colorBorderWarning: Color = if (isDark) WerewolfDark.colorBorderWarning else WerewolfLight.colorBorderWarning
    val colorBorderInfo: Color = if (isDark) WerewolfDark.colorBorderInfo else WerewolfLight.colorBorderInfo
    val colorFocusRing: Color = if (isDark) WerewolfDark.colorFocusRing else WerewolfLight.colorFocusRing
    val colorAccent: Color = if (isDark) WerewolfDark.colorAccent else WerewolfLight.colorAccent
    val colorAccentHot: Color = if (isDark) WerewolfDark.colorAccentHot else WerewolfLight.colorAccentHot
    val colorAccentDeep: Color = if (isDark) WerewolfDark.colorAccentDeep else WerewolfLight.colorAccentDeep
    val colorAccentMuted: Color = if (isDark) WerewolfDark.colorAccentMuted else WerewolfLight.colorAccentMuted
    val colorOverlayHover: Color = if (isDark) WerewolfDark.colorOverlayHover else WerewolfLight.colorOverlayHover
    val colorOverlayPressed: Color = if (isDark) WerewolfDark.colorOverlayPressed else WerewolfLight.colorOverlayPressed
    val colorOverlayScrim: Color = if (isDark) WerewolfDark.colorOverlayScrim else WerewolfLight.colorOverlayScrim
    val colorOverlayHoverOnAccent: Color = if (isDark) WerewolfDark.colorOverlayHoverOnAccent else WerewolfLight.colorOverlayHoverOnAccent
    val colorOverlayPressedOnAccent: Color = if (isDark) WerewolfDark.colorOverlayPressedOnAccent else WerewolfLight.colorOverlayPressedOnAccent
    val colorOverlayHoverOnDanger: Color = if (isDark) WerewolfDark.colorOverlayHoverOnDanger else WerewolfLight.colorOverlayHoverOnDanger
    val colorOverlayPressedOnDanger: Color = if (isDark) WerewolfDark.colorOverlayPressedOnDanger else WerewolfLight.colorOverlayPressedOnDanger
    val colorOverlayHoverOnSuccess: Color = if (isDark) WerewolfDark.colorOverlayHoverOnSuccess else WerewolfLight.colorOverlayHoverOnSuccess
    val colorOverlayPressedOnSuccess: Color = if (isDark) WerewolfDark.colorOverlayPressedOnSuccess else WerewolfLight.colorOverlayPressedOnSuccess
    val colorOverlayHoverOnWarning: Color = if (isDark) WerewolfDark.colorOverlayHoverOnWarning else WerewolfLight.colorOverlayHoverOnWarning
    val colorOverlayPressedOnWarning: Color = if (isDark) WerewolfDark.colorOverlayPressedOnWarning else WerewolfLight.colorOverlayPressedOnWarning
    val colorOverlayHoverOnInfo: Color = if (isDark) WerewolfDark.colorOverlayHoverOnInfo else WerewolfLight.colorOverlayHoverOnInfo
    val colorOverlayPressedOnInfo: Color = if (isDark) WerewolfDark.colorOverlayPressedOnInfo else WerewolfLight.colorOverlayPressedOnInfo
    val colorOverlayHighlightOnAccent: Color = if (isDark) WerewolfDark.colorOverlayHighlightOnAccent else WerewolfLight.colorOverlayHighlightOnAccent
    val colorOverlayShadeOnAccent: Color = if (isDark) WerewolfDark.colorOverlayShadeOnAccent else WerewolfLight.colorOverlayShadeOnAccent
    val colorOverlayHighlightOnDanger: Color = if (isDark) WerewolfDark.colorOverlayHighlightOnDanger else WerewolfLight.colorOverlayHighlightOnDanger
    val colorOverlayShadeOnDanger: Color = if (isDark) WerewolfDark.colorOverlayShadeOnDanger else WerewolfLight.colorOverlayShadeOnDanger
    val colorOverlayHighlightOnRaised: Color = if (isDark) WerewolfDark.colorOverlayHighlightOnRaised else WerewolfLight.colorOverlayHighlightOnRaised
    val colorOverlayShadeOnRaised: Color = if (isDark) WerewolfDark.colorOverlayShadeOnRaised else WerewolfLight.colorOverlayShadeOnRaised
    val colorOverlayHighlightOnMaterial: Color = if (isDark) WerewolfDark.colorOverlayHighlightOnMaterial else WerewolfLight.colorOverlayHighlightOnMaterial
    val colorGray: Color = if (isDark) WerewolfDark.colorGray else WerewolfLight.colorGray
    val colorRed: Color = if (isDark) WerewolfDark.colorRed else WerewolfLight.colorRed
    val colorOrange: Color = if (isDark) WerewolfDark.colorOrange else WerewolfLight.colorOrange
    val colorYellow: Color = if (isDark) WerewolfDark.colorYellow else WerewolfLight.colorYellow
    val colorGreen: Color = if (isDark) WerewolfDark.colorGreen else WerewolfLight.colorGreen
    val colorTeal: Color = if (isDark) WerewolfDark.colorTeal else WerewolfLight.colorTeal
    val colorBlue: Color = if (isDark) WerewolfDark.colorBlue else WerewolfLight.colorBlue
    val colorPurple: Color = if (isDark) WerewolfDark.colorPurple else WerewolfLight.colorPurple
    val colorPink: Color = if (isDark) WerewolfDark.colorPink else WerewolfLight.colorPink
    val colorChart1: Color = if (isDark) WerewolfDark.colorChart1 else WerewolfLight.colorChart1
    val colorChart2: Color = if (isDark) WerewolfDark.colorChart2 else WerewolfLight.colorChart2
    val colorChart3: Color = if (isDark) WerewolfDark.colorChart3 else WerewolfLight.colorChart3
    val colorChart4: Color = if (isDark) WerewolfDark.colorChart4 else WerewolfLight.colorChart4
    val colorChart5: Color = if (isDark) WerewolfDark.colorChart5 else WerewolfLight.colorChart5
    val colorChart6: Color = if (isDark) WerewolfDark.colorChart6 else WerewolfLight.colorChart6
    val colorChart7: Color = if (isDark) WerewolfDark.colorChart7 else WerewolfLight.colorChart7
    val colorChart8: Color = if (isDark) WerewolfDark.colorChart8 else WerewolfLight.colorChart8
    val colorChartBand1: Color = if (isDark) WerewolfDark.colorChartBand1 else WerewolfLight.colorChartBand1
    val colorChartBand2: Color = if (isDark) WerewolfDark.colorChartBand2 else WerewolfLight.colorChartBand2
    val colorChartBand3: Color = if (isDark) WerewolfDark.colorChartBand3 else WerewolfLight.colorChartBand3
    val colorChartBand4: Color = if (isDark) WerewolfDark.colorChartBand4 else WerewolfLight.colorChartBand4
    val colorDanger: Color = if (isDark) WerewolfDark.colorDanger else WerewolfLight.colorDanger
    val colorSuccess: Color = if (isDark) WerewolfDark.colorSuccess else WerewolfLight.colorSuccess
    val colorWarning: Color = if (isDark) WerewolfDark.colorWarning else WerewolfLight.colorWarning
    val colorInfo: Color = if (isDark) WerewolfDark.colorInfo else WerewolfLight.colorInfo
    val borderWidth: Dp = if (isDark) WerewolfDark.borderWidth else WerewolfLight.borderWidth
    val outlineWidthFocusRing: Dp = if (isDark) WerewolfDark.outlineWidthFocusRing else WerewolfLight.outlineWidthFocusRing
    val outlineOffsetFocusRing: Dp = if (isDark) WerewolfDark.outlineOffsetFocusRing else WerewolfLight.outlineOffsetFocusRing
    val radiusNone: Dp = if (isDark) WerewolfDark.radiusNone else WerewolfLight.radiusNone
    val radiusInner: Dp = radius?.inner ?: if (isDark) WerewolfDark.radiusInner else WerewolfLight.radiusInner
    val radiusItem: Dp = radius?.item ?: if (isDark) WerewolfDark.radiusItem else WerewolfLight.radiusItem
    val radiusElement: Dp = radius?.element ?: if (isDark) WerewolfDark.radiusElement else WerewolfLight.radiusElement
    val radiusContainer: Dp = radius?.container ?: if (isDark) WerewolfDark.radiusContainer else WerewolfLight.radiusContainer
    val radiusPage: Dp = radius?.page ?: if (isDark) WerewolfDark.radiusPage else WerewolfLight.radiusPage
    val radiusShell: Dp = radius?.shell ?: if (isDark) WerewolfDark.radiusShell else WerewolfLight.radiusShell
    val radiusFull: Dp = if (isDark) WerewolfDark.radiusFull else WerewolfLight.radiusFull
    val cornerSmoothing: Float = radius?.cornerSmoothing ?: if (isDark) WerewolfDark.cornerSmoothing else WerewolfLight.cornerSmoothing
    val sizeElementSm: Dp = if (isDark) WerewolfDark.sizeElementSm else WerewolfLight.sizeElementSm
    val sizeElementMd: Dp = if (isDark) WerewolfDark.sizeElementMd else WerewolfLight.sizeElementMd
    val sizeElementLg: Dp = if (isDark) WerewolfDark.sizeElementLg else WerewolfLight.sizeElementLg
    val sizeElementXl: Dp = if (isDark) WerewolfDark.sizeElementXl else WerewolfLight.sizeElementXl
    val sizeTargetMin: Dp = if (isDark) WerewolfDark.sizeTargetMin else WerewolfLight.sizeTargetMin
    val sizeInlineXs: Dp = if (isDark) WerewolfDark.sizeInlineXs else WerewolfLight.sizeInlineXs
    val sizeInlineSm: Dp = if (isDark) WerewolfDark.sizeInlineSm else WerewolfLight.sizeInlineSm
    val sizeInlineMd: Dp = if (isDark) WerewolfDark.sizeInlineMd else WerewolfLight.sizeInlineMd
    val sizeIconSm: Dp = if (isDark) WerewolfDark.sizeIconSm else WerewolfLight.sizeIconSm
    val sizeIconMd: Dp = if (isDark) WerewolfDark.sizeIconMd else WerewolfLight.sizeIconMd
    val sizeIconLg: Dp = if (isDark) WerewolfDark.sizeIconLg else WerewolfLight.sizeIconLg
    val sizePanelSidebar: Dp = if (isDark) WerewolfDark.sizePanelSidebar else WerewolfLight.sizePanelSidebar
    val sizePanelPopover: Dp = if (isDark) WerewolfDark.sizePanelPopover else WerewolfLight.sizePanelPopover
    val sizePanelSm: Dp = if (isDark) WerewolfDark.sizePanelSm else WerewolfLight.sizePanelSm
    val sizePanelMd: Dp = if (isDark) WerewolfDark.sizePanelMd else WerewolfLight.sizePanelMd
    val sizePanelLg: Dp = if (isDark) WerewolfDark.sizePanelLg else WerewolfLight.sizePanelLg
    val sizePanelXl: Dp = if (isDark) WerewolfDark.sizePanelXl else WerewolfLight.sizePanelXl
    val spacing2xs: Dp = if (isDark) WerewolfDark.spacing2xs else WerewolfLight.spacing2xs
    val spacingXs: Dp = if (isDark) WerewolfDark.spacingXs else WerewolfLight.spacingXs
    val spacingSm: Dp = if (isDark) WerewolfDark.spacingSm else WerewolfLight.spacingSm
    val spacingMd: Dp = if (isDark) WerewolfDark.spacingMd else WerewolfLight.spacingMd
    val spacingLg: Dp = if (isDark) WerewolfDark.spacingLg else WerewolfLight.spacingLg
    val spacingXl: Dp = if (isDark) WerewolfDark.spacingXl else WerewolfLight.spacingXl
    val spacing2xl: Dp = if (isDark) WerewolfDark.spacing2xl else WerewolfLight.spacing2xl
    val spacing3xl: Dp = if (isDark) WerewolfDark.spacing3xl else WerewolfLight.spacing3xl
    val spacing4xl: Dp = if (isDark) WerewolfDark.spacing4xl else WerewolfLight.spacing4xl
    val spacing5xl: Dp = if (isDark) WerewolfDark.spacing5xl else WerewolfLight.spacing5xl
    val durationFastMs: Int = if (isDark) WerewolfDark.durationFastMs else WerewolfLight.durationFastMs
    val durationMediumMs: Int = if (isDark) WerewolfDark.durationMediumMs else WerewolfLight.durationMediumMs
    val durationSlowMs: Int = if (isDark) WerewolfDark.durationSlowMs else WerewolfLight.durationSlowMs
    val durationTactileMs: Int = if (isDark) WerewolfDark.durationTactileMs else WerewolfLight.durationTactileMs
    val durationSeatMs: Int = if (isDark) WerewolfDark.durationSeatMs else WerewolfLight.durationSeatMs
    val durationLoopMs: Int = if (isDark) WerewolfDark.durationLoopMs else WerewolfLight.durationLoopMs
    val easeStandard: WerewolfEasing = WerewolfEasing(0.2f, 0f, 0f, 1f)
    val easeEnter: WerewolfEasing = WerewolfEasing(0.05f, 0.7f, 0.1f, 1f)
    val easeExit: WerewolfEasing = WerewolfEasing(0.3f, 0f, 0.8f, 0.15f)
    val easeTactile: WerewolfEasing = WerewolfEasing(0.3f, 1.35f, 0.5f, 1f)
    val easeSeat: WerewolfEasing = WerewolfEasing(0.2f, 0.9f, 0.25f, 1f)
    val scalePressed: Float = if (isDark) WerewolfDark.scalePressed else WerewolfLight.scalePressed
    val opacityDisabled: Float = if (isDark) WerewolfDark.opacityDisabled else WerewolfLight.opacityDisabled
    val opacityPending: Float = if (isDark) WerewolfDark.opacityPending else WerewolfLight.opacityPending
    val opacitySubtle: Float = if (isDark) WerewolfDark.opacitySubtle else WerewolfLight.opacitySubtle
    val shadowLow: List<WerewolfShadowLayer> =
        if (isDark) listOf(WerewolfShadowLayer(Color(0x66000000), 0.dp, 1.dp, 3.dp, 0.dp, false), WerewolfShadowLayer(Color(0x1AFFFFFF), 0.dp, 1.dp, 0.dp, 0.dp, true))
        else listOf(WerewolfShadowLayer(Color(0x0F000000), 0.dp, 1.dp, 2.dp, 0.dp, false), WerewolfShadowLayer(Color(0x1A000000), 0.dp, 1.dp, 3.dp, 0.dp, false))
    val shadowMed: List<WerewolfShadowLayer> =
        if (isDark) listOf(WerewolfShadowLayer(Color(0x80000000), 0.dp, 4.dp, 16.dp, 0.dp, false), WerewolfShadowLayer(Color(0x1AFFFFFF), 0.dp, 1.dp, 0.dp, 0.dp, true))
        else listOf(WerewolfShadowLayer(Color(0x0F000000), 0.dp, 2.dp, 4.dp, 0.dp, false), WerewolfShadowLayer(Color(0x1A000000), 0.dp, 8.dp, 16.dp, 0.dp, false))
    val shadowHigh: List<WerewolfShadowLayer> =
        if (isDark) listOf(WerewolfShadowLayer(Color(0x99000000), 0.dp, 16.dp, 40.dp, 0.dp, false), WerewolfShadowLayer(Color(0x1AFFFFFF), 0.dp, 1.dp, 0.dp, 0.dp, true))
        else listOf(WerewolfShadowLayer(Color(0x14000000), 0.dp, 4.dp, 8.dp, 0.dp, false), WerewolfShadowLayer(Color(0x29000000), 0.dp, 24.dp, 48.dp, 0.dp, false))
    val shadowPanel: List<WerewolfShadowLayer> =
        if (isDark) listOf(WerewolfShadowLayer(Color(0x40000000), 0.dp, 1.dp, 2.dp, 0.dp, false), WerewolfShadowLayer(Color(0x0CFFFFFF), 0.dp, 1.dp, 0.dp, 0.dp, true))
        else listOf(WerewolfShadowLayer(Color(0x0A000000), 0.dp, 1.dp, 2.dp, 0.dp, false), WerewolfShadowLayer(Color(0x08000000), 0.dp, 4.dp, 12.dp, -2.dp, false))
    val shadowSeat: List<WerewolfShadowLayer> =
        if (isDark) listOf(WerewolfShadowLayer(Color(0x80000000), 0.dp, 8.dp, 20.dp, -8.dp, false), WerewolfShadowLayer(Color(0x1AFFFFFF), 0.dp, 1.dp, 0.dp, 0.dp, true))
        else listOf(WerewolfShadowLayer(Color(0x14000000), 0.dp, 0.dp, 0.dp, 1.dp, false), WerewolfShadowLayer(Color(0x14000000), 0.dp, 1.dp, 2.dp, 0.dp, false), WerewolfShadowLayer(Color(0x0F000000), 0.dp, 2.dp, 4.dp, -1.dp, false))
    val shadowPicked: List<WerewolfShadowLayer> =
        if (isDark) listOf(WerewolfShadowLayer(Color(0x80000000), 0.dp, 8.dp, 20.dp, -8.dp, false), WerewolfShadowLayer(Color(0x1AFFFFFF), 0.dp, 1.dp, 0.dp, 0.dp, true))
        else listOf(WerewolfShadowLayer(Color(0x00000000), 0.dp, 0.dp, 0.dp, 0.dp, false))
    val shadowGlowAccent: List<WerewolfShadowLayer> =
        if (isDark) listOf(WerewolfShadowLayer(Color(0x47F4F1EC), 0.dp, 0.dp, 7.dp, 0.dp, false), WerewolfShadowLayer(Color(0x21F4F1EC), 0.dp, 0.dp, 14.dp, -2.dp, false))
        else listOf(WerewolfShadowLayer(Color(0x2E111111), 0.dp, 1.dp, 4.dp, 0.dp, false))
    val shadowInset: List<WerewolfShadowLayer> =
        if (isDark) listOf(WerewolfShadowLayer(Color(0xCC000000), 0.dp, 1.dp, 3.dp, 0.dp, true))
        else listOf(WerewolfShadowLayer(Color(0x24000000), 0.dp, 1.dp, 2.dp, 0.dp, true))
    val blurSm: Dp = if (isDark) WerewolfDark.blurSm else WerewolfLight.blurSm
    val blurMd: Dp = if (isDark) WerewolfDark.blurMd else WerewolfLight.blurMd
    val blurLg: Dp = if (isDark) WerewolfDark.blurLg else WerewolfLight.blurLg
    val blurMaterialThin: Dp = if (isDark) WerewolfDark.blurMaterialThin else WerewolfLight.blurMaterialThin
    val blurMaterialThick: Dp = if (isDark) WerewolfDark.blurMaterialThick else WerewolfLight.blurMaterialThick
    val blurMaterialRefract: Dp = if (isDark) WerewolfDark.blurMaterialRefract else WerewolfLight.blurMaterialRefract
    val blurMaterialClear: Dp = if (isDark) WerewolfDark.blurMaterialClear else WerewolfLight.blurMaterialClear
    val blurMaterialChrome: Dp = if (isDark) WerewolfDark.blurMaterialChrome else WerewolfLight.blurMaterialChrome
    val saturateMaterialThin: Float = if (isDark) WerewolfDark.saturateMaterialThin else WerewolfLight.saturateMaterialThin
    val saturateMaterialThick: Float = if (isDark) WerewolfDark.saturateMaterialThick else WerewolfLight.saturateMaterialThick
    val saturateMaterialRefract: Float = if (isDark) WerewolfDark.saturateMaterialRefract else WerewolfLight.saturateMaterialRefract
    val saturateMaterialClear: Float = if (isDark) WerewolfDark.saturateMaterialClear else WerewolfLight.saturateMaterialClear
    val saturateMaterialChrome: Float = if (isDark) WerewolfDark.saturateMaterialChrome else WerewolfLight.saturateMaterialChrome
    val fontFamilySans: String = if (isDark) WerewolfDark.fontFamilySans else WerewolfLight.fontFamilySans
    val fontFamilyMono: String = if (isDark) WerewolfDark.fontFamilyMono else WerewolfLight.fontFamilyMono
    val fontSizeXs: TextUnit = if (isDark) WerewolfDark.fontSizeXs else WerewolfLight.fontSizeXs
    val fontSizeSm: TextUnit = if (isDark) WerewolfDark.fontSizeSm else WerewolfLight.fontSizeSm
    val fontSizeMd: TextUnit = if (isDark) WerewolfDark.fontSizeMd else WerewolfLight.fontSizeMd
    val fontSizeLg: TextUnit = if (isDark) WerewolfDark.fontSizeLg else WerewolfLight.fontSizeLg
    val fontSizeXl: TextUnit = if (isDark) WerewolfDark.fontSizeXl else WerewolfLight.fontSizeXl
    val fontSizeInput: TextUnit = if (isDark) WerewolfDark.fontSizeInput else WerewolfLight.fontSizeInput
    val fontWeightLight: Float = if (isDark) WerewolfDark.fontWeightLight else WerewolfLight.fontWeightLight
    val fontWeightRegular: Float = if (isDark) WerewolfDark.fontWeightRegular else WerewolfLight.fontWeightRegular
    val fontWeightMedium: Float = if (isDark) WerewolfDark.fontWeightMedium else WerewolfLight.fontWeightMedium
    val fontWeightSemibold: Float = if (isDark) WerewolfDark.fontWeightSemibold else WerewolfLight.fontWeightSemibold
    val displaySize: TextUnit = if (isDark) WerewolfDark.displaySize else WerewolfLight.displaySize
    val displayWeight: Float = if (isDark) WerewolfDark.displayWeight else WerewolfLight.displayWeight
    val displayLeading: TextUnit = if (isDark) WerewolfDark.displayLeading else WerewolfLight.displayLeading
    val heading1Size: TextUnit = if (isDark) WerewolfDark.heading1Size else WerewolfLight.heading1Size
    val heading1Weight: Float = if (isDark) WerewolfDark.heading1Weight else WerewolfLight.heading1Weight
    val heading1Leading: TextUnit = if (isDark) WerewolfDark.heading1Leading else WerewolfLight.heading1Leading
    val heading2Size: TextUnit = if (isDark) WerewolfDark.heading2Size else WerewolfLight.heading2Size
    val heading2Weight: Float = if (isDark) WerewolfDark.heading2Weight else WerewolfLight.heading2Weight
    val heading2Leading: TextUnit = if (isDark) WerewolfDark.heading2Leading else WerewolfLight.heading2Leading
    val heading3Size: TextUnit = if (isDark) WerewolfDark.heading3Size else WerewolfLight.heading3Size
    val heading3Weight: Float = if (isDark) WerewolfDark.heading3Weight else WerewolfLight.heading3Weight
    val heading3Leading: TextUnit = if (isDark) WerewolfDark.heading3Leading else WerewolfLight.heading3Leading
    val bodySize: TextUnit = if (isDark) WerewolfDark.bodySize else WerewolfLight.bodySize
    val bodyWeight: Float = if (isDark) WerewolfDark.bodyWeight else WerewolfLight.bodyWeight
    val bodyLeading: TextUnit = if (isDark) WerewolfDark.bodyLeading else WerewolfLight.bodyLeading
    val lineHeightXs: TextUnit = if (isDark) WerewolfDark.lineHeightXs else WerewolfLight.lineHeightXs
    val lineHeightSm: TextUnit = if (isDark) WerewolfDark.lineHeightSm else WerewolfLight.lineHeightSm
    val lineHeightMd: TextUnit = if (isDark) WerewolfDark.lineHeightMd else WerewolfLight.lineHeightMd
    val lineHeightLg: TextUnit = if (isDark) WerewolfDark.lineHeightLg else WerewolfLight.lineHeightLg
    val lineHeightXl: TextUnit = if (isDark) WerewolfDark.lineHeightXl else WerewolfLight.lineHeightXl
    val lineHeightInput: TextUnit = if (isDark) WerewolfDark.lineHeightInput else WerewolfLight.lineHeightInput
    val chartPalette: List<Color> = if (isDark) WerewolfDark.chartPalette else WerewolfLight.chartPalette

    override fun equals(other: Any?): Boolean =
        this === other || (other is WerewolfTokens && isDark == other.isDark && radiusPreset == other.radiusPreset)

    override fun hashCode(): Int = 31 * isDark.hashCode() + (radiusPreset?.hashCode() ?: 0)

    companion object {
        val dark = WerewolfTokens(true)
        val light = WerewolfTokens(false)
    }
}
