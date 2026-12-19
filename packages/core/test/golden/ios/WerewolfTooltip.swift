// Generated file, must not be edited by hand. Source: components/tooltip.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public struct WerewolfTooltip<TriggerContent: View>: View {
    @Environment(\.werewolfTheme) private var theme
    private let content: String
    private let side: WerewolfOverlaySide
    private let align: WerewolfOverlayAlign
    private let disabled: Bool
    private let isPresented: Binding<Bool>?
    private let trigger: TriggerContent

    public init(
        _ content: String,
        side: WerewolfOverlaySide = .top,
        align: WerewolfOverlayAlign = .center,
        disabled: Bool = false,
        isPresented: Binding<Bool>? = nil,
        @ViewBuilder trigger: () -> TriggerContent
    ) {
        self.content = content
        self.side = side
        self.align = align
        self.disabled = disabled
        self.isPresented = isPresented
        self.trigger = trigger()
    }

    private var rootBackgroundColor: Color {
        let t = theme
        // werewolf:property=root.background-color
        return t.colorBackgroundInverse
    }

    private var rootColor: Color {
        let t = theme
        // werewolf:property=root.color
        return t.colorTextInverse
    }

    private var rootBorderWidth: CGFloat {
        let t = theme
        // werewolf:property=root.border-width
        return t.borderWidth
    }

    private var rootBorderRadius: CGFloat {
        let t = theme
        // werewolf:property=root.border-radius
        return t.radiusElement
    }

    private var rootBoxShadow: [WerewolfShadowLayer] {
        let t = theme
        // werewolf:property=root.box-shadow
        return t.shadowMed
    }

    private var rootFontFamily: String {
        let t = theme
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }

    private var rootFontSize: CGFloat {
        let t = theme
        // werewolf:property=root.font-size
        return t.fontSizeSm
    }

    private var rootPaddingInline: CGFloat {
        let t = theme
        // werewolf:property=root.padding-inline
        return t.spacingSm
    }

    private var rootPaddingBlock: CGFloat {
        let t = theme
        // werewolf:property=root.padding-block
        return t.spacingXs
    }

    public var body: some View {
        let t = theme
        trigger
            .werewolfTip(content, side: side, align: align, disabled: disabled, isPresented: isPresented) {
                WerewolfTooltipLabel(content, fontFamily: rootFontFamily, fontSize: rootFontSize)
                    .foregroundStyle(rootColor)
                    .padding(.horizontal, rootPaddingInline)
                    .padding(.vertical, rootPaddingBlock)
                    .werewolfInsetShadow(rootBoxShadow, in: WerewolfRoundedRectangle(cornerRadius: rootBorderRadius, theme: t), edge: rootBorderWidth)
                    .background(WerewolfRoundedRectangle(cornerRadius: rootBorderRadius, theme: t).fill(rootBackgroundColor))
                    .overlay { WerewolfRoundedRectangle(cornerRadius: rootBorderRadius, theme: t).strokeBorder(Color.clear, lineWidth: rootBorderWidth) }
                    .applyingShadows(rootBoxShadow)
            }
    }
}

private extension View {
    func applyingShadows(_ layers: [WerewolfShadowLayer]) -> some View {
        let outer = layers.filter { !$0.inset }
        guard !outer.isEmpty else { return AnyView(self) }
        return outer.reduce(AnyView(self.compositingGroup())) { view, layer in
            AnyView(view.shadow(color: layer.color, radius: layer.blur / 2, x: layer.x, y: layer.y))
        }
    }
}
