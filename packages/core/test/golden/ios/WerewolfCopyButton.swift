// Generated file, must not be edited by hand. Source: components/copy-button.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfCopyButtonVariant {
    case ghost
    case secondary
    case soft
}

public enum WerewolfCopyButtonSize {
    case sm
    case md
    case lg
    case xl
}

public struct WerewolfCopyButton: View {
    @Environment(\.werewolfTheme) private var t

    private let value: String
    private let label: String?
    private let copiedLabel: String?
    private let variant: WerewolfCopyButtonVariant
    private let size: WerewolfCopyButtonSize
    private let iconOnly: Bool
    private let timeout: Int
    private let disabled: Bool
    private let onCopy: ((String) -> Void)?

    public init(
        value: String,
        label: String? = nil,
        copiedLabel: String? = nil,
        variant: WerewolfCopyButtonVariant = .ghost,
        size: WerewolfCopyButtonSize = .md,
        iconOnly: Bool = true,
        timeout: Int = 2000,
        disabled: Bool = false,
        onCopy: ((String) -> Void)? = nil
    ) {
        self.value = value
        self.label = label
        self.copiedLabel = copiedLabel
        self.variant = variant
        self.size = size
        self.iconOnly = iconOnly
        self.timeout = timeout
        self.disabled = disabled
        self.onCopy = onCopy
    }

    public var body: some View {
        WerewolfCopyButtonView(
            value: value,
            label: label,
            copiedLabel: copiedLabel,
            iconOnly: iconOnly,
            timeout: timeout,
            disabled: disabled,
            onCopy: onCopy,
            style: style
        )
        .werewolfPressScale(false)
    }

    private var style: WerewolfCopyButtonStyle {
        _ = t.fontFamilySans
        let height: CGFloat
        let paddingInline: CGFloat
        let gap: CGFloat
        let fontSize: CGFloat
        let iconWidth: CGFloat
        let iconHeight: CGFloat
        switch size {
        // werewolf:size=sm
        case .sm:
            height = t.sizeElementSm
            paddingInline = t.spacingMd
            gap = t.spacingXs
            fontSize = t.fontSizeSm
            iconWidth = t.sizeIconMd
            iconHeight = t.sizeIconMd
        // werewolf:size=md
        case .md:
            height = t.sizeElementMd
            paddingInline = t.spacingMd
            gap = t.spacingSm
            fontSize = t.fontSizeSm
            iconWidth = t.sizeIconMd
            iconHeight = t.sizeIconMd
        // werewolf:size=lg
        case .lg:
            height = t.sizeElementLg
            paddingInline = t.spacingLg
            gap = t.spacingSm
            fontSize = t.fontSizeSm
            iconWidth = t.sizeIconMd
            iconHeight = t.sizeIconMd
        // werewolf:size=xl
        case .xl:
            height = t.sizeElementXl
            paddingInline = t.spacingXl
            gap = t.spacingSm
            fontSize = t.fontSizeMd
            iconWidth = t.sizeIconLg
            iconHeight = t.sizeIconLg
        }
        let backgroundColor: Color
        let isSeated: Bool
        let shadow: [WerewolfShadowLayer]?
        let textColor: Color
        let hoverTextColor: Color
        let iconColor: Color
        let hoverIconColor: Color
        let hoverOverlay: Color
        let pressedOverlay: Color
        switch variant {
        // werewolf:variant=ghost
        case .ghost:
            backgroundColor = .clear
            isSeated = false
            shadow = nil
            textColor = t.colorTextSecondary
            hoverTextColor = t.colorTextPrimary
            iconColor = t.colorIconSecondary
            hoverIconColor = t.colorIconPrimary
            hoverOverlay = t.colorOverlayHover
            pressedOverlay = t.colorOverlayPressed
        // werewolf:variant=secondary
        case .secondary:
            backgroundColor = t.colorBackgroundSeatTop
            isSeated = true
            shadow = t.shadowSeat
            textColor = t.colorTextPrimary
            hoverTextColor = t.colorTextPrimary
            iconColor = t.colorIconSecondary
            hoverIconColor = t.colorIconSecondary
            hoverOverlay = t.colorOverlayHover
            pressedOverlay = t.colorOverlayPressed
        // werewolf:variant=soft
        case .soft:
            backgroundColor = t.colorAccentMuted
            isSeated = false
            shadow = nil
            textColor = t.colorTextOnMuted
            hoverTextColor = t.colorTextOnMuted
            iconColor = t.colorTextOnMuted
            hoverIconColor = t.colorTextOnMuted
            hoverOverlay = t.colorOverlayHover
            pressedOverlay = t.colorOverlayPressed
        }
        return WerewolfCopyButtonStyle(
            borderRadius: t.radiusElement,
            borderWidth: t.borderWidth,
            fontSize: fontSize,
            fontWeight: t.fontWeightMedium,
            height: height,
            paddingInline: paddingInline,
            gap: gap,
            iconWidth: iconWidth,
            iconHeight: iconHeight,
            backgroundColor: backgroundColor,
            isSeated: isSeated,
            shadow: shadow,
            textColor: textColor,
            hoverTextColor: hoverTextColor,
            iconColor: iconColor,
            hoverIconColor: hoverIconColor,
            successColor: t.colorTextSuccess,
            disabledBackgroundColor: t.colorBackgroundDisabled,
            disabledTextColor: t.colorTextDisabled,
            disabledIconColor: t.colorIconDisabled,
            hoverOverlay: hoverOverlay,
            pressedOverlay: pressedOverlay,
            scalePressed: t.scalePressed,
            transitionDuration: t.durationFast,
            transitionEasing: t.easeStandard,
            focusRingColor: t.colorFocusRing,
            focusRingWidth: t.outlineWidthFocusRing,
            focusRingOffset: t.outlineOffsetFocusRing
        )
    }
}
