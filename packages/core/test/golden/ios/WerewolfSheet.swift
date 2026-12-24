// Generated file, must not be edited by hand. Source: components/sheet.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfSheetSize {
    case sm
    case md
    case lg
    case full
}

public struct WerewolfSheet<ContentContent: View>: View {
    @Environment(\.werewolfStrings) private var strings
    private let isPresented: Binding<Bool>
    private let description: AnyView?
    private let footer: AnyView?
    private let handleLabel: String?
    private let showCloseButton: Bool
    private let size: WerewolfSheetSize
    private let swipeToDismiss: Bool
    private let title: String
    private let content: ContentContent

    public init(
        isPresented: Binding<Bool>,
        title: String,
        description: AnyView? = nil,
        footer: AnyView? = nil,
        handleLabel: String? = nil,
        showCloseButton: Bool = true,
        size: WerewolfSheetSize = .md,
        swipeToDismiss: Bool = true,
        @ViewBuilder content: () -> ContentContent
    ) {
        self.isPresented = isPresented
        self.description = description
        self.footer = footer
        self.handleLabel = handleLabel
        self.showCloseButton = showCloseButton
        self.size = size
        self.swipeToDismiss = swipeToDismiss
        self.title = title
        self.content = content()
    }

    private var detent: WerewolfDetent {
        switch size {
        case .sm: return .sm
        case .md: return .md
        case .lg: return .lg
        case .full: return .full
        }
    }

    public var body: some View {
        Color.clear
            .frame(width: 0, height: 0)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
            .werewolfPresent(isPresented, layer: .sheet, title: title, detent: detent, dismissOnScrim: true, swipeToDismiss: swipeToDismiss) {
                WerewolfSheetRendering(description: description, footer: footer, handleLabel: handleLabel ?? strings.sheetHandle, showCloseButton: showCloseButton, size: size, swipeToDismiss: swipeToDismiss, title: title, isPressed: false, content: content)
            }
    }
}

private struct WerewolfSheetRendering<ContentContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.dismiss) private var dismiss
    @State private var headerHeight: CGFloat = 0
    @State private var bodyHeight: CGFloat = 0
    @State private var footerHeight: CGFloat = 0

    let description: AnyView?
    let footer: AnyView?
    let handleLabel: String
    let showCloseButton: Bool
    let size: WerewolfSheetSize
    let swipeToDismiss: Bool
    let title: String
    let isPressed: Bool
    let content: ContentContent

    var body: some View {
        VStack(alignment: .leading, spacing: contentGap ?? 0) {
            HStack(alignment: .top, spacing: headerGap ?? 0) {
                VStack(alignment: .leading, spacing: headerGap ?? 0) {
                    Text(title)
                        .applying(titleFontSize) { $0.werewolfFont(.sans, size: $1, weight: titleFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular, lineHeight: titleLineHeight) }
                        .applying(titleColor) { $0.foregroundStyle($1) }
                    if let description {
                        description
                            .applying(descriptionFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                            .applying(descriptionColor) { $0.foregroundStyle($1) }
                    }
                }
                Spacer(minLength: 0)
                if showCloseButton {
                    WerewolfSheetCloseButton { dismiss() }
                }
            }
            .werewolfMeasureHeight { headerHeight = $0 }
            ScrollView(.vertical) {
                content
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .werewolfMeasureHeight { bodyHeight = $0 }
                    .padding(.horizontal, contentPadding ?? 0)
                    .padding(.vertical, t.spacingSm)
            }
            .modifier(WerewolfSheetDecoration(viewport: true))
            .padding(.horizontal, -(contentPadding ?? 0))
            .padding(.vertical, -t.spacingSm)
            if let footer {
                HStack(alignment: .center, spacing: footerGap ?? 0) {
                    Spacer(minLength: 0)
                    footer
                }
                .werewolfMeasureHeight { footerHeight = $0 }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .applying(contentColor) { $0.foregroundStyle($1) }
        .applying(contentPadding) { $0.padding($1) }
        .background(contentShape.fill(contentBackgroundColor ?? .clear))
        .werewolfSheetMeasuredHeight(header: headerHeight, body: bodyHeight, footer: footerHeight, hasFooter: footer != nil, gap: contentGap ?? 0, padding: contentPadding ?? 0)
    }

    private var contentBackgroundColor: Color? {
        // werewolf:property=content.background-color
        return t.colorBackgroundRaised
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
        RoundedRectangle(cornerRadius: 0)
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
