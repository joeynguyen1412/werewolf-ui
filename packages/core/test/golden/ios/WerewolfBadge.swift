// Generated file, must not be edited by hand. Source: components/badge.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfBadgeSize {
    case sm
    case md
}

public enum WerewolfBadgeVariant {
    case `default`
    case accent
    case outline
    case destructive
    case success
    case warning
    case info
    case red
    case orange
    case yellow
    case green
    case teal
    case blue
    case purple
    case pink
}

public struct WerewolfBadge<LabelContent: View>: View {
    private let accessibilityLabel: String
    private let dot: Bool
    private let ring: Bool
    private let size: WerewolfBadgeSize
    private let variant: WerewolfBadgeVariant
    private let icon: AnyView?
    private let label: LabelContent

    public init(
        dot: Bool = false,
        size: WerewolfBadgeSize = .md,
        variant: WerewolfBadgeVariant = .default,
        icon: AnyView? = nil,
        @ViewBuilder label: () -> LabelContent
    ) {
        self.accessibilityLabel = ""
        self.dot = dot
        self.ring = false
        self.size = size
        self.variant = variant
        self.icon = icon
        self.label = label()
    }

    public var body: some View {
        WerewolfBadgeRendering(accessibilityLabel: accessibilityLabel, dot: dot, ring: ring, size: size, variant: variant, icon: icon, isPressed: false, label: label)
    }
}

extension WerewolfBadge where LabelContent == EmptyView {
    public init(
        accessibilityLabel: String,
        ring: Bool = false,
        variant: WerewolfBadgeVariant = .default
    ) {
        self.accessibilityLabel = accessibilityLabel
        self.dot = true
        self.ring = ring
        self.size = .md
        self.variant = variant
        self.icon = nil
        self.label = EmptyView()
    }
}

private struct WerewolfBadgeRendering<LabelContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    let accessibilityLabel: String
    let dot: Bool
    let ring: Bool
    let size: WerewolfBadgeSize
    let variant: WerewolfBadgeVariant
    let icon: AnyView?
    let isPressed: Bool
    let label: LabelContent

    var body: some View {
        if LabelContent.self == EmptyView.self {
            Circle()
                .fill(dotBackgroundColor ?? .clear)
                .applying(dotWidth) { $0.frame(width: $1) }
                .applying(dotHeight) { $0.frame(height: $1) }
                .applying(dotBoxShadow) { $0.applyingShadows($1) }
                .applying(ring ? ringPadding : nil) { $0.padding($1) }
                .background(ringShape.fill((ring ? ringBackgroundColor : nil) ?? .clear))
                .accessibilityElement()
                .accessibilityLabel(accessibilityLabel)
                .accessibilityHidden(accessibilityLabel.isEmpty)
                .accessibilityAddTraits(.isImage)
        } else {
            HStack(alignment: .center, spacing: rootGap ?? 0) {
                if dot {
                    Circle()
                        .fill(dotBackgroundColor ?? .clear)
                        .applying(dotWidth) { $0.frame(width: $1) }
                        .applying(dotHeight) { $0.frame(height: $1) }
                        .applying(dotBoxShadow) { $0.applyingShadows($1) }
                }
                if let icon {
                    icon
                        .applying(iconColor) { $0.foregroundStyle($1) }
                        .applying(iconWidth) { $0.font(.system(size: $1)).frame(width: $1) }
                        .applying(iconHeight) { $0.frame(height: $1) }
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
            .overlay(rootShape.strokeBorder(rootBorderColor ?? .clear, lineWidth: rootBorderWidth ?? 0))
        }
    }

    private var rootBackgroundColor: Color? {
        // werewolf:property=root.background-color
        switch variant {
        // werewolf:variant=default
        case .default:
            return t.colorBackgroundGray
        // werewolf:variant=accent
        case .accent:
            return t.colorAccentMuted
        // werewolf:variant=outline
        case .outline:
            return nil
        // werewolf:variant=destructive
        case .destructive:
            return t.colorBackgroundDanger
        // werewolf:variant=success
        case .success:
            return t.colorBackgroundSuccess
        // werewolf:variant=warning
        case .warning:
            return t.colorBackgroundWarning
        // werewolf:variant=info
        case .info:
            return t.colorBackgroundInfo
        // werewolf:variant=red
        case .red:
            return t.colorBackgroundRed
        // werewolf:variant=orange
        case .orange:
            return t.colorBackgroundOrange
        // werewolf:variant=yellow
        case .yellow:
            return t.colorBackgroundYellow
        // werewolf:variant=green
        case .green:
            return t.colorBackgroundGreen
        // werewolf:variant=teal
        case .teal:
            return t.colorBackgroundTeal
        // werewolf:variant=blue
        case .blue:
            return t.colorBackgroundBlue
        // werewolf:variant=purple
        case .purple:
            return t.colorBackgroundPurple
        // werewolf:variant=pink
        case .pink:
            return t.colorBackgroundPink
        }
    }

    private var rootBorderColor: Color? {
        // werewolf:property=root.border-color
        switch variant {
        // werewolf:variant=default
        case .default:
            return nil
        // werewolf:variant=accent
        case .accent:
            return nil
        // werewolf:variant=outline
        case .outline:
            return t.colorBorder
        // werewolf:variant=destructive
        case .destructive:
            return nil
        // werewolf:variant=success
        case .success:
            return nil
        // werewolf:variant=warning
        case .warning:
            return nil
        // werewolf:variant=info
        case .info:
            return nil
        // werewolf:variant=red
        case .red:
            return nil
        // werewolf:variant=orange
        case .orange:
            return nil
        // werewolf:variant=yellow
        case .yellow:
            return nil
        // werewolf:variant=green
        case .green:
            return nil
        // werewolf:variant=teal
        case .teal:
            return nil
        // werewolf:variant=blue
        case .blue:
            return nil
        // werewolf:variant=purple
        case .purple:
            return nil
        // werewolf:variant=pink
        case .pink:
            return nil
        }
    }

    private var rootBorderRadius: CGFloat? {
        // werewolf:property=root.border-radius
        return t.radiusElement
    }

    private var rootBorderWidth: CGFloat? {
        // werewolf:property=root.border-width
        return t.borderWidth
    }

    private var rootColor: Color? {
        // werewolf:property=root.color
        switch variant {
        // werewolf:variant=default
        case .default:
            return t.colorTextGray
        // werewolf:variant=accent
        case .accent:
            return t.colorTextOnMuted
        // werewolf:variant=outline
        case .outline:
            return t.colorTextPrimary
        // werewolf:variant=destructive
        case .destructive:
            return t.colorTextDanger
        // werewolf:variant=success
        case .success:
            return t.colorTextSuccess
        // werewolf:variant=warning
        case .warning:
            return t.colorTextWarning
        // werewolf:variant=info
        case .info:
            return t.colorTextInfo
        // werewolf:variant=red
        case .red:
            return t.colorTextRed
        // werewolf:variant=orange
        case .orange:
            return t.colorTextOrange
        // werewolf:variant=yellow
        case .yellow:
            return t.colorTextYellow
        // werewolf:variant=green
        case .green:
            return t.colorTextGreen
        // werewolf:variant=teal
        case .teal:
            return t.colorTextTeal
        // werewolf:variant=blue
        case .blue:
            return t.colorTextBlue
        // werewolf:variant=purple
        case .purple:
            return t.colorTextPurple
        // werewolf:variant=pink
        case .pink:
            return t.colorTextPink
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
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.sizeInlineSm
        // werewolf:size=md
        case .md:
            return t.sizeInlineMd
        }
    }

    private var rootPaddingInline: CGFloat? {
        // werewolf:property=root.padding-inline
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingXs
        // werewolf:size=md
        case .md:
            return t.spacingSm
        }
    }

    private var dotBackgroundColor: Color? {
        // werewolf:property=dot.background-color
        switch variant {
        // werewolf:variant=default
        case .default:
            return t.colorGray
        // werewolf:variant=accent
        case .accent:
            return t.colorAccentHot
        // werewolf:variant=outline
        case .outline:
            return t.colorGray
        // werewolf:variant=destructive
        case .destructive:
            return t.colorDanger
        // werewolf:variant=success
        case .success:
            return t.colorSuccess
        // werewolf:variant=warning
        case .warning:
            return t.colorWarning
        // werewolf:variant=info
        case .info:
            return t.colorInfo
        // werewolf:variant=red
        case .red:
            return t.colorRed
        // werewolf:variant=orange
        case .orange:
            return t.colorOrange
        // werewolf:variant=yellow
        case .yellow:
            return t.colorYellow
        // werewolf:variant=green
        case .green:
            return t.colorGreen
        // werewolf:variant=teal
        case .teal:
            return t.colorTeal
        // werewolf:variant=blue
        case .blue:
            return t.colorBlue
        // werewolf:variant=purple
        case .purple:
            return t.colorPurple
        // werewolf:variant=pink
        case .pink:
            return t.colorPink
        }
    }

    private var dotBorderRadius: CGFloat? {
        // werewolf:property=dot.border-radius
        return t.radiusFull
    }

    private var dotBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=dot.box-shadow
        switch variant {
        // werewolf:variant=default
        case .default:
            return nil
        // werewolf:variant=accent
        case .accent:
            return t.shadowGlowAccent
        // werewolf:variant=outline
        case .outline:
            return nil
        // werewolf:variant=destructive
        case .destructive:
            return nil
        // werewolf:variant=success
        case .success:
            return nil
        // werewolf:variant=warning
        case .warning:
            return nil
        // werewolf:variant=info
        case .info:
            return nil
        // werewolf:variant=red
        case .red:
            return nil
        // werewolf:variant=orange
        case .orange:
            return nil
        // werewolf:variant=yellow
        case .yellow:
            return nil
        // werewolf:variant=green
        case .green:
            return nil
        // werewolf:variant=teal
        case .teal:
            return nil
        // werewolf:variant=blue
        case .blue:
            return nil
        // werewolf:variant=purple
        case .purple:
            return nil
        // werewolf:variant=pink
        case .pink:
            return nil
        }
    }

    private var dotHeight: CGFloat? {
        // werewolf:property=dot.height
        return t.spacing2xs * 3
    }

    private var dotWidth: CGFloat? {
        // werewolf:property=dot.width
        return t.spacing2xs * 3
    }

    private var iconColor: Color? {
        // werewolf:property=icon.color
        switch variant {
        // werewolf:variant=default
        case .default:
            return t.colorTextGray
        // werewolf:variant=accent
        case .accent:
            return t.colorIconAccent
        // werewolf:variant=outline
        case .outline:
            return t.colorIconPrimary
        // werewolf:variant=destructive
        case .destructive:
            return t.colorTextDanger
        // werewolf:variant=success
        case .success:
            return t.colorTextSuccess
        // werewolf:variant=warning
        case .warning:
            return t.colorTextWarning
        // werewolf:variant=info
        case .info:
            return t.colorTextInfo
        // werewolf:variant=red
        case .red:
            return t.colorTextRed
        // werewolf:variant=orange
        case .orange:
            return t.colorTextOrange
        // werewolf:variant=yellow
        case .yellow:
            return t.colorTextYellow
        // werewolf:variant=green
        case .green:
            return t.colorTextGreen
        // werewolf:variant=teal
        case .teal:
            return t.colorTextTeal
        // werewolf:variant=blue
        case .blue:
            return t.colorTextBlue
        // werewolf:variant=purple
        case .purple:
            return t.colorTextPurple
        // werewolf:variant=pink
        case .pink:
            return t.colorTextPink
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

    private var ringBackgroundColor: Color? {
        // werewolf:property=ring.background-color
        return t.colorBackgroundPage
    }

    private var ringBorderRadius: CGFloat? {
        // werewolf:property=ring.border-radius
        return t.radiusFull
    }

    private var ringPadding: CGFloat? {
        // werewolf:property=ring.padding
        return t.spacing2xs
    }

    private var rootShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: rootBorderRadius ?? 0, theme: t)
    }

    private var dotShape: some InsettableShape {
        Capsule()
    }

    private var ringShape: some InsettableShape {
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

    func applyingShadows(_ layers: [WerewolfShadowLayer]) -> some View {
        let outer = layers.filter { !$0.inset }
        guard !outer.isEmpty else { return AnyView(self) }
        return outer.reduce(AnyView(self.compositingGroup())) { view, layer in
            AnyView(view.shadow(color: layer.color, radius: layer.blur / 2, x: layer.x, y: layer.y))
        }
    }
}
