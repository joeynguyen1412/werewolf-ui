// Do not edit. Generated from @werewolf-ui/tokens.
import SwiftUI

public struct WerewolfShadowLayer: Equatable {
    public let color: Color
    public let x: CGFloat
    public let y: CGFloat
    public let blur: CGFloat
    public let spread: CGFloat
    public let inset: Bool
}

public struct WerewolfEasing: Equatable {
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

public struct WerewolfTokens {
    public let colorBackgroundPage: Color
    public let colorBackgroundSurface: Color
    public let colorBackgroundRaised: Color
    public let colorBackgroundSunken: Color
    public let colorBackgroundInverse: Color
    public let colorBackgroundDisabled: Color
    public let colorBackgroundSeatTop: Color
    public let colorBackgroundSeatBottom: Color
    public let colorBackgroundWell: Color
    public let colorBackgroundTrack: Color
    public let colorBackgroundKnob: Color
    public let colorBackgroundMaterialThin: Color
    public let colorBackgroundMaterialThick: Color
    public let colorBackgroundMaterialRefract: Color
    public let colorBackgroundMaterialClear: Color
    public let colorBackgroundMaterialChrome: Color
    public let colorBackgroundGray: Color
    public let colorBackgroundRed: Color
    public let colorBackgroundOrange: Color
    public let colorBackgroundYellow: Color
    public let colorBackgroundGreen: Color
    public let colorBackgroundTeal: Color
    public let colorBackgroundBlue: Color
    public let colorBackgroundPurple: Color
    public let colorBackgroundPink: Color
    public let colorBackgroundDanger: Color
    public let colorBackgroundSuccess: Color
    public let colorBackgroundWarning: Color
    public let colorBackgroundInfo: Color
    public let colorBackgroundChart1: Color
    public let colorBackgroundChart2: Color
    public let colorBackgroundChart3: Color
    public let colorBackgroundChart4: Color
    public let colorBackgroundChart5: Color
    public let colorBackgroundChart6: Color
    public let colorBackgroundChart7: Color
    public let colorBackgroundChart8: Color
    public let colorBackgroundChartStrong1: Color
    public let colorBackgroundChartStrong2: Color
    public let colorBackgroundChartStrong3: Color
    public let colorBackgroundChartStrong4: Color
    public let colorBackgroundChartStrong5: Color
    public let colorBackgroundChartStrong6: Color
    public let colorBackgroundChartStrong7: Color
    public let colorBackgroundChartStrong8: Color
    public let colorTextPrimary: Color
    public let colorTextSecondary: Color
    public let colorTextTertiary: Color
    public let colorTextDisabled: Color
    public let colorTextInverse: Color
    public let colorTextAccent: Color
    public let colorTextOnAccent: Color
    public let colorTextOnMuted: Color
    public let colorTextGray: Color
    public let colorTextRed: Color
    public let colorTextOrange: Color
    public let colorTextYellow: Color
    public let colorTextGreen: Color
    public let colorTextTeal: Color
    public let colorTextBlue: Color
    public let colorTextPurple: Color
    public let colorTextPink: Color
    public let colorTextDanger: Color
    public let colorTextSuccess: Color
    public let colorTextWarning: Color
    public let colorTextInfo: Color
    public let colorTextOnDanger: Color
    public let colorTextOnSuccess: Color
    public let colorTextOnWarning: Color
    public let colorTextOnInfo: Color
    public let colorTextOnGray: Color
    public let colorTextOnRed: Color
    public let colorTextOnOrange: Color
    public let colorTextOnYellow: Color
    public let colorTextOnGreen: Color
    public let colorTextOnTeal: Color
    public let colorTextOnBlue: Color
    public let colorTextOnPurple: Color
    public let colorTextOnPink: Color
    public let colorTextOnChart1: Color
    public let colorTextOnChart2: Color
    public let colorTextOnChart3: Color
    public let colorTextOnChart4: Color
    public let colorTextOnChart5: Color
    public let colorTextOnChart6: Color
    public let colorTextOnChart7: Color
    public let colorTextOnChart8: Color
    public let colorIconPrimary: Color
    public let colorIconSecondary: Color
    public let colorIconDisabled: Color
    public let colorIconAccent: Color
    public let colorIconOnAccent: Color
    public let colorIconOnDanger: Color
    public let colorIconOnSuccess: Color
    public let colorIconOnWarning: Color
    public let colorIconOnInfo: Color
    public let colorBorderChartMarker: Color
    public let colorBorder: Color
    public let colorBorderStrong: Color
    public let colorBorderControl: Color
    public let colorBorderMaterialEdge: Color
    public let colorBorderGray: Color
    public let colorBorderRed: Color
    public let colorBorderOrange: Color
    public let colorBorderYellow: Color
    public let colorBorderGreen: Color
    public let colorBorderTeal: Color
    public let colorBorderBlue: Color
    public let colorBorderPurple: Color
    public let colorBorderPink: Color
    public let colorBorderDanger: Color
    public let colorBorderSuccess: Color
    public let colorBorderWarning: Color
    public let colorBorderInfo: Color
    public let colorFocusRing: Color
    public let colorAccent: Color
    public let colorAccentHot: Color
    public let colorAccentDeep: Color
    public let colorAccentMuted: Color
    public let colorOverlayHover: Color
    public let colorOverlayPressed: Color
    public let colorOverlayScrim: Color
    public let colorOverlayHoverOnAccent: Color
    public let colorOverlayPressedOnAccent: Color
    public let colorOverlayHoverOnDanger: Color
    public let colorOverlayPressedOnDanger: Color
    public let colorOverlayHoverOnSuccess: Color
    public let colorOverlayPressedOnSuccess: Color
    public let colorOverlayHoverOnWarning: Color
    public let colorOverlayPressedOnWarning: Color
    public let colorOverlayHoverOnInfo: Color
    public let colorOverlayPressedOnInfo: Color
    public let colorOverlayHighlightOnAccent: Color
    public let colorOverlayShadeOnAccent: Color
    public let colorOverlayHighlightOnDanger: Color
    public let colorOverlayShadeOnDanger: Color
    public let colorOverlayHighlightOnRaised: Color
    public let colorOverlayShadeOnRaised: Color
    public let colorOverlayHighlightOnMaterial: Color
    public let colorGray: Color
    public let colorRed: Color
    public let colorOrange: Color
    public let colorYellow: Color
    public let colorGreen: Color
    public let colorTeal: Color
    public let colorBlue: Color
    public let colorPurple: Color
    public let colorPink: Color
    public let colorChart1: Color
    public let colorChart2: Color
    public let colorChart3: Color
    public let colorChart4: Color
    public let colorChart5: Color
    public let colorChart6: Color
    public let colorChart7: Color
    public let colorChart8: Color
    public let colorChartBand1: Color
    public let colorChartBand2: Color
    public let colorChartBand3: Color
    public let colorChartBand4: Color
    public let colorDanger: Color
    public let colorSuccess: Color
    public let colorWarning: Color
    public let colorInfo: Color
    public let borderWidth: CGFloat
    public let outlineWidthFocusRing: CGFloat
    public let outlineOffsetFocusRing: CGFloat
    public let radiusNone: CGFloat
    public let radiusInner: CGFloat
    public let radiusItem: CGFloat
    public let radiusElement: CGFloat
    public let radiusContainer: CGFloat
    public let radiusPage: CGFloat
    public let radiusShell: CGFloat
    public let radiusFull: CGFloat
    public let cornerSmoothing: Double
    public let sizeElementSm: CGFloat
    public let sizeElementMd: CGFloat
    public let sizeElementLg: CGFloat
    public let sizeElementXl: CGFloat
    public let sizeTargetMin: CGFloat
    public let sizeInlineXs: CGFloat
    public let sizeInlineSm: CGFloat
    public let sizeInlineMd: CGFloat
    public let sizeIconSm: CGFloat
    public let sizeIconMd: CGFloat
    public let sizeIconLg: CGFloat
    public let sizePanelSidebar: CGFloat
    public let sizePanelPopover: CGFloat
    public let sizePanelSm: CGFloat
    public let sizePanelMd: CGFloat
    public let sizePanelLg: CGFloat
    public let spacing2xs: CGFloat
    public let spacingXs: CGFloat
    public let spacingSm: CGFloat
    public let spacingMd: CGFloat
    public let spacingLg: CGFloat
    public let spacingXl: CGFloat
    public let spacing2xl: CGFloat
    public let spacing3xl: CGFloat
    public let spacing4xl: CGFloat
    public let spacing5xl: CGFloat
    public let durationFast: TimeInterval
    public let durationMedium: TimeInterval
    public let durationSlow: TimeInterval
    public let durationTactile: TimeInterval
    public let durationSeat: TimeInterval
    public let durationLoop: TimeInterval
    public let easeStandard: WerewolfEasing
    public let easeEnter: WerewolfEasing
    public let easeExit: WerewolfEasing
    public let easeTactile: WerewolfEasing
    public let easeSeat: WerewolfEasing
    public let scalePressed: Double
    public let opacityDisabled: Double
    public let opacityPending: Double
    public let opacitySubtle: Double
    public let shadowLow: [WerewolfShadowLayer]
    public let shadowMed: [WerewolfShadowLayer]
    public let shadowHigh: [WerewolfShadowLayer]
    public let shadowPanel: [WerewolfShadowLayer]
    public let shadowSeat: [WerewolfShadowLayer]
    public let shadowGlowAccent: [WerewolfShadowLayer]
    public let shadowInset: [WerewolfShadowLayer]
    public let blurSm: CGFloat
    public let blurMd: CGFloat
    public let blurLg: CGFloat
    public let blurMaterialThin: CGFloat
    public let blurMaterialThick: CGFloat
    public let blurMaterialRefract: CGFloat
    public let blurMaterialClear: CGFloat
    public let blurMaterialChrome: CGFloat
    public let saturateMaterialThin: Double
    public let saturateMaterialThick: Double
    public let saturateMaterialRefract: Double
    public let saturateMaterialClear: Double
    public let saturateMaterialChrome: Double
    public let fontFamilySans: String
    public let fontFamilyMono: String
    public let fontSizeXs: CGFloat
    public let fontSizeSm: CGFloat
    public let fontSizeMd: CGFloat
    public let fontSizeLg: CGFloat
    public let fontSizeXl: CGFloat
    public let fontSizeInput: CGFloat
    public let fontWeightLight: Double
    public let fontWeightRegular: Double
    public let fontWeightMedium: Double
    public let fontWeightSemibold: Double
    public let displaySize: CGFloat
    public let displayWeight: Double
    public let displayLeading: CGFloat
    public let heading1Size: CGFloat
    public let heading1Weight: Double
    public let heading1Leading: CGFloat
    public let heading2Size: CGFloat
    public let heading2Weight: Double
    public let heading2Leading: CGFloat
    public let heading3Size: CGFloat
    public let heading3Weight: Double
    public let heading3Leading: CGFloat
    public let bodySize: CGFloat
    public let bodyWeight: Double
    public let bodyLeading: CGFloat
    public let lineHeightXs: CGFloat
    public let lineHeightSm: CGFloat
    public let lineHeightMd: CGFloat
    public let lineHeightLg: CGFloat
    public let lineHeightXl: CGFloat
    public let lineHeightInput: CGFloat
    public let chartPalette: [Color]

    public static let dark = WerewolfTokens(isDark: true)
    public static let light = WerewolfTokens(isDark: false)

    // Internal, not public: the runtime (WerewolfRoot) builds a preset theme; apps pick one through it.
    init(isDark: Bool, radius: WerewolfRadius? = nil) {
        colorBackgroundPage = isDark ? WerewolfDark.colorBackgroundPage : WerewolfLight.colorBackgroundPage
        colorBackgroundSurface = isDark ? WerewolfDark.colorBackgroundSurface : WerewolfLight.colorBackgroundSurface
        colorBackgroundRaised = isDark ? WerewolfDark.colorBackgroundRaised : WerewolfLight.colorBackgroundRaised
        colorBackgroundSunken = isDark ? WerewolfDark.colorBackgroundSunken : WerewolfLight.colorBackgroundSunken
        colorBackgroundInverse = isDark ? WerewolfDark.colorBackgroundInverse : WerewolfLight.colorBackgroundInverse
        colorBackgroundDisabled = isDark ? WerewolfDark.colorBackgroundDisabled : WerewolfLight.colorBackgroundDisabled
        colorBackgroundSeatTop = isDark ? WerewolfDark.colorBackgroundSeatTop : WerewolfLight.colorBackgroundSeatTop
        colorBackgroundSeatBottom = isDark ? WerewolfDark.colorBackgroundSeatBottom : WerewolfLight.colorBackgroundSeatBottom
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
        shadowSeat = isDark ? [WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.502), x: 0, y: 8, blur: 20, spread: -8, inset: false), WerewolfShadowLayer(color: Color(.sRGB, red: 1, green: 1, blue: 1, opacity: 0.102), x: 0, y: 1, blur: 0, spread: 0, inset: true)] : [WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.0784), x: 0, y: 1, blur: 3, spread: 0, inset: false), WerewolfShadowLayer(color: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 0.0588), x: 0, y: 2, blur: 6, spread: -1, inset: false), WerewolfShadowLayer(color: Color(.sRGB, red: 1, green: 1, blue: 1, opacity: 0.8), x: 0, y: 1, blur: 0, spread: 0, inset: true)]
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
