// Generated file, must not be edited by hand. Source: components/toast.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfToastVariant {
    case `default`
    case success
    case danger
    case warning
    case info
}

public struct WerewolfToast: View {
    @Environment(\.werewolfStrings) private var strings
    private let action: AnyView?
    private let description: AnyView?
    private let dismissLabel: String?
    private let dismissible: Bool
    private let icon: AnyView?
    private let onDismiss: () -> Void
    private let title: AnyView?
    private let variant: WerewolfToastVariant

    public init(
        action: AnyView? = nil,
        description: AnyView? = nil,
        dismissLabel: String? = nil,
        dismissible: Bool = true,
        icon: AnyView? = nil,
        onDismiss: @escaping () -> Void = {},
        title: AnyView? = nil,
        variant: WerewolfToastVariant = .default
    ) {
        self.action = action
        self.description = description
        self.dismissLabel = dismissLabel
        self.dismissible = dismissible
        self.icon = icon
        self.onDismiss = onDismiss
        self.title = title
        self.variant = variant
    }

    public var body: some View {
        WerewolfToastRendering(action: action, description: description, dismissLabel: dismissLabel ?? strings.dismiss, dismissible: dismissible, icon: icon, onDismiss: onDismiss, title: title, variant: variant, isPressed: false)
    }
}

private struct WerewolfToastRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons
    private let motion = WerewolfMotion()

    let action: AnyView?
    let description: AnyView?
    let dismissLabel: String
    let dismissible: Bool
    let icon: AnyView?
    let onDismiss: () -> Void
    let title: AnyView?
    let variant: WerewolfToastVariant
    let isPressed: Bool

    var body: some View {
        HStack(alignment: description == nil ? .center : .top, spacing: rootGap ?? 0) {
            if let icon {
                icon
                    .applying(iconColor) { $0.foregroundStyle($1) }
                    .accessibilityHidden(true)
            }
            HStack(alignment: description == nil ? .center : .top, spacing: 0) {
                VStack(alignment: .leading, spacing: contentGap ?? 0) {
                    if let title {
                        title
                            .applying(titleFontSize) { $0.werewolfFont(.sans, size: $1, weight: titleFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                            .applying(titleColor) { $0.foregroundStyle($1) }
                    }
                    if let description {
                        description
                            .applying(descriptionFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                            .applying(descriptionColor) { $0.foregroundStyle($1) }
                    }
                    if let action {
                        action
                    }
                }
                Spacer(minLength: 0)
            }
            .fixedSize(horizontal: false, vertical: true)
            if dismissible {
                Button(action: onDismiss) {
                    werewolfIcons.x
                        .resizable()
                        .scaledToFit()
                        .frame(width: closeIconWidth ?? 0, height: closeIconHeight ?? 0)
                        .foregroundStyle(closeIconColor ?? .clear)
                        .accessibilityHidden(true)
                }
                .buttonStyle(.plain)
                .accessibilityLabel(dismissLabel)
                .werewolfHitArea()
                .padding(.vertical, -max(0, t.sizeTargetMin - (closeIconHeight ?? 0)) / 2)
                .padding(.horizontal, -max(0, t.sizeTargetMin - (closeIconWidth ?? 0)) / 2)
            }
        }
        .applying(rootColor) { $0.foregroundStyle($1) }
        .applying(rootPaddingInline) { $0.padding(.horizontal, $1) }
        .applying(rootPaddingBlock) { $0.padding(.vertical, $1) }
        .applying(rootBoxShadow) { $0.werewolfInsetShadow($1, in: rootShape, edge: rootBorderWidth ?? 0) }
        .background(rootShape.fill(rootBackgroundColor ?? .clear))
        .overlay(rootShape.strokeBorder(rootBorderColor ?? .clear, lineWidth: rootBorderWidth ?? 0))
        .applying(rootBoxShadow) { $0.applyingShadows($1) }
        .animation(rootTransitionTimingFunction.flatMap { easing in rootTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
    }

    private var stateKey: [Bool] {
        []
    }

    private var rootBackgroundColor: Color? {
        // werewolf:property=root.background-color
        return t.colorBackgroundRaised
    }

    private var rootBorderColor: Color? {
        // werewolf:property=root.border-color
        return t.colorBorder
    }

    private var rootBorderRadius: CGFloat? {
        // werewolf:property=root.border-radius
        return t.radiusContainer
    }

    private var rootBorderWidth: CGFloat? {
        // werewolf:property=root.border-width
        return t.borderWidth
    }

    private var rootBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=root.box-shadow
        return t.shadowMed
    }

    private var rootColor: Color? {
        // werewolf:property=root.color
        return t.colorTextPrimary
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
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

    private var rootTransitionDuration: TimeInterval? {
        // werewolf:property=root.transition-duration
        return t.durationMedium
    }

    private var rootTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=root.transition-timing-function
        return t.easeEnter
    }

    private var iconColor: Color? {
        // werewolf:property=icon.color
        switch variant {
        // werewolf:variant=default
        case .default:
            return nil
        // werewolf:variant=success
        case .success:
            return t.colorTextSuccess
        // werewolf:variant=danger
        case .danger:
            return t.colorTextDanger
        // werewolf:variant=warning
        case .warning:
            return t.colorTextWarning
        // werewolf:variant=info
        case .info:
            return t.colorTextInfo
        }
    }

    private var contentGap: CGFloat? {
        // werewolf:property=content.gap
        return t.spacingXs
    }

    private var titleColor: Color? {
        // werewolf:property=title.color
        return t.colorTextPrimary
    }

    private var titleFontSize: CGFloat? {
        // werewolf:property=title.font-size
        return t.fontSizeSm
    }

    private var titleFontWeight: Double? {
        // werewolf:property=title.font-weight
        return t.fontWeightMedium
    }

    private var descriptionColor: Color? {
        // werewolf:property=description.color
        return t.colorTextSecondary
    }

    private var descriptionFontSize: CGFloat? {
        // werewolf:property=description.font-size
        return t.fontSizeSm
    }

    private var closeBorderRadius: CGFloat? {
        // werewolf:property=close.border-radius
        return t.radiusElement
    }

    private var closeColor: Color? {
        // werewolf:property=close.color
        return t.colorIconSecondary
    }

    private var closeTransitionDuration: TimeInterval? {
        // werewolf:property=close.transition-duration
        return t.durationFast
    }

    private var closeTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=close.transition-timing-function
        return t.easeStandard
    }

    private var closeIconColor: Color? {
        // werewolf:property=closeIcon.color
        return t.colorIconSecondary
    }

    private var closeIconHeight: CGFloat? {
        // werewolf:property=closeIcon.height
        return t.sizeIconMd
    }

    private var closeIconWidth: CGFloat? {
        // werewolf:property=closeIcon.width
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

    func applyingShadows(_ layers: [WerewolfShadowLayer]) -> some View {
        let outer = layers.filter { !$0.inset }
        guard !outer.isEmpty else { return AnyView(self) }
        return outer.reduce(AnyView(self.compositingGroup())) { view, layer in
            AnyView(view.shadow(color: layer.color, radius: layer.blur / 2, x: layer.x, y: layer.y))
        }
    }
}
