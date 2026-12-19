// Generated file, must not be edited by hand. Source: components/link.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfLinkVariant {
    case `default`
    case subtle
}

public struct WerewolfLink<ChildrenContent: View>: View {
    @FocusState private var isFocused: Bool
    private let icon: AnyView?
    private let variant: WerewolfLinkVariant
    private let action: () -> Void
    private let children: ChildrenContent

    public init(
        icon: AnyView? = nil,
        variant: WerewolfLinkVariant = .default,
        action: @escaping () -> Void,
        @ViewBuilder children: () -> ChildrenContent
    ) {
        self.icon = icon
        self.variant = variant
        self.action = action
        self.children = children()
    }

    public var body: some View {
        Button(action: action) {
            children
        }
        .buttonStyle(WerewolfLinkButtonStyle(icon: icon, variant: variant, isFocused: isFocused))
        .focused($isFocused)
    }
}

private struct WerewolfLinkButtonStyle: ButtonStyle {
    let icon: AnyView?
    let variant: WerewolfLinkVariant
    let isFocused: Bool

    func makeBody(configuration: Configuration) -> some View {
        WerewolfLinkRendering(icon: icon, variant: variant, isFocused: isFocused, isPressed: configuration.isPressed, children: configuration.label)
    }
}

private struct WerewolfLinkRendering<ChildrenContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    let icon: AnyView?
    let variant: WerewolfLinkVariant
    let isFocused: Bool
    let isPressed: Bool
    let children: ChildrenContent

    var body: some View {
        HStack(alignment: .center, spacing: rootGap ?? 0) {
            children
                .underline()
            if let icon {
                icon
                    .applying(iconColor) { $0.foregroundStyle($1) }
                    .applying(iconWidth) { $0.font(.system(size: $1)).frame(width: $1) }
                    .applying(iconHeight) { $0.frame(height: $1) }
            }
        }
        .werewolfFont(.sans, weight: .regular)
        .applying(rootColor) { $0.foregroundStyle($1) }
        .werewolfFocusRing(rootOutlineColor != nil, in: rootShape)
        .onHover { isHovered = $0 }
        .animation(rootTransitionTimingFunction.flatMap { easing in rootTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
        .werewolfHitArea()
    }

    private var stateKey: [Bool] {
        [isHovered, isFocused]
    }

    private var rootBorderRadius: CGFloat? {
        // werewolf:property=root.border-radius
        return t.radiusInner
    }

    private var rootColor: Color? {
        // werewolf:property=root.color
        switch variant {
        // werewolf:variant=default
        case .default:
            // werewolf:state=hover
            if isHovered {
                return t.colorTextPrimary
            }
            // werewolf:state=default
            return t.colorTextAccent
        // werewolf:variant=subtle
        case .subtle:
            // werewolf:state=hover
            if isHovered {
                return t.colorTextPrimary
            }
            // werewolf:state=default
            return t.colorTextSecondary
        }
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        return t.spacingXs
    }

    private var rootOutlineColor: Color? {
        // werewolf:property=root.outline-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var rootOutlineOffset: CGFloat? {
        // werewolf:property=root.outline-offset
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var rootOutlineWidth: CGFloat? {
        // werewolf:property=root.outline-width
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineWidthFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var rootTransitionDuration: TimeInterval? {
        // werewolf:property=root.transition-duration
        return t.durationFast
    }

    private var rootTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=root.transition-timing-function
        return t.easeStandard
    }

    private var iconColor: Color? {
        // werewolf:property=icon.color
        switch variant {
        // werewolf:variant=default
        case .default:
            return t.colorIconAccent
        // werewolf:variant=subtle
        case .subtle:
            return t.colorIconSecondary
        }
    }

    private var iconHeight: CGFloat? {
        // werewolf:property=icon.height
        return t.sizeIconMd
    }

    private var iconWidth: CGFloat? {
        // werewolf:property=icon.width
        return t.sizeIconMd
    }

    private var rootShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: rootBorderRadius ?? 0, theme: t)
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
