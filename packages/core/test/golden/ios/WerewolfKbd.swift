// Generated file, must not be edited by hand. Source: components/kbd.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfKbdSize {
    case sm
    case md
}

public struct WerewolfKbd<ChildrenContent: View>: View {
    private let size: WerewolfKbdSize
    private let children: ChildrenContent

    public init(
        size: WerewolfKbdSize = .md,
        @ViewBuilder children: () -> ChildrenContent
    ) {
        self.size = size
        self.children = children()
    }

    public var body: some View {
        WerewolfKbdRendering(size: size, isPressed: false, children: children)
    }
}

private struct WerewolfKbdRendering<ChildrenContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    let size: WerewolfKbdSize
    let isPressed: Bool
    let children: ChildrenContent

    var body: some View {
        HStack(alignment: .center, spacing: groupGap ?? 0) {
            HStack(alignment: .center, spacing: 0) {
                children
            }
            .applying(rootFontSize) { $0.werewolfFont(.sans, size: $1, weight: rootFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
            .applying(rootColor) { $0.foregroundStyle($1) }
            .applying(rootPaddingInline) { $0.padding(.horizontal, $1) }
            .werewolfDynamicVerticalPadding()
            .applying(rootHeight) { $0.frame(minHeight: $1) }
            .applying(rootMinWidth) { $0.frame(minWidth: $1) }
            .applying(rootBoxShadow) { $0.werewolfInsetShadow($1, in: rootShape, edge: rootBorderWidth ?? 0) }
            .background(rootShape.fill(rootBackgroundColor ?? .clear))
            .overlay(rootShape.strokeBorder(rootBorderColor ?? .clear, lineWidth: rootBorderWidth ?? 0))
            .applying(rootBoxShadow) { $0.applyingShadows($1) }
        }
    }

    private var groupGap: CGFloat? {
        // werewolf:property=group.gap
        return t.spacingXs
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
        return t.radiusInner
    }

    private var rootBorderWidth: CGFloat? {
        // werewolf:property=root.border-width
        return t.borderWidth
    }

    private var rootBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=root.box-shadow
        return t.shadowLow
    }

    private var rootColor: Color? {
        // werewolf:property=root.color
        return t.colorTextSecondary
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

    private var rootHeight: CGFloat? {
        // werewolf:property=root.height
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.sizeInlineXs
        // werewolf:size=md
        case .md:
            return t.sizeInlineSm
        }
    }

    private var rootMinWidth: CGFloat? {
        // werewolf:property=root.min-width
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.sizeInlineXs
        // werewolf:size=md
        case .md:
            return t.sizeInlineSm
        }
    }

    private var rootPaddingInline: CGFloat? {
        // werewolf:property=root.padding-inline
        return t.spacingXs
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
