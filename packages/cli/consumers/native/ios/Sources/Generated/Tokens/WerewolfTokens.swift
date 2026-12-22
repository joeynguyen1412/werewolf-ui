// Do not edit. Generated from @werewolf-ui/tokens.
import SwiftUI

public struct WerewolfShadowLayer: Equatable, Sendable {
    public let color: Color
    public let x: CGFloat
    public let y: CGFloat
    public let blur: CGFloat
    public let spread: CGFloat
    public let inset: Bool
}

public struct WerewolfEasing: Equatable, Sendable {
    public let x1: Double
    public let y1: Double
    public let x2: Double
    public let y2: Double
}

/// A radius preset chosen at run time, matching the web presets (the `radius-base` names): it replaces the five radius
/// steps and the corner smoothing of the seed. Pass it to `WerewolfRoot(radius:)`.
public enum WerewolfRadius: CaseIterable {
    case sharp
    case `default`
    case round
    case pill
}

extension WerewolfRadius {
    var inner: CGFloat {
        switch self {
        case .sharp: return 2
        case .default: return 6
        case .round: return 6
        case .pill: return 6
        }
    }
    var item: CGFloat {
        switch self {
        case .sharp: return 2
        case .default: return 14
        case .round: return 18
        case .pill: return 18
        }
    }
    var element: CGFloat {
        switch self {
        case .sharp: return 4
        case .default: return 14
        case .round: return 24
        case .pill: return 24
        }
    }
    var container: CGFloat {
        switch self {
        case .sharp: return 6
        case .default: return 20
        case .round: return 24
        case .pill: return 24
        }
    }
    var page: CGFloat {
        switch self {
        case .sharp: return 8
        case .default: return 28
        case .round: return 32
        case .pill: return 32
        }
    }
    var shell: CGFloat {
        switch self {
        case .sharp: return 12
        case .default: return 36
        case .round: return 44
        case .pill: return 44
        }
    }
    var cornerSmoothing: Double {
        switch self {
        case .sharp: return 0
        case .default: return 0.6
        case .round: return 0.6
        case .pill: return 0
        }
    }
}

extension WerewolfRadius: Sendable {}

private final class WerewolfTokensStorage: Sendable {
    let isDark: Bool
    let radius: WerewolfRadius?
    let colorBackgroundPage: Color
    let colorBackgroundSurface: Color
    let colorBackgroundRaised: Color
    let colorBackgroundSunken: Color
    let colorBackgroundInverse: Color
    let colorBackgroundDisabled: Color
    let colorBackgroundSeatTop: Color
    let colorBackgroundSeatBottom: Color
    let colorBackgroundPickedTop: Color
    let colorBackgroundPickedBottom: Color
    let colorBackgroundWell: Color
    let colorBackgroundTrack: Color
    let colorBackgroundKnob: Color
    let colorBackgroundMaterialThin: Color
    let colorBackgroundMaterialThick: Color
    let colorBackgroundMaterialRefract: Color
    let colorBackgroundMaterialClear: Color
    let colorBackgroundMaterialChrome: Color
    let colorBackgroundGray: Color
    let colorBackgroundRed: Color
    let colorBackgroundOrange: Color
    let colorBackgroundYellow: Color
    let colorBackgroundGreen: Color
    let colorBackgroundTeal: Color
    let colorBackgroundBlue: Color
    let colorBackgroundPurple: Color
    let colorBackgroundPink: Color
    let colorBackgroundDanger: Color
    let colorBackgroundSuccess: Color
    let colorBackgroundWarning: Color
    let colorBackgroundInfo: Color
    let colorBackgroundChart1: Color
    let colorBackgroundChart2: Color
    let colorBackgroundChart3: Color
    let colorBackgroundChart4: Color
    let colorBackgroundChart5: Color
    let colorBackgroundChart6: Color
    let colorBackgroundChart7: Color
    let colorBackgroundChart8: Color
    let colorBackgroundChartStrong1: Color
    let colorBackgroundChartStrong2: Color
    let colorBackgroundChartStrong3: Color
    let colorBackgroundChartStrong4: Color
    let colorBackgroundChartStrong5: Color
    let colorBackgroundChartStrong6: Color
    let colorBackgroundChartStrong7: Color
    let colorBackgroundChartStrong8: Color
    let colorTextPrimary: Color
    let colorTextSecondary: Color
    let colorTextTertiary: Color
    let colorTextDisabled: Color
    let colorTextInverse: Color
    let colorTextAccent: Color
    let colorTextOnAccent: Color
    let colorTextOnMuted: Color
    let colorTextGray: Color
    let colorTextRed: Color
    let colorTextOrange: Color
    let colorTextYellow: Color
    let colorTextGreen: Color
    let colorTextTeal: Color
    let colorTextBlue: Color
    let colorTextPurple: Color
    let colorTextPink: Color
    let colorTextDanger: Color
    let colorTextSuccess: Color
    let colorTextWarning: Color
    let colorTextInfo: Color
    let colorTextOnDanger: Color
    let colorTextOnSuccess: Color
    let colorTextOnWarning: Color
    let colorTextOnInfo: Color
    let colorTextOnGray: Color
    let colorTextOnRed: Color
    let colorTextOnOrange: Color
    let colorTextOnYellow: Color
    let colorTextOnGreen: Color
    let colorTextOnTeal: Color
    let colorTextOnBlue: Color
    let colorTextOnPurple: Color
    let colorTextOnPink: Color
    let colorTextOnChart1: Color
    let colorTextOnChart2: Color
    let colorTextOnChart3: Color
    let colorTextOnChart4: Color
    let colorTextOnChart5: Color
    let colorTextOnChart6: Color
    let colorTextOnChart7: Color
    let colorTextOnChart8: Color
    let colorIconPrimary: Color
    let colorIconSecondary: Color
    let colorIconDisabled: Color
    let colorIconAccent: Color
    let colorIconOnAccent: Color
    let colorIconOnDanger: Color
    let colorIconOnSuccess: Color
    let colorIconOnWarning: Color
    let colorIconOnInfo: Color
    let colorBorderChartMarker: Color
    let colorBorder: Color
    let colorBorderStrong: Color
    let colorBorderControl: Color
    let colorBorderMaterialEdge: Color
    let colorBorderGray: Color
    let colorBorderRed: Color
    let colorBorderOrange: Color
    let colorBorderYellow: Color
    let colorBorderGreen: Color
    let colorBorderTeal: Color
    let colorBorderBlue: Color
    let colorBorderPurple: Color
    let colorBorderPink: Color
    let colorBorderDanger: Color
    let colorBorderSuccess: Color
    let colorBorderWarning: Color
    let colorBorderInfo: Color
    let colorFocusRing: Color
    let colorAccent: Color
    let colorAccentHot: Color
    let colorAccentDeep: Color
    let colorAccentMuted: Color
    let colorOverlayHover: Color
    let colorOverlayPressed: Color
    let colorOverlayScrim: Color
    let colorOverlayHoverOnAccent: Color
    let colorOverlayPressedOnAccent: Color
    let colorOverlayHoverOnDanger: Color
    let colorOverlayPressedOnDanger: Color
    let colorOverlayHoverOnSuccess: Color
    let colorOverlayPressedOnSuccess: Color
    let colorOverlayHoverOnWarning: Color
    let colorOverlayPressedOnWarning: Color
    let colorOverlayHoverOnInfo: Color
    let colorOverlayPressedOnInfo: Color
    let colorOverlayHighlightOnAccent: Color
    let colorOverlayShadeOnAccent: Color
    let colorOverlayHighlightOnDanger: Color
    let colorOverlayShadeOnDanger: Color
    let colorOverlayHighlightOnRaised: Color
    let colorOverlayShadeOnRaised: Color
    let colorOverlayHighlightOnMaterial: Color
    let colorGray: Color
    let colorRed: Color
    let colorOrange: Color
    let colorYellow: Color
    let colorGreen: Color
    let colorTeal: Color
    let colorBlue: Color
    let colorPurple: Color
    let colorPink: Color
    let colorChart1: Color
    let colorChart2: Color
    let colorChart3: Color
    let colorChart4: Color
    let colorChart5: Color
    let colorChart6: Color
    let colorChart7: Color
    let colorChart8: Color
    let colorChartBand1: Color
    let colorChartBand2: Color
    let colorChartBand3: Color
    let colorChartBand4: Color
    let colorDanger: Color
    let colorSuccess: Color
    let colorWarning: Color
    let colorInfo: Color
    let borderWidth: CGFloat
    let outlineWidthFocusRing: CGFloat
    let outlineOffsetFocusRing: CGFloat
    let radiusNone: CGFloat
    let radiusInner: CGFloat
    let radiusItem: CGFloat
    let radiusElement: CGFloat
    let radiusContainer: CGFloat
    let radiusPage: CGFloat
    let radiusShell: CGFloat
    let radiusFull: CGFloat
    let cornerSmoothing: Double
    let sizeElementSm: CGFloat
    let sizeElementMd: CGFloat
    let sizeElementLg: CGFloat
    let sizeElementXl: CGFloat
    let sizeTargetMin: CGFloat
    let sizeInlineXs: CGFloat
    let sizeInlineSm: CGFloat
    let sizeInlineMd: CGFloat
    let sizeIconSm: CGFloat
    let sizeIconMd: CGFloat
    let sizeIconLg: CGFloat
    let sizePanelSidebar: CGFloat
    let sizePanelPopover: CGFloat
    let sizePanelSm: CGFloat
    let sizePanelMd: CGFloat
    let sizePanelLg: CGFloat
    let sizePanelXl: CGFloat
    let spacing2xs: CGFloat
    let spacingXs: CGFloat
    let spacingSm: CGFloat
    let spacingMd: CGFloat
    let spacingLg: CGFloat
    let spacingXl: CGFloat
    let spacing2xl: CGFloat
    let spacing3xl: CGFloat
    let spacing4xl: CGFloat
    let spacing5xl: CGFloat
    let durationFast: TimeInterval
    let durationMedium: TimeInterval
    let durationSlow: TimeInterval
    let durationTactile: TimeInterval
    let durationSeat: TimeInterval
    let durationLoop: TimeInterval
    let easeStandard: WerewolfEasing
    let easeEnter: WerewolfEasing
    let easeExit: WerewolfEasing
    let easeTactile: WerewolfEasing
    let easeSeat: WerewolfEasing
    let scalePressed: Double
    let opacityDisabled: Double
    let opacityPending: Double
    let opacitySubtle: Double
    let shadowLow: [WerewolfShadowLayer]
    let shadowMed: [WerewolfShadowLayer]
    let shadowHigh: [WerewolfShadowLayer]
    let shadowPanel: [WerewolfShadowLayer]
    let shadowSeat: [WerewolfShadowLayer]
    let shadowPicked: [WerewolfShadowLayer]
    let shadowGlowAccent: [WerewolfShadowLayer]
    let shadowInset: [WerewolfShadowLayer]
    let blurSm: CGFloat
    let blurMd: CGFloat
    let blurLg: CGFloat
    let blurMaterialThin: CGFloat
    let blurMaterialThick: CGFloat
    let blurMaterialRefract: CGFloat
    let blurMaterialClear: CGFloat
    let blurMaterialChrome: CGFloat
    let saturateMaterialThin: Double
    let saturateMaterialThick: Double
    let saturateMaterialRefract: Double
    let saturateMaterialClear: Double
    let saturateMaterialChrome: Double
    let fontFamilySans: String
    let fontFamilyMono: String
    let fontSizeXs: CGFloat
    let fontSizeSm: CGFloat
    let fontSizeMd: CGFloat
    let fontSizeLg: CGFloat
    let fontSizeXl: CGFloat
    let fontSizeInput: CGFloat
    let fontWeightLight: Double
    let fontWeightRegular: Double
    let fontWeightMedium: Double
    let fontWeightSemibold: Double
    let displaySize: CGFloat
    let displayWeight: Double
    let displayLeading: CGFloat
    let heading1Size: CGFloat
    let heading1Weight: Double
    let heading1Leading: CGFloat
    let heading2Size: CGFloat
    let heading2Weight: Double
    let heading2Leading: CGFloat
    let heading3Size: CGFloat
    let heading3Weight: Double
    let heading3Leading: CGFloat
    let bodySize: CGFloat
    let bodyWeight: Double
    let bodyLeading: CGFloat
    let lineHeightXs: CGFloat
    let lineHeightSm: CGFloat
    let lineHeightMd: CGFloat
    let lineHeightLg: CGFloat
    let lineHeightXl: CGFloat
    let lineHeightInput: CGFloat
    let chartPalette: [Color]

    init(isDark: Bool, radius: WerewolfRadius? = nil) {
        self.isDark = isDark
        self.radius = radius
        colorBackgroundPage = isDark ? WerewolfDark.colorBackgroundPage : WerewolfLight.colorBackgroundPage
        colorBackgroundSurface = isDark ? WerewolfDark.colorBackgroundSurface : WerewolfLight.colorBackgroundSurface
        colorBackgroundRaised = isDark ? WerewolfDark.colorBackgroundRaised : WerewolfLight.colorBackgroundRaised
        colorBackgroundSunken = isDark ? WerewolfDark.colorBackgroundSunken : WerewolfLight.colorBackgroundSunken
        colorBackgroundInverse = isDark ? WerewolfDark.colorBackgroundInverse : WerewolfLight.colorBackgroundInverse
        colorBackgroundDisabled = isDark ? WerewolfDark.colorBackgroundDisabled : WerewolfLight.colorBackgroundDisabled
        colorBackgroundSeatTop = isDark ? WerewolfDark.colorBackgroundSeatTop : WerewolfLight.colorBackgroundSeatTop
        colorBackgroundSeatBottom = isDark ? WerewolfDark.colorBackgroundSeatBottom : WerewolfLight.colorBackgroundSeatBottom
        colorBackgroundPickedTop = isDark ? WerewolfDark.colorBackgroundPickedTop : WerewolfLight.colorBackgroundPickedTop
        colorBackgroundPickedBottom = isDark ? WerewolfDark.colorBackgroundPickedBottom : WerewolfLight.colorBackgroundPickedBottom
        colorBackgroundWell = isDark ? WerewolfDark.colorBackgroundWell : WerewolfLight.colorBackgroundWell
        colorBackgroundTrack = isDark ? WerewolfDark.colorBackgroundTrack : WerewolfLight.colorBackgroundTrack
        colorBackgroundKnob = isDark ? WerewolfDark.colorBackgroundKnob : WerewolfLight.colorBackgroundKnob
        colorBackgroundMaterialThin = isDark ? WerewolfDark.colorBackgroundMaterialThin : WerewolfLight.colorBackgroundMaterialThin
        colorBackgroundMaterialThick = isDark ? WerewolfDark.colorBackgroundMaterialThick : WerewolfLight.colorBackgroundMaterialThick
        colorBackgroundMaterialRefract = isDark ? WerewolfDark.colorBackgroundMaterialRefract : WerewolfLight.colorBackgroundMaterialRefract
        colorBackgroundMaterialClear = isDark ? WerewolfDark.colorBackgroundMaterialClear : WerewolfLight.colorBackgroundMaterialClear
        colorBackgroundMaterialChrome = isDark ? WerewolfDark.colorBackgroundMaterialChrome : WerewolfLight.colorBackgroundMaterialChrome
        colorBackgroundGray = isDark ? WerewolfDark.colorBackgroundGray : WerewolfLight.colorBackgroundGray
        colorBackgroundRed = isDark ? WerewolfDark.colorBackgroundRed : WerewolfLight.colorBackgroundRed
        colorBackgroundOrange = isDark ? WerewolfDark.colorBackgroundOrange : WerewolfLight.colorBackgroundOrange
        colorBackgroundYellow = isDark ? WerewolfDark.colorBackgroundYellow : WerewolfLight.colorBackgroundYellow
        colorBackgroundGreen = isDark ? WerewolfDark.colorBackgroundGreen : WerewolfLight.colorBackgroundGreen
        colorBackgroundTeal = isDark ? WerewolfDark.colorBackgroundTeal : WerewolfLight.colorBackgroundTeal
        colorBackgroundBlue = isDark ? WerewolfDark.colorBackgroundBlue : WerewolfLight.colorBackgroundBlue
        colorBackgroundPurple = isDark ? WerewolfDark.colorBackgroundPurple : WerewolfLight.colorBackgroundPurple
        colorBackgroundPink = isDark ? WerewolfDark.colorBackgroundPink : WerewolfLight.colorBackgroundPink
        colorBackgroundDanger = isDark ? WerewolfDark.colorBackgroundDanger : WerewolfLight.colorBackgroundDanger
        colorBackgroundSuccess = isDark ? WerewolfDark.colorBackgroundSuccess : WerewolfLight.colorBackgroundSuccess
        colorBackgroundWarning = isDark ? WerewolfDark.colorBackgroundWarning : WerewolfLight.colorBackgroundWarning
        colorBackgroundInfo = isDark ? WerewolfDark.colorBackgroundInfo : WerewolfLight.colorBackgroundInfo
        colorBackgroundChart1 = isDark ? WerewolfDark.colorBackgroundChart1 : WerewolfLight.colorBackgroundChart1
        colorBackgroundChart2 = isDark ? WerewolfDark.colorBackgroundChart2 : WerewolfLight.colorBackgroundChart2
        colorBackgroundChart3 = isDark ? WerewolfDark.colorBackgroundChart3 : WerewolfLight.colorBackgroundChart3
        colorBackgroundChart4 = isDark ? WerewolfDark.colorBackgroundChart4 : WerewolfLight.colorBackgroundChart4
        colorBackgroundChart5 = isDark ? WerewolfDark.colorBackgroundChart5 : WerewolfLight.colorBackgroundChart5
        colorBackgroundChart6 = isDark ? WerewolfDark.colorBackgroundChart6 : WerewolfLight.colorBackgroundChart6
        colorBackgroundChart7 = isDark ? WerewolfDark.colorBackgroundChart7 : WerewolfLight.colorBackgroundChart7
        colorBackgroundChart8 = isDark ? WerewolfDark.colorBackgroundChart8 : WerewolfLight.colorBackgroundChart8
        colorBackgroundChartStrong1 = isDark ? WerewolfDark.colorBackgroundChartStrong1 : WerewolfLight.colorBackgroundChartStrong1
        colorBackgroundChartStrong2 = isDark ? WerewolfDark.colorBackgroundChartStrong2 : WerewolfLight.colorBackgroundChartStrong2
        colorBackgroundChartStrong3 = isDark ? WerewolfDark.colorBackgroundChartStrong3 : WerewolfLight.colorBackgroundChartStrong3
        colorBackgroundChartStrong4 = isDark ? WerewolfDark.colorBackgroundChartStrong4 : WerewolfLight.colorBackgroundChartStrong4
        colorBackgroundChartStrong5 = isDark ? WerewolfDark.colorBackgroundChartStrong5 : WerewolfLight.colorBackgroundChartStrong5
        colorBackgroundChartStrong6 = isDark ? WerewolfDark.colorBackgroundChartStrong6 : WerewolfLight.colorBackgroundChartStrong6
        colorBackgroundChartStrong7 = isDark ? WerewolfDark.colorBackgroundChartStrong7 : WerewolfLight.colorBackgroundChartStrong7
        colorBackgroundChartStrong8 = isDark ? WerewolfDark.colorBackgroundChartStrong8 : WerewolfLight.colorBackgroundChartStrong8
        colorTextPrimary = isDark ? WerewolfDark.colorTextPrimary : WerewolfLight.colorTextPrimary
        colorTextSecondary = isDark ? WerewolfDark.colorTextSecondary : WerewolfLight.colorTextSecondary
        colorTextTertiary = isDark ? WerewolfDark.colorTextTertiary : WerewolfLight.colorTextTertiary
        colorTextDisabled = isDark ? WerewolfDark.colorTextDisabled : WerewolfLight.colorTextDisabled
        colorTextInverse = isDark ? WerewolfDark.colorTextInverse : WerewolfLight.colorTextInverse
        colorTextAccent = isDark ? WerewolfDark.colorTextAccent : WerewolfLight.colorTextAccent
        colorTextOnAccent = isDark ? WerewolfDark.colorTextOnAccent : WerewolfLight.colorTextOnAccent
        colorTextOnMuted = isDark ? WerewolfDark.colorTextOnMuted : WerewolfLight.colorTextOnMuted
        colorTextGray = isDark ? WerewolfDark.colorTextGray : WerewolfLight.colorTextGray
        colorTextRed = isDark ? WerewolfDark.colorTextRed : WerewolfLight.colorTextRed
        colorTextOrange = isDark ? WerewolfDark.colorTextOrange : WerewolfLight.colorTextOrange
        colorTextYellow = isDark ? WerewolfDark.colorTextYellow : WerewolfLight.colorTextYellow
        colorTextGreen = isDark ? WerewolfDark.colorTextGreen : WerewolfLight.colorTextGreen
        colorTextTeal = isDark ? WerewolfDark.colorTextTeal : WerewolfLight.colorTextTeal
        colorTextBlue = isDark ? WerewolfDark.colorTextBlue : WerewolfLight.colorTextBlue
        colorTextPurple = isDark ? WerewolfDark.colorTextPurple : WerewolfLight.colorTextPurple
        colorTextPink = isDark ? WerewolfDark.colorTextPink : WerewolfLight.colorTextPink
        colorTextDanger = isDark ? WerewolfDark.colorTextDanger : WerewolfLight.colorTextDanger
        colorTextSuccess = isDark ? WerewolfDark.colorTextSuccess : WerewolfLight.colorTextSuccess
        colorTextWarning = isDark ? WerewolfDark.colorTextWarning : WerewolfLight.colorTextWarning
        colorTextInfo = isDark ? WerewolfDark.colorTextInfo : WerewolfLight.colorTextInfo
        colorTextOnDanger = isDark ? WerewolfDark.colorTextOnDanger : WerewolfLight.colorTextOnDanger
        colorTextOnSuccess = isDark ? WerewolfDark.colorTextOnSuccess : WerewolfLight.colorTextOnSuccess
        colorTextOnWarning = isDark ? WerewolfDark.colorTextOnWarning : WerewolfLight.colorTextOnWarning
        colorTextOnInfo = isDark ? WerewolfDark.colorTextOnInfo : WerewolfLight.colorTextOnInfo
        colorTextOnGray = isDark ? WerewolfDark.colorTextOnGray : WerewolfLight.colorTextOnGray
        colorTextOnRed = isDark ? WerewolfDark.colorTextOnRed : WerewolfLight.colorTextOnRed
        colorTextOnOrange = isDark ? WerewolfDark.colorTextOnOrange : WerewolfLight.colorTextOnOrange
        colorTextOnYellow = isDark ? WerewolfDark.colorTextOnYellow : WerewolfLight.colorTextOnYellow
        colorTextOnGreen = isDark ? WerewolfDark.colorTextOnGreen : WerewolfLight.colorTextOnGreen
        colorTextOnTeal = isDark ? WerewolfDark.colorTextOnTeal : WerewolfLight.colorTextOnTeal
        colorTextOnBlue = isDark ? WerewolfDark.colorTextOnBlue : WerewolfLight.colorTextOnBlue
        colorTextOnPurple = isDark ? WerewolfDark.colorTextOnPurple : WerewolfLight.colorTextOnPurple
        colorTextOnPink = isDark ? WerewolfDark.colorTextOnPink : WerewolfLight.colorTextOnPink
        colorTextOnChart1 = isDark ? WerewolfDark.colorTextOnChart1 : WerewolfLight.colorTextOnChart1
        colorTextOnChart2 = isDark ? WerewolfDark.colorTextOnChart2 : WerewolfLight.colorTextOnChart2
        colorTextOnChart3 = isDark ? WerewolfDark.colorTextOnChart3 : WerewolfLight.colorTextOnChart3
        colorTextOnChart4 = isDark ? WerewolfDark.colorTextOnChart4 : WerewolfLight.colorTextOnChart4
        colorTextOnChart5 = isDark ? WerewolfDark.colorTextOnChart5 : WerewolfLight.colorTextOnChart5
        colorTextOnChart6 = isDark ? WerewolfDark.colorTextOnChart6 : WerewolfLight.colorTextOnChart6
        colorTextOnChart7 = isDark ? WerewolfDark.colorTextOnChart7 : WerewolfLight.colorTextOnChart7
        colorTextOnChart8 = isDark ? WerewolfDark.colorTextOnChart8 : WerewolfLight.colorTextOnChart8
        colorIconPrimary = isDark ? WerewolfDark.colorIconPrimary : WerewolfLight.colorIconPrimary
        colorIconSecondary = isDark ? WerewolfDark.colorIconSecondary : WerewolfLight.colorIconSecondary
        colorIconDisabled = isDark ? WerewolfDark.colorIconDisabled : WerewolfLight.colorIconDisabled
        colorIconAccent = isDark ? WerewolfDark.colorIconAccent : WerewolfLight.colorIconAccent
        colorIconOnAccent = isDark ? WerewolfDark.colorIconOnAccent : WerewolfLight.colorIconOnAccent
        colorIconOnDanger = isDark ? WerewolfDark.colorIconOnDanger : WerewolfLight.colorIconOnDanger
        colorIconOnSuccess = isDark ? WerewolfDark.colorIconOnSuccess : WerewolfLight.colorIconOnSuccess
        colorIconOnWarning = isDark ? WerewolfDark.colorIconOnWarning : WerewolfLight.colorIconOnWarning
        colorIconOnInfo = isDark ? WerewolfDark.colorIconOnInfo : WerewolfLight.colorIconOnInfo
        colorBorderChartMarker = isDark ? WerewolfDark.colorBorderChartMarker : WerewolfLight.colorBorderChartMarker
        colorBorder = isDark ? WerewolfDark.colorBorder : WerewolfLight.colorBorder
        colorBorderStrong = isDark ? WerewolfDark.colorBorderStrong : WerewolfLight.colorBorderStrong
        colorBorderControl = isDark ? WerewolfDark.colorBorderControl : WerewolfLight.colorBorderControl
        colorBorderMaterialEdge = isDark ? WerewolfDark.colorBorderMaterialEdge : WerewolfLight.colorBorderMaterialEdge
        colorBorderGray = isDark ? WerewolfDark.colorBorderGray : WerewolfLight.colorBorderGray
        colorBorderRed = isDark ? WerewolfDark.colorBorderRed : WerewolfLight.colorBorderRed
        colorBorderOrange = isDark ? WerewolfDark.colorBorderOrange : WerewolfLight.colorBorderOrange
        colorBorderYellow = isDark ? WerewolfDark.colorBorderYellow : WerewolfLight.colorBorderYellow
        colorBorderGreen = isDark ? WerewolfDark.colorBorderGreen : WerewolfLight.colorBorderGreen
        colorBorderTeal = isDark ? WerewolfDark.colorBorderTeal : WerewolfLight.colorBorderTeal
        colorBorderBlue = isDark ? WerewolfDark.colorBorderBlue : WerewolfLight.colorBorderBlue
        colorBorderPurple = isDark ? WerewolfDark.colorBorderPurple : WerewolfLight.colorBorderPurple
        colorBorderPink = isDark ? WerewolfDark.colorBorderPink : WerewolfLight.colorBorderPink
        colorBorderDanger = isDark ? WerewolfDark.colorBorderDanger : WerewolfLight.colorBorderDanger
        colorBorderSuccess = isDark ? WerewolfDark.colorBorderSuccess : WerewolfLight.colorBorderSuccess
        colorBorderWarning = isDark ? WerewolfDark.colorBorderWarning : WerewolfLight.colorBorderWarning
        colorBorderInfo = isDark ? WerewolfDark.colorBorderInfo : WerewolfLight.colorBorderInfo
        colorFocusRing = isDark ? WerewolfDark.colorFocusRing : WerewolfLight.colorFocusRing
        colorAccent = isDark ? WerewolfDark.colorAccent : WerewolfLight.colorAccent
        colorAccentHot = isDark ? WerewolfDark.colorAccentHot : WerewolfLight.colorAccentHot
        colorAccentDeep = isDark ? WerewolfDark.colorAccentDeep : WerewolfLight.colorAccentDeep
        colorAccentMuted = isDark ? WerewolfDark.colorAccentMuted : WerewolfLight.colorAccentMuted
        colorOverlayHover = isDark ? WerewolfDark.colorOverlayHover : WerewolfLight.colorOverlayHover
        colorOverlayPressed = isDark ? WerewolfDark.colorOverlayPressed : WerewolfLight.colorOverlayPressed
        colorOverlayScrim = isDark ? WerewolfDark.colorOverlayScrim : WerewolfLight.colorOverlayScrim
        colorOverlayHoverOnAccent = isDark ? WerewolfDark.colorOverlayHoverOnAccent : WerewolfLight.colorOverlayHoverOnAccent
        colorOverlayPressedOnAccent = isDark ? WerewolfDark.colorOverlayPressedOnAccent : WerewolfLight.colorOverlayPressedOnAccent
        colorOverlayHoverOnDanger = isDark ? WerewolfDark.colorOverlayHoverOnDanger : WerewolfLight.colorOverlayHoverOnDanger
        colorOverlayPressedOnDanger = isDark ? WerewolfDark.colorOverlayPressedOnDanger : WerewolfLight.colorOverlayPressedOnDanger
        colorOverlayHoverOnSuccess = isDark ? WerewolfDark.colorOverlayHoverOnSuccess : WerewolfLight.colorOverlayHoverOnSuccess
        colorOverlayPressedOnSuccess = isDark ? WerewolfDark.colorOverlayPressedOnSuccess : WerewolfLight.colorOverlayPressedOnSuccess
        colorOverlayHoverOnWarning = isDark ? WerewolfDark.colorOverlayHoverOnWarning : WerewolfLight.colorOverlayHoverOnWarning
        colorOverlayPressedOnWarning = isDark ? WerewolfDark.colorOverlayPressedOnWarning : WerewolfLight.colorOverlayPressedOnWarning
        colorOverlayHoverOnInfo = isDark ? WerewolfDark.colorOverlayHoverOnInfo : WerewolfLight.colorOverlayHoverOnInfo
        colorOverlayPressedOnInfo = isDark ? WerewolfDark.colorOverlayPressedOnInfo : WerewolfLight.colorOverlayPressedOnInfo
        colorOverlayHighlightOnAccent = isDark ? WerewolfDark.colorOverlayHighlightOnAccent : WerewolfLight.colorOverlayHighlightOnAccent
        colorOverlayShadeOnAccent = isDark ? WerewolfDark.colorOverlayShadeOnAccent : WerewolfLight.colorOverlayShadeOnAccent
        colorOverlayHighlightOnDanger = isDark ? WerewolfDark.colorOverlayHighlightOnDanger : WerewolfLight.colorOverlayHighlightOnDanger
        colorOverlayShadeOnDanger = isDark ? WerewolfDark.colorOverlayShadeOnDanger : WerewolfLight.colorOverlayShadeOnDanger
        colorOverlayHighlightOnRaised = isDark ? WerewolfDark.colorOverlayHighlightOnRaised : WerewolfLight.colorOverlayHighlightOnRaised
        colorOverlayShadeOnRaised = isDark ? WerewolfDark.colorOverlayShadeOnRaised : WerewolfLight.colorOverlayShadeOnRaised
        colorOverlayHighlightOnMaterial = isDark ? WerewolfDark.colorOverlayHighlightOnMaterial : WerewolfLight.colorOverlayHighlightOnMaterial
        colorGray = isDark ? WerewolfDark.colorGray : WerewolfLight.colorGray
        colorRed = isDark ? WerewolfDark.colorRed : WerewolfLight.colorRed
        colorOrange = isDark ? WerewolfDark.colorOrange : WerewolfLight.colorOrange
        colorYellow = isDark ? WerewolfDark.colorYellow : WerewolfLight.colorYellow
        colorGreen = isDark ? WerewolfDark.colorGreen : WerewolfLight.colorGreen
        colorTeal = isDark ? WerewolfDark.colorTeal : WerewolfLight.colorTeal
        colorBlue = isDark ? WerewolfDark.colorBlue : WerewolfLight.colorBlue
        colorPurple = isDark ? WerewolfDark.colorPurple : WerewolfLight.colorPurple
        colorPink = isDark ? WerewolfDark.colorPink : WerewolfLight.colorPink
        colorChart1 = isDark ? WerewolfDark.colorChart1 : WerewolfLight.colorChart1
        colorChart2 = isDark ? WerewolfDark.colorChart2 : WerewolfLight.colorChart2
        colorChart3 = isDark ? WerewolfDark.colorChart3 : WerewolfLight.colorChart3
        colorChart4 = isDark ? WerewolfDark.colorChart4 : WerewolfLight.colorChart4
        colorChart5 = isDark ? WerewolfDark.colorChart5 : WerewolfLight.colorChart5
        colorChart6 = isDark ? WerewolfDark.colorChart6 : WerewolfLight.colorChart6
        colorChart7 = isDark ? WerewolfDark.colorChart7 : WerewolfLight.colorChart7
        colorChart8 = isDark ? WerewolfDark.colorChart8 : WerewolfLight.colorChart8
        colorChartBand1 = isDark ? WerewolfDark.colorChartBand1 : WerewolfLight.colorChartBand1
        colorChartBand2 = isDark ? WerewolfDark.colorChartBand2 : WerewolfLight.colorChartBand2
        colorChartBand3 = isDark ? WerewolfDark.colorChartBand3 : WerewolfLight.colorChartBand3
        colorChartBand4 = isDark ? WerewolfDark.colorChartBand4 : WerewolfLight.colorChartBand4
        colorDanger = isDark ? WerewolfDark.colorDanger : WerewolfLight.colorDanger
        colorSuccess = isDark ? WerewolfDark.colorSuccess : WerewolfLight.colorSuccess
        colorWarning = isDark ? WerewolfDark.colorWarning : WerewolfLight.colorWarning
        colorInfo = isDark ? WerewolfDark.colorInfo : WerewolfLight.colorInfo
        borderWidth = isDark ? WerewolfDark.borderWidth : WerewolfLight.borderWidth
        outlineWidthFocusRing = isDark ? WerewolfDark.outlineWidthFocusRing : WerewolfLight.outlineWidthFocusRing
        outlineOffsetFocusRing = isDark ? WerewolfDark.outlineOffsetFocusRing : WerewolfLight.outlineOffsetFocusRing
        radiusNone = isDark ? WerewolfDark.radiusNone : WerewolfLight.radiusNone
        radiusInner = radius?.inner ?? (isDark ? WerewolfDark.radiusInner : WerewolfLight.radiusInner)
        radiusItem = radius?.item ?? (isDark ? WerewolfDark.radiusItem : WerewolfLight.radiusItem)
        radiusElement = radius?.element ?? (isDark ? WerewolfDark.radiusElement : WerewolfLight.radiusElement)
        radiusContainer = radius?.container ?? (isDark ? WerewolfDark.radiusContainer : WerewolfLight.radiusContainer)
        radiusPage = radius?.page ?? (isDark ? WerewolfDark.radiusPage : WerewolfLight.radiusPage)
        radiusShell = radius?.shell ?? (isDark ? WerewolfDark.radiusShell : WerewolfLight.radiusShell)
        radiusFull = isDark ? WerewolfDark.radiusFull : WerewolfLight.radiusFull
        cornerSmoothing = radius?.cornerSmoothing ?? (isDark ? WerewolfDark.cornerSmoothing : WerewolfLight.cornerSmoothing)
        sizeElementSm = isDark ? WerewolfDark.sizeElementSm : WerewolfLight.sizeElementSm
        sizeElementMd = isDark ? WerewolfDark.sizeElementMd : WerewolfLight.sizeElementMd
        sizeElementLg = isDark ? WerewolfDark.sizeElementLg : WerewolfLight.sizeElementLg
        sizeElementXl = isDark ? WerewolfDark.sizeElementXl : WerewolfLight.sizeElementXl
        sizeTargetMin = isDark ? WerewolfDark.sizeTargetMin : WerewolfLight.sizeTargetMin
        sizeInlineXs = isDark ? WerewolfDark.sizeInlineXs : WerewolfLight.sizeInlineXs
        sizeInlineSm = isDark ? WerewolfDark.sizeInlineSm : WerewolfLight.sizeInlineSm
        sizeInlineMd = isDark ? WerewolfDark.sizeInlineMd : WerewolfLight.sizeInlineMd
        sizeIconSm = isDark ? WerewolfDark.sizeIconSm : WerewolfLight.sizeIconSm
        sizeIconMd = isDark ? WerewolfDark.sizeIconMd : WerewolfLight.sizeIconMd
        sizeIconLg = isDark ? WerewolfDark.sizeIconLg : WerewolfLight.sizeIconLg
        sizePanelSidebar = isDark ? WerewolfDark.sizePanelSidebar : WerewolfLight.sizePanelSidebar
        sizePanelPopover = isDark ? WerewolfDark.sizePanelPopover : WerewolfLight.sizePanelPopover
        sizePanelSm = isDark ? WerewolfDark.sizePanelSm : WerewolfLight.sizePanelSm
        sizePanelMd = isDark ? WerewolfDark.sizePanelMd : WerewolfLight.sizePanelMd
        sizePanelLg = isDark ? WerewolfDark.sizePanelLg : WerewolfLight.sizePanelLg
        sizePanelXl = isDark ? WerewolfDark.sizePanelXl : WerewolfLight.sizePanelXl
        spacing2xs = isDark ? WerewolfDark.spacing2xs : WerewolfLight.spacing2xs
        spacingXs = isDark ? WerewolfDark.spacingXs : WerewolfLight.spacingXs
        spacingSm = isDark ? WerewolfDark.spacingSm : WerewolfLight.spacingSm
        spacingMd = isDark ? WerewolfDark.spacingMd : WerewolfLight.spacingMd
        spacingLg = isDark ? WerewolfDark.spacingLg : WerewolfLight.spacingLg
        spacingXl = isDark ? WerewolfDark.spacingXl : WerewolfLight.spacingXl
        spacing2xl = isDark ? WerewolfDark.spacing2xl : WerewolfLight.spacing2xl
        spacing3xl = isDark ? WerewolfDark.spacing3xl : WerewolfLight.spacing3xl
        spacing4xl = isDark ? WerewolfDark.spacing4xl : WerewolfLight.spacing4xl
        spacing5xl = isDark ? WerewolfDark.spacing5xl : WerewolfLight.spacing5xl
        durationFast = isDark ? WerewolfDark.durationFast : WerewolfLight.durationFast
        durationMedium = isDark ? WerewolfDark.durationMedium : WerewolfLight.durationMedium
        durationSlow = isDark ? WerewolfDark.durationSlow : WerewolfLight.durationSlow
        durationTactile = isDark ? WerewolfDark.durationTactile : WerewolfLight.durationTactile
        durationSeat = isDark ? WerewolfDark.durationSeat : WerewolfLight.durationSeat
        durationLoop = isDark ? WerewolfDark.durationLoop : WerewolfLight.durationLoop
        easeStandard = WerewolfEasing(x1: 0.2, y1: 0, x2: 0, y2: 1)
        easeEnter = WerewolfEasing(x1: 0.05, y1: 0.7, x2: 0.1, y2: 1)
        easeExit = WerewolfEasing(x1: 0.3, y1: 0, x2: 0.8, y2: 0.15)
        easeTactile = WerewolfEasing(x1: 0.3, y1: 1.35, x2: 0.5, y2: 1)
        easeSeat = WerewolfEasing(x1: 0.2, y1: 0.9, x2: 0.25, y2: 1)
        scalePressed = isDark ? WerewolfDark.scalePressed : WerewolfLight.scalePressed
        opacityDisabled = isDark ? WerewolfDark.opacityDisabled : WerewolfLight.opacityDisabled
        opacityPending = isDark ? WerewolfDark.opacityPending : WerewolfLight.opacityPending
        opacitySubtle = isDark ? WerewolfDark.opacitySubtle : WerewolfLight.opacitySubtle
        shadowLow = isDark ? [WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.4), x: 0, y: 1, blur: 3, spread: 0, inset: false), WerewolfShadowLayer(color: Color(.sRGB, red: 1, green: 1, blue: 1, opacity: 0.102), x: 0, y: 1, blur: 0, spread: 0, inset: true)] : [WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.0588), x: 0, y: 1, blur: 2, spread: 0, inset: false), WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.102), x: 0, y: 1, blur: 3, spread: 0, inset: false)]
        shadowMed = isDark ? [WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.502), x: 0, y: 4, blur: 16, spread: 0, inset: false), WerewolfShadowLayer(color: Color(.sRGB, red: 1, green: 1, blue: 1, opacity: 0.102), x: 0, y: 1, blur: 0, spread: 0, inset: true)] : [WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.0588), x: 0, y: 2, blur: 4, spread: 0, inset: false), WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.102), x: 0, y: 8, blur: 16, spread: 0, inset: false)]
        shadowHigh = isDark ? [WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.6), x: 0, y: 16, blur: 40, spread: 0, inset: false), WerewolfShadowLayer(color: Color(.sRGB, red: 1, green: 1, blue: 1, opacity: 0.102), x: 0, y: 1, blur: 0, spread: 0, inset: true)] : [WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.0784), x: 0, y: 4, blur: 8, spread: 0, inset: false), WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.1608), x: 0, y: 24, blur: 48, spread: 0, inset: false)]
        shadowPanel = isDark ? [WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.251), x: 0, y: 1, blur: 2, spread: 0, inset: false), WerewolfShadowLayer(color: Color(.sRGB, red: 1, green: 1, blue: 1, opacity: 0.0471), x: 0, y: 1, blur: 0, spread: 0, inset: true)] : [WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.0392), x: 0, y: 1, blur: 2, spread: 0, inset: false), WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.0314), x: 0, y: 4, blur: 12, spread: -2, inset: false)]
        shadowSeat = isDark ? [WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.502), x: 0, y: 8, blur: 20, spread: -8, inset: false), WerewolfShadowLayer(color: Color(.sRGB, red: 1, green: 1, blue: 1, opacity: 0.102), x: 0, y: 1, blur: 0, spread: 0, inset: true)] : [WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.0784), x: 0, y: 0, blur: 0, spread: 1, inset: false), WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.0784), x: 0, y: 1, blur: 2, spread: 0, inset: false), WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.0588), x: 0, y: 2, blur: 4, spread: -1, inset: false)]
        shadowPicked = isDark ? [WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.502), x: 0, y: 8, blur: 20, spread: -8, inset: false), WerewolfShadowLayer(color: Color(.sRGB, red: 1, green: 1, blue: 1, opacity: 0.102), x: 0, y: 1, blur: 0, spread: 0, inset: true)] : [WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0), x: 0, y: 0, blur: 0, spread: 0, inset: false)]
        shadowGlowAccent = isDark ? [WerewolfShadowLayer(color: Color(.sRGB, red: 0.9569, green: 0.9451, blue: 0.9255, opacity: 0.2784), x: 0, y: 0, blur: 7, spread: 0, inset: false), WerewolfShadowLayer(color: Color(.sRGB, red: 0.9569, green: 0.9451, blue: 0.9255, opacity: 0.1294), x: 0, y: 0, blur: 14, spread: -2, inset: false)] : [WerewolfShadowLayer(color: Color(.sRGB, red: 0.0667, green: 0.0667, blue: 0.0667, opacity: 0.1804), x: 0, y: 1, blur: 4, spread: 0, inset: false)]
        shadowInset = isDark ? [WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.8), x: 0, y: 1, blur: 3, spread: 0, inset: true)] : [WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.1412), x: 0, y: 1, blur: 2, spread: 0, inset: true)]
        blurSm = isDark ? WerewolfDark.blurSm : WerewolfLight.blurSm
        blurMd = isDark ? WerewolfDark.blurMd : WerewolfLight.blurMd
        blurLg = isDark ? WerewolfDark.blurLg : WerewolfLight.blurLg
        blurMaterialThin = isDark ? WerewolfDark.blurMaterialThin : WerewolfLight.blurMaterialThin
        blurMaterialThick = isDark ? WerewolfDark.blurMaterialThick : WerewolfLight.blurMaterialThick
        blurMaterialRefract = isDark ? WerewolfDark.blurMaterialRefract : WerewolfLight.blurMaterialRefract
        blurMaterialClear = isDark ? WerewolfDark.blurMaterialClear : WerewolfLight.blurMaterialClear
        blurMaterialChrome = isDark ? WerewolfDark.blurMaterialChrome : WerewolfLight.blurMaterialChrome
        saturateMaterialThin = isDark ? WerewolfDark.saturateMaterialThin : WerewolfLight.saturateMaterialThin
        saturateMaterialThick = isDark ? WerewolfDark.saturateMaterialThick : WerewolfLight.saturateMaterialThick
        saturateMaterialRefract = isDark ? WerewolfDark.saturateMaterialRefract : WerewolfLight.saturateMaterialRefract
        saturateMaterialClear = isDark ? WerewolfDark.saturateMaterialClear : WerewolfLight.saturateMaterialClear
        saturateMaterialChrome = isDark ? WerewolfDark.saturateMaterialChrome : WerewolfLight.saturateMaterialChrome
        fontFamilySans = isDark ? WerewolfDark.fontFamilySans : WerewolfLight.fontFamilySans
        fontFamilyMono = isDark ? WerewolfDark.fontFamilyMono : WerewolfLight.fontFamilyMono
        fontSizeXs = isDark ? WerewolfDark.fontSizeXs : WerewolfLight.fontSizeXs
        fontSizeSm = isDark ? WerewolfDark.fontSizeSm : WerewolfLight.fontSizeSm
        fontSizeMd = isDark ? WerewolfDark.fontSizeMd : WerewolfLight.fontSizeMd
        fontSizeLg = isDark ? WerewolfDark.fontSizeLg : WerewolfLight.fontSizeLg
        fontSizeXl = isDark ? WerewolfDark.fontSizeXl : WerewolfLight.fontSizeXl
        fontSizeInput = isDark ? WerewolfDark.fontSizeInput : WerewolfLight.fontSizeInput
        fontWeightLight = isDark ? WerewolfDark.fontWeightLight : WerewolfLight.fontWeightLight
        fontWeightRegular = isDark ? WerewolfDark.fontWeightRegular : WerewolfLight.fontWeightRegular
        fontWeightMedium = isDark ? WerewolfDark.fontWeightMedium : WerewolfLight.fontWeightMedium
        fontWeightSemibold = isDark ? WerewolfDark.fontWeightSemibold : WerewolfLight.fontWeightSemibold
        displaySize = isDark ? WerewolfDark.displaySize : WerewolfLight.displaySize
        displayWeight = isDark ? WerewolfDark.displayWeight : WerewolfLight.displayWeight
        displayLeading = isDark ? WerewolfDark.displayLeading : WerewolfLight.displayLeading
        heading1Size = isDark ? WerewolfDark.heading1Size : WerewolfLight.heading1Size
        heading1Weight = isDark ? WerewolfDark.heading1Weight : WerewolfLight.heading1Weight
        heading1Leading = isDark ? WerewolfDark.heading1Leading : WerewolfLight.heading1Leading
        heading2Size = isDark ? WerewolfDark.heading2Size : WerewolfLight.heading2Size
        heading2Weight = isDark ? WerewolfDark.heading2Weight : WerewolfLight.heading2Weight
        heading2Leading = isDark ? WerewolfDark.heading2Leading : WerewolfLight.heading2Leading
        heading3Size = isDark ? WerewolfDark.heading3Size : WerewolfLight.heading3Size
        heading3Weight = isDark ? WerewolfDark.heading3Weight : WerewolfLight.heading3Weight
        heading3Leading = isDark ? WerewolfDark.heading3Leading : WerewolfLight.heading3Leading
        bodySize = isDark ? WerewolfDark.bodySize : WerewolfLight.bodySize
        bodyWeight = isDark ? WerewolfDark.bodyWeight : WerewolfLight.bodyWeight
        bodyLeading = isDark ? WerewolfDark.bodyLeading : WerewolfLight.bodyLeading
        lineHeightXs = isDark ? WerewolfDark.lineHeightXs : WerewolfLight.lineHeightXs
        lineHeightSm = isDark ? WerewolfDark.lineHeightSm : WerewolfLight.lineHeightSm
        lineHeightMd = isDark ? WerewolfDark.lineHeightMd : WerewolfLight.lineHeightMd
        lineHeightLg = isDark ? WerewolfDark.lineHeightLg : WerewolfLight.lineHeightLg
        lineHeightXl = isDark ? WerewolfDark.lineHeightXl : WerewolfLight.lineHeightXl
        lineHeightInput = isDark ? WerewolfDark.lineHeightInput : WerewolfLight.lineHeightInput
        chartPalette = isDark ? WerewolfDark.chartPalette : WerewolfLight.chartPalette
    }
}

public struct WerewolfTokens: Equatable, Sendable {
    private let storage: WerewolfTokensStorage

    public var colorBackgroundPage: Color { storage.colorBackgroundPage }
    public var colorBackgroundSurface: Color { storage.colorBackgroundSurface }
    public var colorBackgroundRaised: Color { storage.colorBackgroundRaised }
    public var colorBackgroundSunken: Color { storage.colorBackgroundSunken }
    public var colorBackgroundInverse: Color { storage.colorBackgroundInverse }
    public var colorBackgroundDisabled: Color { storage.colorBackgroundDisabled }
    public var colorBackgroundSeatTop: Color { storage.colorBackgroundSeatTop }
    public var colorBackgroundSeatBottom: Color { storage.colorBackgroundSeatBottom }
    public var colorBackgroundPickedTop: Color { storage.colorBackgroundPickedTop }
    public var colorBackgroundPickedBottom: Color { storage.colorBackgroundPickedBottom }
    public var colorBackgroundWell: Color { storage.colorBackgroundWell }
    public var colorBackgroundTrack: Color { storage.colorBackgroundTrack }
    public var colorBackgroundKnob: Color { storage.colorBackgroundKnob }
    public var colorBackgroundMaterialThin: Color { storage.colorBackgroundMaterialThin }
    public var colorBackgroundMaterialThick: Color { storage.colorBackgroundMaterialThick }
    public var colorBackgroundMaterialRefract: Color { storage.colorBackgroundMaterialRefract }
    public var colorBackgroundMaterialClear: Color { storage.colorBackgroundMaterialClear }
    public var colorBackgroundMaterialChrome: Color { storage.colorBackgroundMaterialChrome }
    public var colorBackgroundGray: Color { storage.colorBackgroundGray }
    public var colorBackgroundRed: Color { storage.colorBackgroundRed }
    public var colorBackgroundOrange: Color { storage.colorBackgroundOrange }
    public var colorBackgroundYellow: Color { storage.colorBackgroundYellow }
    public var colorBackgroundGreen: Color { storage.colorBackgroundGreen }
    public var colorBackgroundTeal: Color { storage.colorBackgroundTeal }
    public var colorBackgroundBlue: Color { storage.colorBackgroundBlue }
    public var colorBackgroundPurple: Color { storage.colorBackgroundPurple }
    public var colorBackgroundPink: Color { storage.colorBackgroundPink }
    public var colorBackgroundDanger: Color { storage.colorBackgroundDanger }
    public var colorBackgroundSuccess: Color { storage.colorBackgroundSuccess }
    public var colorBackgroundWarning: Color { storage.colorBackgroundWarning }
    public var colorBackgroundInfo: Color { storage.colorBackgroundInfo }
    public var colorBackgroundChart1: Color { storage.colorBackgroundChart1 }
    public var colorBackgroundChart2: Color { storage.colorBackgroundChart2 }
    public var colorBackgroundChart3: Color { storage.colorBackgroundChart3 }
    public var colorBackgroundChart4: Color { storage.colorBackgroundChart4 }
    public var colorBackgroundChart5: Color { storage.colorBackgroundChart5 }
    public var colorBackgroundChart6: Color { storage.colorBackgroundChart6 }
    public var colorBackgroundChart7: Color { storage.colorBackgroundChart7 }
    public var colorBackgroundChart8: Color { storage.colorBackgroundChart8 }
    public var colorBackgroundChartStrong1: Color { storage.colorBackgroundChartStrong1 }
    public var colorBackgroundChartStrong2: Color { storage.colorBackgroundChartStrong2 }
    public var colorBackgroundChartStrong3: Color { storage.colorBackgroundChartStrong3 }
    public var colorBackgroundChartStrong4: Color { storage.colorBackgroundChartStrong4 }
    public var colorBackgroundChartStrong5: Color { storage.colorBackgroundChartStrong5 }
    public var colorBackgroundChartStrong6: Color { storage.colorBackgroundChartStrong6 }
    public var colorBackgroundChartStrong7: Color { storage.colorBackgroundChartStrong7 }
    public var colorBackgroundChartStrong8: Color { storage.colorBackgroundChartStrong8 }
    public var colorTextPrimary: Color { storage.colorTextPrimary }
    public var colorTextSecondary: Color { storage.colorTextSecondary }
    public var colorTextTertiary: Color { storage.colorTextTertiary }
    public var colorTextDisabled: Color { storage.colorTextDisabled }
    public var colorTextInverse: Color { storage.colorTextInverse }
    public var colorTextAccent: Color { storage.colorTextAccent }
    public var colorTextOnAccent: Color { storage.colorTextOnAccent }
    public var colorTextOnMuted: Color { storage.colorTextOnMuted }
    public var colorTextGray: Color { storage.colorTextGray }
    public var colorTextRed: Color { storage.colorTextRed }
    public var colorTextOrange: Color { storage.colorTextOrange }
    public var colorTextYellow: Color { storage.colorTextYellow }
    public var colorTextGreen: Color { storage.colorTextGreen }
    public var colorTextTeal: Color { storage.colorTextTeal }
    public var colorTextBlue: Color { storage.colorTextBlue }
    public var colorTextPurple: Color { storage.colorTextPurple }
    public var colorTextPink: Color { storage.colorTextPink }
    public var colorTextDanger: Color { storage.colorTextDanger }
    public var colorTextSuccess: Color { storage.colorTextSuccess }
    public var colorTextWarning: Color { storage.colorTextWarning }
    public var colorTextInfo: Color { storage.colorTextInfo }
    public var colorTextOnDanger: Color { storage.colorTextOnDanger }
    public var colorTextOnSuccess: Color { storage.colorTextOnSuccess }
    public var colorTextOnWarning: Color { storage.colorTextOnWarning }
    public var colorTextOnInfo: Color { storage.colorTextOnInfo }
    public var colorTextOnGray: Color { storage.colorTextOnGray }
    public var colorTextOnRed: Color { storage.colorTextOnRed }
    public var colorTextOnOrange: Color { storage.colorTextOnOrange }
    public var colorTextOnYellow: Color { storage.colorTextOnYellow }
    public var colorTextOnGreen: Color { storage.colorTextOnGreen }
    public var colorTextOnTeal: Color { storage.colorTextOnTeal }
    public var colorTextOnBlue: Color { storage.colorTextOnBlue }
    public var colorTextOnPurple: Color { storage.colorTextOnPurple }
    public var colorTextOnPink: Color { storage.colorTextOnPink }
    public var colorTextOnChart1: Color { storage.colorTextOnChart1 }
    public var colorTextOnChart2: Color { storage.colorTextOnChart2 }
    public var colorTextOnChart3: Color { storage.colorTextOnChart3 }
    public var colorTextOnChart4: Color { storage.colorTextOnChart4 }
    public var colorTextOnChart5: Color { storage.colorTextOnChart5 }
    public var colorTextOnChart6: Color { storage.colorTextOnChart6 }
    public var colorTextOnChart7: Color { storage.colorTextOnChart7 }
    public var colorTextOnChart8: Color { storage.colorTextOnChart8 }
    public var colorIconPrimary: Color { storage.colorIconPrimary }
    public var colorIconSecondary: Color { storage.colorIconSecondary }
    public var colorIconDisabled: Color { storage.colorIconDisabled }
    public var colorIconAccent: Color { storage.colorIconAccent }
    public var colorIconOnAccent: Color { storage.colorIconOnAccent }
    public var colorIconOnDanger: Color { storage.colorIconOnDanger }
    public var colorIconOnSuccess: Color { storage.colorIconOnSuccess }
    public var colorIconOnWarning: Color { storage.colorIconOnWarning }
    public var colorIconOnInfo: Color { storage.colorIconOnInfo }
    public var colorBorderChartMarker: Color { storage.colorBorderChartMarker }
    public var colorBorder: Color { storage.colorBorder }
    public var colorBorderStrong: Color { storage.colorBorderStrong }
    public var colorBorderControl: Color { storage.colorBorderControl }
    public var colorBorderMaterialEdge: Color { storage.colorBorderMaterialEdge }
    public var colorBorderGray: Color { storage.colorBorderGray }
    public var colorBorderRed: Color { storage.colorBorderRed }
    public var colorBorderOrange: Color { storage.colorBorderOrange }
    public var colorBorderYellow: Color { storage.colorBorderYellow }
    public var colorBorderGreen: Color { storage.colorBorderGreen }
    public var colorBorderTeal: Color { storage.colorBorderTeal }
    public var colorBorderBlue: Color { storage.colorBorderBlue }
    public var colorBorderPurple: Color { storage.colorBorderPurple }
    public var colorBorderPink: Color { storage.colorBorderPink }
    public var colorBorderDanger: Color { storage.colorBorderDanger }
    public var colorBorderSuccess: Color { storage.colorBorderSuccess }
    public var colorBorderWarning: Color { storage.colorBorderWarning }
    public var colorBorderInfo: Color { storage.colorBorderInfo }
    public var colorFocusRing: Color { storage.colorFocusRing }
    public var colorAccent: Color { storage.colorAccent }
    public var colorAccentHot: Color { storage.colorAccentHot }
    public var colorAccentDeep: Color { storage.colorAccentDeep }
    public var colorAccentMuted: Color { storage.colorAccentMuted }
    public var colorOverlayHover: Color { storage.colorOverlayHover }
    public var colorOverlayPressed: Color { storage.colorOverlayPressed }
    public var colorOverlayScrim: Color { storage.colorOverlayScrim }
    public var colorOverlayHoverOnAccent: Color { storage.colorOverlayHoverOnAccent }
    public var colorOverlayPressedOnAccent: Color { storage.colorOverlayPressedOnAccent }
    public var colorOverlayHoverOnDanger: Color { storage.colorOverlayHoverOnDanger }
    public var colorOverlayPressedOnDanger: Color { storage.colorOverlayPressedOnDanger }
    public var colorOverlayHoverOnSuccess: Color { storage.colorOverlayHoverOnSuccess }
    public var colorOverlayPressedOnSuccess: Color { storage.colorOverlayPressedOnSuccess }
    public var colorOverlayHoverOnWarning: Color { storage.colorOverlayHoverOnWarning }
    public var colorOverlayPressedOnWarning: Color { storage.colorOverlayPressedOnWarning }
    public var colorOverlayHoverOnInfo: Color { storage.colorOverlayHoverOnInfo }
    public var colorOverlayPressedOnInfo: Color { storage.colorOverlayPressedOnInfo }
    public var colorOverlayHighlightOnAccent: Color { storage.colorOverlayHighlightOnAccent }
    public var colorOverlayShadeOnAccent: Color { storage.colorOverlayShadeOnAccent }
    public var colorOverlayHighlightOnDanger: Color { storage.colorOverlayHighlightOnDanger }
    public var colorOverlayShadeOnDanger: Color { storage.colorOverlayShadeOnDanger }
    public var colorOverlayHighlightOnRaised: Color { storage.colorOverlayHighlightOnRaised }
    public var colorOverlayShadeOnRaised: Color { storage.colorOverlayShadeOnRaised }
    public var colorOverlayHighlightOnMaterial: Color { storage.colorOverlayHighlightOnMaterial }
    public var colorGray: Color { storage.colorGray }
    public var colorRed: Color { storage.colorRed }
    public var colorOrange: Color { storage.colorOrange }
    public var colorYellow: Color { storage.colorYellow }
    public var colorGreen: Color { storage.colorGreen }
    public var colorTeal: Color { storage.colorTeal }
    public var colorBlue: Color { storage.colorBlue }
    public var colorPurple: Color { storage.colorPurple }
    public var colorPink: Color { storage.colorPink }
    public var colorChart1: Color { storage.colorChart1 }
    public var colorChart2: Color { storage.colorChart2 }
    public var colorChart3: Color { storage.colorChart3 }
    public var colorChart4: Color { storage.colorChart4 }
    public var colorChart5: Color { storage.colorChart5 }
    public var colorChart6: Color { storage.colorChart6 }
    public var colorChart7: Color { storage.colorChart7 }
    public var colorChart8: Color { storage.colorChart8 }
    public var colorChartBand1: Color { storage.colorChartBand1 }
    public var colorChartBand2: Color { storage.colorChartBand2 }
    public var colorChartBand3: Color { storage.colorChartBand3 }
    public var colorChartBand4: Color { storage.colorChartBand4 }
    public var colorDanger: Color { storage.colorDanger }
    public var colorSuccess: Color { storage.colorSuccess }
    public var colorWarning: Color { storage.colorWarning }
    public var colorInfo: Color { storage.colorInfo }
    public var borderWidth: CGFloat { storage.borderWidth }
    public var outlineWidthFocusRing: CGFloat { storage.outlineWidthFocusRing }
    public var outlineOffsetFocusRing: CGFloat { storage.outlineOffsetFocusRing }
    public var radiusNone: CGFloat { storage.radiusNone }
    public var radiusInner: CGFloat { storage.radiusInner }
    public var radiusItem: CGFloat { storage.radiusItem }
    public var radiusElement: CGFloat { storage.radiusElement }
    public var radiusContainer: CGFloat { storage.radiusContainer }
    public var radiusPage: CGFloat { storage.radiusPage }
    public var radiusShell: CGFloat { storage.radiusShell }
    public var radiusFull: CGFloat { storage.radiusFull }
    public var cornerSmoothing: Double { storage.cornerSmoothing }
    public var sizeElementSm: CGFloat { storage.sizeElementSm }
    public var sizeElementMd: CGFloat { storage.sizeElementMd }
    public var sizeElementLg: CGFloat { storage.sizeElementLg }
    public var sizeElementXl: CGFloat { storage.sizeElementXl }
    public var sizeTargetMin: CGFloat { storage.sizeTargetMin }
    public var sizeInlineXs: CGFloat { storage.sizeInlineXs }
    public var sizeInlineSm: CGFloat { storage.sizeInlineSm }
    public var sizeInlineMd: CGFloat { storage.sizeInlineMd }
    public var sizeIconSm: CGFloat { storage.sizeIconSm }
    public var sizeIconMd: CGFloat { storage.sizeIconMd }
    public var sizeIconLg: CGFloat { storage.sizeIconLg }
    public var sizePanelSidebar: CGFloat { storage.sizePanelSidebar }
    public var sizePanelPopover: CGFloat { storage.sizePanelPopover }
    public var sizePanelSm: CGFloat { storage.sizePanelSm }
    public var sizePanelMd: CGFloat { storage.sizePanelMd }
    public var sizePanelLg: CGFloat { storage.sizePanelLg }
    public var sizePanelXl: CGFloat { storage.sizePanelXl }
    public var spacing2xs: CGFloat { storage.spacing2xs }
    public var spacingXs: CGFloat { storage.spacingXs }
    public var spacingSm: CGFloat { storage.spacingSm }
    public var spacingMd: CGFloat { storage.spacingMd }
    public var spacingLg: CGFloat { storage.spacingLg }
    public var spacingXl: CGFloat { storage.spacingXl }
    public var spacing2xl: CGFloat { storage.spacing2xl }
    public var spacing3xl: CGFloat { storage.spacing3xl }
    public var spacing4xl: CGFloat { storage.spacing4xl }
    public var spacing5xl: CGFloat { storage.spacing5xl }
    public var durationFast: TimeInterval { storage.durationFast }
    public var durationMedium: TimeInterval { storage.durationMedium }
    public var durationSlow: TimeInterval { storage.durationSlow }
    public var durationTactile: TimeInterval { storage.durationTactile }
    public var durationSeat: TimeInterval { storage.durationSeat }
    public var durationLoop: TimeInterval { storage.durationLoop }
    public var easeStandard: WerewolfEasing { storage.easeStandard }
    public var easeEnter: WerewolfEasing { storage.easeEnter }
    public var easeExit: WerewolfEasing { storage.easeExit }
    public var easeTactile: WerewolfEasing { storage.easeTactile }
    public var easeSeat: WerewolfEasing { storage.easeSeat }
    public var scalePressed: Double { storage.scalePressed }
    public var opacityDisabled: Double { storage.opacityDisabled }
    public var opacityPending: Double { storage.opacityPending }
    public var opacitySubtle: Double { storage.opacitySubtle }
    public var shadowLow: [WerewolfShadowLayer] { storage.shadowLow }
    public var shadowMed: [WerewolfShadowLayer] { storage.shadowMed }
    public var shadowHigh: [WerewolfShadowLayer] { storage.shadowHigh }
    public var shadowPanel: [WerewolfShadowLayer] { storage.shadowPanel }
    public var shadowSeat: [WerewolfShadowLayer] { storage.shadowSeat }
    public var shadowPicked: [WerewolfShadowLayer] { storage.shadowPicked }
    public var shadowGlowAccent: [WerewolfShadowLayer] { storage.shadowGlowAccent }
    public var shadowInset: [WerewolfShadowLayer] { storage.shadowInset }
    public var blurSm: CGFloat { storage.blurSm }
    public var blurMd: CGFloat { storage.blurMd }
    public var blurLg: CGFloat { storage.blurLg }
    public var blurMaterialThin: CGFloat { storage.blurMaterialThin }
    public var blurMaterialThick: CGFloat { storage.blurMaterialThick }
    public var blurMaterialRefract: CGFloat { storage.blurMaterialRefract }
    public var blurMaterialClear: CGFloat { storage.blurMaterialClear }
    public var blurMaterialChrome: CGFloat { storage.blurMaterialChrome }
    public var saturateMaterialThin: Double { storage.saturateMaterialThin }
    public var saturateMaterialThick: Double { storage.saturateMaterialThick }
    public var saturateMaterialRefract: Double { storage.saturateMaterialRefract }
    public var saturateMaterialClear: Double { storage.saturateMaterialClear }
    public var saturateMaterialChrome: Double { storage.saturateMaterialChrome }
    public var fontFamilySans: String { storage.fontFamilySans }
    public var fontFamilyMono: String { storage.fontFamilyMono }
    public var fontSizeXs: CGFloat { storage.fontSizeXs }
    public var fontSizeSm: CGFloat { storage.fontSizeSm }
    public var fontSizeMd: CGFloat { storage.fontSizeMd }
    public var fontSizeLg: CGFloat { storage.fontSizeLg }
    public var fontSizeXl: CGFloat { storage.fontSizeXl }
    public var fontSizeInput: CGFloat { storage.fontSizeInput }
    public var fontWeightLight: Double { storage.fontWeightLight }
    public var fontWeightRegular: Double { storage.fontWeightRegular }
    public var fontWeightMedium: Double { storage.fontWeightMedium }
    public var fontWeightSemibold: Double { storage.fontWeightSemibold }
    public var displaySize: CGFloat { storage.displaySize }
    public var displayWeight: Double { storage.displayWeight }
    public var displayLeading: CGFloat { storage.displayLeading }
    public var heading1Size: CGFloat { storage.heading1Size }
    public var heading1Weight: Double { storage.heading1Weight }
    public var heading1Leading: CGFloat { storage.heading1Leading }
    public var heading2Size: CGFloat { storage.heading2Size }
    public var heading2Weight: Double { storage.heading2Weight }
    public var heading2Leading: CGFloat { storage.heading2Leading }
    public var heading3Size: CGFloat { storage.heading3Size }
    public var heading3Weight: Double { storage.heading3Weight }
    public var heading3Leading: CGFloat { storage.heading3Leading }
    public var bodySize: CGFloat { storage.bodySize }
    public var bodyWeight: Double { storage.bodyWeight }
    public var bodyLeading: CGFloat { storage.bodyLeading }
    public var lineHeightXs: CGFloat { storage.lineHeightXs }
    public var lineHeightSm: CGFloat { storage.lineHeightSm }
    public var lineHeightMd: CGFloat { storage.lineHeightMd }
    public var lineHeightLg: CGFloat { storage.lineHeightLg }
    public var lineHeightXl: CGFloat { storage.lineHeightXl }
    public var lineHeightInput: CGFloat { storage.lineHeightInput }
    public var chartPalette: [Color] { storage.chartPalette }

    public static let dark = WerewolfTokens(isDark: true)
    public static let light = WerewolfTokens(isDark: false)

    // Internal, not public: the runtime (WerewolfRoot) builds a preset theme; apps pick one through it.
    init(isDark: Bool, radius: WerewolfRadius? = nil) {
        self.storage = WerewolfTokensStorage(isDark: isDark, radius: radius)
    }

    public static func == (lhs: WerewolfTokens, rhs: WerewolfTokens) -> Bool {
        lhs.storage === rhs.storage || (lhs.storage.isDark == rhs.storage.isDark && lhs.storage.radius == rhs.storage.radius)
    }
}
