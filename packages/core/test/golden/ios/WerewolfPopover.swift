// Generated file, must not be edited by hand. Source: components/popover.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public struct WerewolfPopover<TriggerContent: View, ContentContent: View>: View {
    private let isPresented: Binding<Bool>
    private let align: WerewolfOverlayAlign
    private let modal: Bool
    private let side: WerewolfOverlaySide
    private let trigger: TriggerContent
    private let content: ContentContent

    public init(
        isPresented: Binding<Bool>,
        align: WerewolfOverlayAlign = .center,
        modal: Bool = false,
        side: WerewolfOverlaySide = .bottom,
        @ViewBuilder trigger: () -> TriggerContent,
        @ViewBuilder content: () -> ContentContent
    ) {
        self.isPresented = isPresented
        self.align = align
        self.modal = modal
        self.side = side
        self.trigger = trigger()
        self.content = content()
    }

    public var body: some View {
        trigger
            .werewolfPopover(isPresented, modal: modal, side: side, align: align) {
                WerewolfPopoverRendering(align: align, modal: modal, side: side, isPressed: false, content: content)
            }
    }
}

private struct WerewolfPopoverRendering<ContentContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    let align: WerewolfOverlayAlign
    let modal: Bool
    let side: WerewolfOverlaySide
    let isPressed: Bool
    let content: ContentContent

    var body: some View {
        VStack(alignment: .leading) {
            content
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .applying(contentFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
        .applying(contentColor) { $0.foregroundStyle($1) }
        .applying(contentPaddingInline) { $0.padding(.horizontal, $1) }
        .applying(contentPaddingBlock) { $0.padding(.vertical, $1) }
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
        return t.radiusContainer
    }

    private var contentBorderWidth: CGFloat? {
        // werewolf:property=content.border-width
        return t.borderWidth
    }

    private var contentBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=content.box-shadow
        return t.shadowMed
    }

    private var contentColor: Color? {
        // werewolf:property=content.color
        return t.colorTextPrimary
    }

    private var contentFontFamily: String? {
        // werewolf:property=content.font-family
        return t.fontFamilySans
    }

    private var contentFontSize: CGFloat? {
        // werewolf:property=content.font-size
        return t.fontSizeSm
    }

    private var contentPaddingBlock: CGFloat? {
        // werewolf:property=content.padding-block
        return t.spacingMd
    }

    private var contentPaddingInline: CGFloat? {
        // werewolf:property=content.padding-inline
        return t.spacingLg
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
