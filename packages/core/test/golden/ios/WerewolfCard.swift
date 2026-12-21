// Generated file, must not be edited by hand. Source: components/card.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfCardSize {
    case sm
    case md
}

public enum WerewolfCardVariant {
    case outline
    case sunken
    case glass
}

public struct WerewolfCard<ContentContent: View>: View {
    private let description: AnyView?
    private let footer: AnyView?
    private let size: WerewolfCardSize
    private let title: AnyView?
    private let variant: WerewolfCardVariant
    private let content: ContentContent

    public init(
        description: AnyView? = nil,
        footer: AnyView? = nil,
        size: WerewolfCardSize = .md,
        title: AnyView? = nil,
        variant: WerewolfCardVariant = .outline,
        @ViewBuilder content: () -> ContentContent
    ) {
        self.description = description
        self.footer = footer
        self.size = size
        self.title = title
        self.variant = variant
        self.content = content()
    }

    public var body: some View {
        WerewolfCardRendering(description: description, footer: footer, size: size, title: title, variant: variant, isPressed: false, content: content)
    }
}

private struct WerewolfCardRendering<ContentContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    let description: AnyView?
    let footer: AnyView?
    let size: WerewolfCardSize
    let title: AnyView?
    let variant: WerewolfCardVariant
    let isPressed: Bool
    let content: ContentContent

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            if let title {
                VStack(alignment: .leading, spacing: headerGap ?? 0) {
                    title
                        .applying(titleFontSize) { $0.werewolfFont(.sans, size: $1, weight: titleFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                        .applying(titleColor) { $0.foregroundStyle($1) }
                        .fixedSize(horizontal: false, vertical: true)
                    if let description {
                        description
                            .applying(descriptionFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                            .applying(descriptionColor) { $0.foregroundStyle($1) }
                            .fixedSize(horizontal: false, vertical: true)
                    }
                }
                .applying(headerPadding) { $0.padding($1) }
            }
            if title == nil {
                VStack(alignment: .leading, spacing: 0) {
                }
                .applying(contentFirstPaddingTop) { $0.padding(.top, $1) }
            }
            VStack(alignment: .leading, spacing: 0) {
                content
            }
            .applying(contentPaddingInline) { $0.padding(.horizontal, $1) }
            .applying(contentPaddingBottom) { $0.padding(.bottom, $1) }
            if let footer {
                HStack(alignment: .center, spacing: footerGap ?? 0) {
                    footer
                }
                .applying(footerPaddingInline) { $0.padding(.horizontal, $1) }
                .applying(footerPaddingBottom) { $0.padding(.bottom, $1) }
            }
        }
        .werewolfFont(.sans, weight: .regular)
        .applying(rootColor) { $0.foregroundStyle($1) }
        .applying(rootBoxShadow) { $0.werewolfInsetShadow($1, in: rootShape, edge: rootBorderWidth ?? 0) }
        .applying(rootBackgroundColor == t.colorBackgroundMaterialChrome ? rootBackgroundColor : nil) { $0.werewolfGlass(in: rootShape, fill: $1) }
        .background(rootShape.fill((rootBackgroundColor == t.colorBackgroundMaterialChrome ? nil : rootBackgroundColor) ?? .clear))
        .overlay(rootShape.strokeBorder(rootBackgroundColor == t.colorBackgroundMaterialChrome ? .clear : (rootBorderColor ?? .clear), lineWidth: rootBackgroundColor == t.colorBackgroundMaterialChrome ? 0 : (rootBorderWidth ?? 0)))
        .applying(rootBoxShadow) { $0.applyingShadows($1) }
    }

    private var rootBackgroundColor: Color? {
        // werewolf:property=root.background-color
        switch variant {
        // werewolf:variant=outline
        case .outline:
            return t.colorBackgroundSurface
        // werewolf:variant=sunken
        case .sunken:
            return t.colorBackgroundSunken
        // werewolf:variant=glass
        case .glass:
            return t.colorBackgroundMaterialChrome
        }
    }

    private var rootBorderColor: Color? {
        // werewolf:property=root.border-color
        switch variant {
        // werewolf:variant=outline
        case .outline:
            return nil
        // werewolf:variant=sunken
        case .sunken:
            return t.colorBorder
        // werewolf:variant=glass
        case .glass:
            return nil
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

    private var rootBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=root.box-shadow
        switch variant {
        // werewolf:variant=outline
        case .outline:
            return t.shadowPanel
        // werewolf:variant=sunken
        case .sunken:
            return t.shadowInset
        // werewolf:variant=glass
        case .glass:
            return t.shadowMed
        }
    }

    private var rootColor: Color? {
        // werewolf:property=root.color
        return t.colorTextPrimary
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }

    private var headerGap: CGFloat? {
        // werewolf:property=header.gap
        return t.spacingSm
    }

    private var headerPadding: CGFloat? {
        // werewolf:property=header.padding
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingLg
        // werewolf:size=md
        case .md:
            return t.spacingXl
        }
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

    private var contentFirstPaddingTop: CGFloat? {
        // werewolf:property=contentFirst.padding-top
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingLg
        // werewolf:size=md
        case .md:
            return t.spacingXl
        }
    }

    private var contentPaddingBottom: CGFloat? {
        // werewolf:property=content.padding-bottom
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingLg
        // werewolf:size=md
        case .md:
            return t.spacingXl
        }
    }

    private var contentPaddingInline: CGFloat? {
        // werewolf:property=content.padding-inline
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingLg
        // werewolf:size=md
        case .md:
            return t.spacingXl
        }
    }

    private var footerGap: CGFloat? {
        // werewolf:property=footer.gap
        return t.spacingSm
    }

    private var footerPaddingBottom: CGFloat? {
        // werewolf:property=footer.padding-bottom
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingLg
        // werewolf:size=md
        case .md:
            return t.spacingXl
        }
    }

    private var footerPaddingInline: CGFloat? {
        // werewolf:property=footer.padding-inline
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingLg
        // werewolf:size=md
        case .md:
            return t.spacingXl
        }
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
