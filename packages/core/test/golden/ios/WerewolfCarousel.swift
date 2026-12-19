// Generated file, must not be edited by hand. Source: components/carousel.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public struct WerewolfCarousel<SlideContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @State private var internalIndex: Int = 0
    @State private var requestToken: Int = 0
    @State private var requestedIndex: Int = 0

    private let count: Int
    private let label: String
    private let index: Int?
    private let defaultIndex: Int
    private let onIndexChange: ((Int) -> Void)?
    private let loop: Bool
    private let slide: (Int) -> SlideContent

    public init(
        count: Int,
        label: String,
        index: Int? = nil,
        defaultIndex: Int = 0,
        onIndexChange: ((Int) -> Void)? = nil,
        loop: Bool = true,
        @ViewBuilder slide: @escaping (Int) -> SlideContent
    ) {
        self.count = count
        self.label = label
        self.index = index
        self.defaultIndex = defaultIndex
        self.onIndexChange = onIndexChange
        self.loop = loop
        self.slide = slide
        self._internalIndex = State(initialValue: defaultIndex)
    }

    public var body: some View {
        ZStack(alignment: .bottom) {
            Group {
                if count <= 0 {
                    Color.clear
                } else if count == 1 {
                    slide(0)
                } else {
                    WerewolfCarouselPager(count: count, currentIndex: shown, loop: loop, requestToken: requestToken, requestedIndex: requestedIndex, onIndexChange: { commit($0, animated: false) }, slide: slide)
                }
            }
            .clipShape(WerewolfRoundedRectangle(cornerRadius: viewportBorderRadius ?? 0, theme: t))
            if count > 1 {
                HStack(spacing: 0) {
                    ForEach(0..<count, id: \.self) { dotIndex in
                        WerewolfCarouselDot(current: dotIndex == shown, count: count, dotIndex: dotIndex, dotRadius: dotBorderRadius ?? 0) {
                            commit(dotIndex, animated: true)
                        }
                    }
                }
                .padding(.horizontal, pillPaddingInline ?? 0)
                .padding(.vertical, pillPaddingBlock ?? 0)
                .werewolfInsetShadow(pillBoxShadow ?? [], in: WerewolfRoundedRectangle(cornerRadius: pillBorderRadius ?? 0, theme: t))
                .werewolfGlass(in: WerewolfRoundedRectangle(cornerRadius: pillBorderRadius ?? 0, theme: t), fill: pillBackgroundColor ?? .clear)
                .compositingGroup()
                .applyingShadows(pillBoxShadow ?? [])
                .padding(.bottom, t.spacingSm)
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }

    private var shown: Int {
        guard count > 0 else { return 0 }
        let raw = index ?? internalIndex
        if loop { return ((raw % count) + count) % count }
        return Swift.min(Swift.max(raw, 0), count - 1)
    }

    private func commit(_ next: Int, animated: Bool) {
        guard count > 0 else { return }
        let previous = shown
        let value = loop ? ((next % count) + count) % count : Swift.min(Swift.max(next, 0), count - 1)
        if index == nil {
            internalIndex = value
        }
        if animated {
            requestedIndex = value
            requestToken += 1
        }
        if value != previous {
            onIndexChange?(value)
        }
    }

    private var viewportBorderRadius: CGFloat? {
        // werewolf:property=viewport.border-radius
        return t.radiusContainer
    }

    private var pillBackgroundColor: Color? {
        // werewolf:property=pill.background-color
        return t.colorBackgroundMaterialThin
    }

    private var pillBorderRadius: CGFloat? {
        // werewolf:property=pill.border-radius
        return t.radiusFull
    }

    private var pillBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=pill.box-shadow
        return t.shadowMed
    }

    private var pillPaddingBlock: CGFloat? {
        // werewolf:property=pill.padding-block
        return t.spacingXs
    }

    private var pillPaddingInline: CGFloat? {
        // werewolf:property=pill.padding-inline
        return t.spacingSm
    }

    private var dotBorderRadius: CGFloat? {
        // werewolf:property=dot.border-radius
        return t.radiusFull
    }
}

private struct WerewolfCarouselDot: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfStrings) private var strings
    let current: Bool
    let count: Int
    let dotIndex: Int
    let dotRadius: CGFloat
    let onSelect: () -> Void

    var body: some View {
        Button(action: onSelect) {
            WerewolfRoundedRectangle(cornerRadius: dotRadius, theme: t)
                .fill(iconColor ?? .clear)
                .frame(width: t.spacingXs, height: t.spacingXs)
                .frame(width: 2 * t.spacingXs, height: 2 * t.spacingXs)
                .contentShape(WerewolfRoundedRectangle(cornerRadius: dotRadius, theme: t))
        }
        .buttonStyle(.plain)
        .accessibilityLabel(strings.format(strings.slideOf, ["current": "\(dotIndex + 1)", "total": "\(count)"]))
        .accessibilityAddTraits(current ? [.isSelected] : [])
    }

    private var iconColor: Color? {
        // werewolf:property=icon.color
        // werewolf:state=current
        if current {
            return t.colorIconPrimary
        }
        // werewolf:state=default
        return t.colorTextTertiary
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
