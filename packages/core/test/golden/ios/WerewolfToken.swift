// Generated file, must not be edited by hand. Source: components/token.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfTokenColor {
    case pink
    case red
    case orange
    case yellow
    case green
    case teal
    case blue
    case purple
    case gray
}

public struct WerewolfToken<LabelContent: View>: View {
    private let avatar: AnyView?
    private let color: WerewolfTokenColor
    private let icon: AnyView?
    private let label: LabelContent

    public init(
        avatar: AnyView? = nil,
        color: WerewolfTokenColor = .pink,
        icon: AnyView? = nil,
        @ViewBuilder label: () -> LabelContent
    ) {
        self.avatar = avatar
        self.color = color
        self.icon = icon
        self.label = label()
    }

    public var body: some View {
        WerewolfTokenRendering(avatar: avatar, color: color, icon: icon, isPressed: false, label: label)
    }
}

private struct WerewolfTokenRendering<LabelContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @State private var isHovered = false
    @FocusState private var isFocused: Bool

    let avatar: AnyView?
    let color: WerewolfTokenColor
    let icon: AnyView?
    let isPressed: Bool
    let label: LabelContent

    var body: some View {
        HStack(alignment: .center, spacing: rootGap ?? 0) {
            if let icon {
                icon
                    .applying(iconColor) { $0.foregroundStyle($1) }
                    .applying(iconWidth) { $0.font(.system(size: $1)).frame(width: $1) }
                    .applying(iconHeight) { $0.frame(height: $1) }
                    .accessibilityHidden(true)
            }
            if let avatar {
                avatar
                    .werewolfTokenAvatar()
                    .accessibilityHidden(true)
            }
            label
        }
        .applying(rootFontSize) { $0.werewolfFont(.sans, size: $1, weight: rootFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
        .applying(rootColor) { $0.foregroundStyle($1) }
        .applying(rootPaddingInline) { $0.padding(.horizontal, $1) }
        .werewolfDynamicVerticalPadding()
        .applying(rootHeight) { $0.frame(minHeight: $1) }
        .background(rootShape.fill(rootBackgroundColor ?? .clear))
    }

    private var rootBackgroundColor: Color? {
        // werewolf:property=root.background-color
        switch color {
        // werewolf:color=pink
        case .pink:
            return t.colorBackgroundPink
        // werewolf:color=red
        case .red:
            return t.colorBackgroundRed
        // werewolf:color=orange
        case .orange:
            return t.colorBackgroundOrange
        // werewolf:color=yellow
        case .yellow:
            return t.colorBackgroundYellow
        // werewolf:color=green
        case .green:
            return t.colorBackgroundGreen
        // werewolf:color=teal
        case .teal:
            return t.colorBackgroundTeal
        // werewolf:color=blue
        case .blue:
            return t.colorBackgroundBlue
        // werewolf:color=purple
        case .purple:
            return t.colorBackgroundPurple
        // werewolf:color=gray
        case .gray:
            return t.colorBackgroundGray
        }
    }

    private var rootBorderRadius: CGFloat? {
        // werewolf:property=root.border-radius
        return t.radiusFull
    }

    private var rootColor: Color? {
        // werewolf:property=root.color
        switch color {
        // werewolf:color=pink
        case .pink:
            return t.colorTextPink
        // werewolf:color=red
        case .red:
            return t.colorTextRed
        // werewolf:color=orange
        case .orange:
            return t.colorTextOrange
        // werewolf:color=yellow
        case .yellow:
            return t.colorTextYellow
        // werewolf:color=green
        case .green:
            return t.colorTextGreen
        // werewolf:color=teal
        case .teal:
            return t.colorTextTeal
        // werewolf:color=blue
        case .blue:
            return t.colorTextBlue
        // werewolf:color=purple
        case .purple:
            return t.colorTextPurple
        // werewolf:color=gray
        case .gray:
            return t.colorTextGray
        }
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }

    private var rootFontSize: CGFloat? {
        // werewolf:property=root.font-size
        return t.fontSizeXs
    }

    private var rootFontWeight: Double? {
        // werewolf:property=root.font-weight
        return t.fontWeightMedium
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        return t.spacingXs
    }

    private var rootHeight: CGFloat? {
        // werewolf:property=root.height
        return t.sizeInlineSm
    }

    private var rootPaddingInline: CGFloat? {
        // werewolf:property=root.padding-inline
        return t.spacingSm
    }

    private var swatchBorderColor: Color? {
        // werewolf:property=swatch.border-color
        return t.colorBorderStrong
    }

    private var swatchBorderRadius: CGFloat? {
        // werewolf:property=swatch.border-radius
        return t.radiusFull
    }

    private var swatchBorderWidth: CGFloat? {
        // werewolf:property=swatch.border-width
        return t.borderWidth
    }

    private var iconColor: Color? {
        // werewolf:property=icon.color
        switch color {
        // werewolf:color=pink
        case .pink:
            return t.colorTextPink
        // werewolf:color=red
        case .red:
            return t.colorTextRed
        // werewolf:color=orange
        case .orange:
            return t.colorTextOrange
        // werewolf:color=yellow
        case .yellow:
            return t.colorTextYellow
        // werewolf:color=green
        case .green:
            return t.colorTextGreen
        // werewolf:color=teal
        case .teal:
            return t.colorTextTeal
        // werewolf:color=blue
        case .blue:
            return t.colorTextBlue
        // werewolf:color=purple
        case .purple:
            return t.colorTextPurple
        // werewolf:color=gray
        case .gray:
            return t.colorTextGray
        }
    }

    private var iconHeight: CGFloat? {
        // werewolf:property=icon.height
        return t.sizeIconSm
    }

    private var iconWidth: CGFloat? {
        // werewolf:property=icon.width
        return t.sizeIconSm
    }

    private var removeBorderRadius: CGFloat? {
        // werewolf:property=remove.border-radius
        return t.radiusFull
    }

    private var removeOutlineColor: Color? {
        // werewolf:property=remove.outline-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var removeOutlineOffset: CGFloat? {
        // werewolf:property=remove.outline-offset
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var removeOutlineWidth: CGFloat? {
        // werewolf:property=remove.outline-width
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineWidthFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var removeOverlay: Color? {
        // werewolf:property=remove.overlay
        // werewolf:state=pressed
        if isPressed {
            return t.colorOverlayPressed
        }
        // werewolf:state=hover
        if isHovered {
            return t.colorOverlayHover
        }
        // werewolf:state=default
        return nil
    }

    private var removeScale: Double? {
        // werewolf:property=remove.scale
        // werewolf:state=pressed
        if isPressed {
            return t.scalePressed
        }
        // werewolf:state=default
        return nil
    }

    private var removeTransitionDuration: TimeInterval? {
        // werewolf:property=remove.transition-duration
        return t.durationFast
    }

    private var removeTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=remove.transition-timing-function
        return t.easeStandard
    }

    private var rootShape: some InsettableShape {
        Capsule()
    }

    private var swatchShape: some InsettableShape {
        Capsule()
    }

    private var removeShape: some InsettableShape {
        Capsule()
    }
}

private extension View {
    @ViewBuilder
    func applying<Value, Result: View>(_ value: Value?, _ transform: (Self, Value) -> Result) -> some View {
        if let value {
            transform(self, value)
        } else {
            self
        }
    }
}
