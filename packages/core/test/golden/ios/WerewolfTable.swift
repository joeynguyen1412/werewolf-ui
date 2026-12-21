// Generated file, must not be edited by hand. Source: components/table.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public struct WerewolfTable<Content: View, EmptyContent: View, SelectionBarContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfStrings) private var strings
    @Environment(\.werewolfBottomInset) private var bottomInset
    @State private var barSize: CGSize = .zero

    private let label: String
    private let pending: Bool
    private let pendingLabel: String?
    private let isEmpty: Bool
    private let selectionMode: Bool
    private let empty: EmptyContent
    private let selectionBar: SelectionBarContent?
    private let content: Content

    public init(
        label: String,
        pending: Bool = false,
        pendingLabel: String? = nil,
        isEmpty: Bool = false,
        selectionMode: Bool = false,
        @ViewBuilder empty: () -> EmptyContent,
        @ViewBuilder selectionBar: () -> SelectionBarContent,
        @ViewBuilder content: () -> Content
    ) {
        self.label = label
        self.pending = pending
        self.pendingLabel = pendingLabel
        self.isEmpty = isEmpty
        self.selectionMode = selectionMode
        self.empty = empty()
        self.selectionBar = selectionBar()
        self.content = content()
    }

    private var showsBar: Bool { selectionMode && selectionBar != nil }

    public var body: some View {
        ZStack(alignment: .bottom) {
            ScrollView {
                VStack(spacing: 0) {
                    if isEmpty {
                        empty
                            .applying(emptyFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                            .applying(emptyColor) { $0.foregroundStyle($1) }
                            .applying(emptyPaddingInline) { $0.padding(.horizontal, $1) }
                            .applying(emptyPaddingBlock) { $0.padding(.vertical, $1) }
                            .multilineTextAlignment(.center)
                            .fixedSize(horizontal: false, vertical: true)
                            .frame(maxWidth: .infinity)
                    } else {
                        content
                    }
                }
                    .padding(.bottom, showsBar ? barSize.height + bottomInset + (selectionBarGap ?? 0) + (selectionBarGap ?? 0) : 0)
                    .werewolfPending(pending, label: pendingLabel ?? strings.loading)
            }
            if selectionMode, let selectionBar {
                WerewolfFlowLayout(spacing: selectionBarGap ?? 0) {
                    selectionBar
                }
                    .applying(selectionBarPaddingInline) { $0.padding(.horizontal, $1) }
                    .applying(selectionBarPaddingBlock) { $0.padding(.vertical, $1) }
                    .frame(maxWidth: .infinity)
                    .applying(selectionBarBoxShadow) { $0.werewolfInsetShadow($1, in: selectionBarShape, edge: selectionBarBorderWidth ?? 0) }
                    .background(selectionBarShape.fill(selectionBarBackgroundColor ?? .clear))
                    .overlay(selectionBarShape.strokeBorder(selectionBarBorderColor ?? .clear, lineWidth: selectionBarBorderWidth ?? 0))
                    .applying(selectionBarBoxShadow) { $0.applyingShadows($1) }
                    .werewolfMeasure($barSize)
                    .padding(.horizontal, (selectionBarGap ?? 0))
                    .padding(.bottom, bottomInset + (selectionBarGap ?? 0))
                    .transition(.move(edge: .bottom).combined(with: .opacity))
            }
        }
            .applying(rootFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
            .applying(rootColor) { $0.foregroundStyle($1) }
            .werewolfBarArrival(showsBar)
            .accessibilityElement(children: .contain)
            .accessibilityLabel(label)
            .accessibilityValue(pending ? (pendingLabel ?? strings.loading) : "")
    }

    private var rootColor: Color? {
        // werewolf:property=root.color
        return t.colorTextPrimary
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }

    private var rootFontSize: CGFloat? {
        // werewolf:property=root.font-size
        return t.fontSizeSm
    }

    private var emptyColor: Color? {
        // werewolf:property=empty.color
        return t.colorTextSecondary
    }

    private var emptyFontSize: CGFloat? {
        // werewolf:property=empty.font-size
        return t.fontSizeSm
    }

    private var emptyPaddingBlock: CGFloat? {
        // werewolf:property=empty.padding-block
        return t.spacing2xl
    }

    private var emptyPaddingInline: CGFloat? {
        // werewolf:property=empty.padding-inline
        return t.spacingMd
    }

    private var selectionBarBackgroundColor: Color? {
        // werewolf:property=selectionBar.background-color
        return t.colorBackgroundSurface
    }

    private var selectionBarBorderColor: Color? {
        // werewolf:property=selectionBar.border-color
        return t.colorBorder
    }

    private var selectionBarBorderRadius: CGFloat? {
        // werewolf:property=selectionBar.border-radius
        return t.radiusContainer
    }

    private var selectionBarBorderWidth: CGFloat? {
        // werewolf:property=selectionBar.border-width
        return t.borderWidth
    }

    private var selectionBarBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=selectionBar.box-shadow
        return t.shadowPanel
    }

    private var selectionBarGap: CGFloat? {
        // werewolf:property=selectionBar.gap
        return t.spacingMd
    }

    private var selectionBarPaddingBlock: CGFloat? {
        // werewolf:property=selectionBar.padding-block
        return t.spacingMd
    }

    private var selectionBarPaddingInline: CGFloat? {
        // werewolf:property=selectionBar.padding-inline
        return t.spacingLg
    }

    private var selectionBarShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: selectionBarBorderRadius ?? 0, theme: t)
    }
}

extension WerewolfTable where SelectionBarContent == EmptyView {
    public init(
        label: String,
        pending: Bool = false,
        pendingLabel: String? = nil,
        isEmpty: Bool = false,
        selectionMode: Bool = false,
        @ViewBuilder empty: () -> EmptyContent,
        @ViewBuilder content: () -> Content
    ) {
        self.label = label
        self.pending = pending
        self.pendingLabel = pendingLabel
        self.isEmpty = isEmpty
        self.selectionMode = selectionMode
        self.empty = empty()
        self.selectionBar = nil
        self.content = content()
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
