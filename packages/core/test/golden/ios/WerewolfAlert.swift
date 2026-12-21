// Generated file, must not be edited by hand. Source: components/alert.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfAlertVariant {
    case info
    case success
    case warning
    case danger
}

public struct WerewolfAlert: View {
    private let action: AnyView?
    private let icon: AnyView?
    private let iconHidden: Bool
    private let title: AnyView?
    private let variant: WerewolfAlertVariant
    private let children: AnyView?

    public init(
        action: AnyView? = nil,
        icon: AnyView? = nil,
        iconHidden: Bool = false,
        title: AnyView? = nil,
        variant: WerewolfAlertVariant = .info,
        children: AnyView? = nil
    ) {
        self.action = action
        self.icon = icon
        self.iconHidden = iconHidden
        self.title = title
        self.variant = variant
        self.children = children
    }

    public var body: some View {
        WerewolfAlertRendering(action: action, icon: icon, iconHidden: iconHidden, title: title, variant: variant, children: children, isPressed: false)
    }
}

private struct WerewolfAlertRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons
    @State private var isHovered = false
    @FocusState private var isFocused: Bool

    let action: AnyView?
    let icon: AnyView?
    let iconHidden: Bool
    let title: AnyView?
    let variant: WerewolfAlertVariant
    let children: AnyView?
    let isPressed: Bool

    var body: some View {
        HStack(alignment: .top, spacing: rootGap ?? 0) {
            if !iconHidden {
                HStack(alignment: .top) {
                    if let icon {
                        icon
                            .applying(iconColor) { $0.foregroundStyle($1) }
                            .applying(iconWidth) { $0.font(.system(size: $1)).frame(width: $1) }
                            .applying(iconHeight) { $0.frame(height: $1) }
                            .accessibilityHidden(true)
                    }
                    if icon == nil {
                        HStack(alignment: .center) {
                            if variant == .info {
                                werewolfIcons.infoCircle
                                    .resizable()
                                    .scaledToFit()
                                    .frame(width: iconWidth ?? 0, height: iconHeight ?? 0)
                                    .foregroundStyle(iconColor ?? .clear)
                                    .accessibilityHidden(true)
                            }
                            if variant == .success {
                                werewolfIcons.circleCheck
                                    .resizable()
                                    .scaledToFit()
                                    .frame(width: iconWidth ?? 0, height: iconHeight ?? 0)
                                    .foregroundStyle(iconColor ?? .clear)
                                    .accessibilityHidden(true)
                            }
                            if variant == .warning {
                                werewolfIcons.alertTriangle
                                    .resizable()
                                    .scaledToFit()
                                    .frame(width: iconWidth ?? 0, height: iconHeight ?? 0)
                                    .foregroundStyle(iconColor ?? .clear)
                                    .accessibilityHidden(true)
                            }
                            if variant == .danger {
                                werewolfIcons.alertCircle
                                    .resizable()
                                    .scaledToFit()
                                    .frame(width: iconWidth ?? 0, height: iconHeight ?? 0)
                                    .foregroundStyle(iconColor ?? .clear)
                                    .accessibilityHidden(true)
                            }
                        }
                    }
                }
            }
            VStack(alignment: .leading, spacing: contentGap ?? 0) {
                if let title {
                    title
                        .applying(titleFontSize) { $0.werewolfFont(.sans, size: $1, weight: titleFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                        .fixedSize(horizontal: false, vertical: true)
                        .accessibilityAddTraits(.isHeader)
                }
                if let children {
                    children
                        .applying(bodyFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                        .fixedSize(horizontal: false, vertical: true)
                }
                if let action {
                    action
                        .applying(actionsPaddingBlock) { $0.padding(.vertical, $1) }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .applying(rootFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
        .applying(rootColor) { $0.foregroundStyle($1) }
        .applying(rootPaddingInline) { $0.padding(.horizontal, $1) }
        .applying(rootPaddingBlock) { $0.padding(.vertical, $1) }
        .frame(maxWidth: .infinity)
        .background(rootShape.fill(rootBackgroundColor ?? .clear))
        .overlay(rootShape.strokeBorder(rootBorderColor ?? .clear, lineWidth: rootBorderWidth ?? 0))
    }

    private var rootBackgroundColor: Color? {
        // werewolf:property=root.background-color
        switch variant {
        // werewolf:variant=info
        case .info:
            return t.colorBackgroundInfo
        // werewolf:variant=success
        case .success:
            return t.colorBackgroundSuccess
        // werewolf:variant=warning
        case .warning:
            return t.colorBackgroundWarning
        // werewolf:variant=danger
        case .danger:
            return t.colorBackgroundDanger
        }
    }

    private var rootBorderColor: Color? {
        // werewolf:property=root.border-color
        switch variant {
        // werewolf:variant=info
        case .info:
            return t.colorBorderInfo
        // werewolf:variant=success
        case .success:
            return t.colorBorderSuccess
        // werewolf:variant=warning
        case .warning:
            return t.colorBorderWarning
        // werewolf:variant=danger
        case .danger:
            return t.colorBorderDanger
        }
    }

    private var rootBorderRadius: CGFloat? {
        // werewolf:property=root.border-radius
        return t.radiusContainer
    }

    private var rootBorderWidth: CGFloat? {
        // werewolf:property=root.border-width
        return t.borderWidth
    }

    private var rootColor: Color? {
        // werewolf:property=root.color
        return t.colorTextPrimary
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }

    private var rootFontSize: CGFloat? {
        // werewolf:property=root.font-size
        return t.fontSizeSm
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        return t.spacingMd
    }

    private var rootPaddingBlock: CGFloat? {
        // werewolf:property=root.padding-block
        return t.spacingMd
    }

    private var rootPaddingInline: CGFloat? {
        // werewolf:property=root.padding-inline
        return t.spacingLg
    }

    private var iconColor: Color? {
        // werewolf:property=icon.color
        switch variant {
        // werewolf:variant=info
        case .info:
            return t.colorTextInfo
        // werewolf:variant=success
        case .success:
            return t.colorTextSuccess
        // werewolf:variant=warning
        case .warning:
            return t.colorTextWarning
        // werewolf:variant=danger
        case .danger:
            return t.colorTextDanger
        }
    }

    private var iconHeight: CGFloat? {
        // werewolf:property=icon.height
        return t.lineHeightSm
    }

    private var iconWidth: CGFloat? {
        // werewolf:property=icon.width
        return t.sizeIconMd
    }

    private var contentGap: CGFloat? {
        // werewolf:property=content.gap
        return t.spacingXs
    }

    private var titleFontSize: CGFloat? {
        // werewolf:property=title.font-size
        return t.fontSizeSm
    }

    private var titleFontWeight: Double? {
        // werewolf:property=title.font-weight
        return t.fontWeightMedium
    }

    private var bodyFontSize: CGFloat? {
        // werewolf:property=body.font-size
        return t.fontSizeSm
    }

    private var actionsPaddingBlock: CGFloat? {
        // werewolf:property=actions.padding-block
        return t.spacingXs
    }

    private var closeBorderRadius: CGFloat? {
        // werewolf:property=close.border-radius
        return t.radiusInner
    }

    private var closeColor: Color? {
        // werewolf:property=close.color
        return t.colorIconPrimary
    }

    private var closeOutlineColor: Color? {
        // werewolf:property=close.outline-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var closeOutlineOffset: CGFloat? {
        // werewolf:property=close.outline-offset
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var closeOutlineWidth: CGFloat? {
        // werewolf:property=close.outline-width
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineWidthFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var closeOverlay: Color? {
        // werewolf:property=close.overlay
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

    private var closeScale: Double? {
        // werewolf:property=close.scale
        // werewolf:state=pressed
        if isPressed {
            return t.scalePressed
        }
        // werewolf:state=default
        return nil
    }

    private var closeTransitionDuration: TimeInterval? {
        // werewolf:property=close.transition-duration
        return t.durationFast
    }

    private var closeTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=close.transition-timing-function
        return t.easeStandard
    }

    private var rootShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: rootBorderRadius ?? 0, theme: t)
    }

    private var closeShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: closeBorderRadius ?? 0, theme: t)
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
