// Generated file, must not be edited by hand. Source: components/empty-state.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public struct WerewolfEmptyState: View {
    private let action: AnyView?
    private let description: AnyView?
    private let icon: AnyView?
    private let title: AnyView?

    public init(
        action: AnyView? = nil,
        description: AnyView? = nil,
        icon: AnyView? = nil,
        title: AnyView? = nil
    ) {
        self.action = action
        self.description = description
        self.icon = icon
        self.title = title
    }

    public var body: some View {
        WerewolfEmptyStateRendering(action: action, description: description, icon: icon, title: title, isPressed: false)
    }
}

private struct WerewolfEmptyStateRendering: View {
    @Environment(\.werewolfTheme) private var t

    let action: AnyView?
    let description: AnyView?
    let icon: AnyView?
    let title: AnyView?
    let isPressed: Bool

    var body: some View {
        VStack(alignment: .center, spacing: rootGap ?? 0) {
            if let icon {
                icon
                    .applying(iconColor) { $0.foregroundStyle($1) }
                    .accessibilityHidden(true)
            }
            if let title {
                title
                    .applying(titleFontSize) { $0.werewolfFont(.sans, size: $1, weight: titleFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                    .applying(titleColor) { $0.foregroundStyle($1) }
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityAddTraits(.isHeader)
            }
            if let description {
                description
                    .applying(descriptionFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                    .applying(descriptionColor) { $0.foregroundStyle($1) }
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(maxWidth: descriptionMaxWidth)
            }
            if let action {
                HStack(alignment: .center, spacing: actionsGap ?? 0) {
                    action
                }
            }
        }
        .applying(rootPadding) { $0.padding($1) }
        .multilineTextAlignment(.center)
        .frame(maxWidth: .infinity)
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        return t.spacingLg
    }

    private var rootPadding: CGFloat? {
        // werewolf:property=root.padding
        return t.spacing2xl
    }

    private var iconColor: Color? {
        // werewolf:property=icon.color
        return t.colorIconSecondary
    }

    private var titleColor: Color? {
        // werewolf:property=title.color
        return t.colorTextPrimary
    }

    private var titleFontSize: CGFloat? {
        // werewolf:property=title.font-size
        return t.fontSizeMd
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

    private var descriptionMaxWidth: CGFloat? {
        // werewolf:property=description.max-width
        return t.sizePanelMd
    }

    private var actionsGap: CGFloat? {
        // werewolf:property=actions.gap
        return t.spacingSm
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
