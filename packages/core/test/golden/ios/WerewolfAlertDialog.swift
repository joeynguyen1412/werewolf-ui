// Generated file, must not be edited by hand. Source: components/alert-dialog.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfAlertDialogSize {
    case md
}

public struct WerewolfAlertDialog<ActionContent: View, CancelContent: View>: View {
    private let isPresented: Binding<Bool>
    private let description: String
    private let media: AnyView?
    private let size: WerewolfAlertDialogSize
    private let title: String
    private let action: ActionContent
    private let cancel: CancelContent

    public init(
        isPresented: Binding<Bool>,
        title: String,
        description: String,
        media: AnyView? = nil,
        size: WerewolfAlertDialogSize = .md,
        @ViewBuilder action: () -> ActionContent,
        @ViewBuilder cancel: () -> CancelContent
    ) {
        self.isPresented = isPresented
        self.description = description
        self.media = media
        self.size = size
        self.title = title
        self.action = action()
        self.cancel = cancel()
    }

    public var body: some View {
        EmptyView()
            .werewolfPresent(isPresented, layer: .dialog, title: title, dismissOnScrim: false) {
                WerewolfAlertDialogRendering(description: description, media: media, size: size, title: title, isPressed: false, action: action, cancel: cancel)
            }
    }
}

private struct WerewolfAlertDialogRendering<ActionContent: View, CancelContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @AccessibilityFocusState private var initialFocus: Bool

    let description: String
    let media: AnyView?
    let size: WerewolfAlertDialogSize
    let title: String
    let isPressed: Bool
    let action: ActionContent
    let cancel: CancelContent

    var body: some View {
        VStack(alignment: .leading, spacing: contentGap ?? 0) {
            if let media {
                media
                    .accessibilityHidden(true)
            }
            VStack(alignment: .leading, spacing: headerGap ?? 0) {
                Text(title)
                    .applying(titleFontSize) { $0.werewolfFont(.sans, size: $1, weight: titleFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular, lineHeight: titleLineHeight) }
                    .applying(titleColor) { $0.foregroundStyle($1) }
                Text(description)
                    .applying(descriptionFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                    .applying(descriptionColor) { $0.foregroundStyle($1) }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            VStack(alignment: .leading, spacing: footerGap ?? 0) {
                action
                cancel
                    .accessibilityFocused($initialFocus)
                    .onAppear { DispatchQueue.main.async { initialFocus = true } }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .applying(contentColor) { $0.foregroundStyle($1) }
        .applying(contentPadding) { $0.padding($1) }
        .frame(maxWidth: .infinity)
        .applying(contentBoxShadow) { $0.werewolfInsetShadow($1, in: contentShape, edge: contentBorderWidth ?? 0) }
        .background(contentShape.fill(contentBackgroundColor ?? .clear))
        .overlay(contentShape.strokeBorder(contentBorderColor ?? .clear, lineWidth: contentBorderWidth ?? 0))
        .applying(contentBoxShadow) { $0.applyingShadows($1) }
    }

    private var contentBackgroundColor: Color? {
        // werewolf:property=content.background-color
        return t.colorBackgroundRaised
    }

    private var contentBorderColor: Color? {
        // werewolf:property=content.border-color
        return t.colorBorder
    }

    private var contentBorderRadius: CGFloat? {
        // werewolf:property=content.border-radius
        return t.radiusShell
    }

    private var contentBorderWidth: CGFloat? {
        // werewolf:property=content.border-width
        return t.borderWidth
    }

    private var contentBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=content.box-shadow
        return t.shadowHigh
    }

    private var contentColor: Color? {
        // werewolf:property=content.color
        return t.colorTextPrimary
    }

    private var contentFontFamily: String? {
        // werewolf:property=content.font-family
        return t.fontFamilySans
    }

    private var contentGap: CGFloat? {
        // werewolf:property=content.gap
        return t.spacingLg
    }

    private var contentPadding: CGFloat? {
        // werewolf:property=content.padding
        return t.spacingXl
    }

    private var headerGap: CGFloat? {
        // werewolf:property=header.gap
        return t.spacingSm
    }

    private var titleColor: Color? {
        // werewolf:property=title.color
        return t.colorTextPrimary
    }

    private var titleFontSize: CGFloat? {
        // werewolf:property=title.font-size
        return t.heading3Size
    }

    private var titleFontWeight: Double? {
        // werewolf:property=title.font-weight
        return t.heading3Weight
    }

    private var titleLineHeight: CGFloat? {
        // werewolf:property=title.line-height
        return t.heading3Leading
    }

    private var descriptionColor: Color? {
        // werewolf:property=description.color
        return t.colorTextSecondary
    }

    private var descriptionFontSize: CGFloat? {
        // werewolf:property=description.font-size
        return t.fontSizeSm
    }

    private var footerGap: CGFloat? {
        // werewolf:property=footer.gap
        return t.spacingSm
    }

    private var contentShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: contentBorderRadius ?? 0, theme: t)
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
