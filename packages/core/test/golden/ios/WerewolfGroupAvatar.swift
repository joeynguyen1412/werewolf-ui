// Generated file, must not be edited by hand. Source: components/group-avatar.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfGroupAvatarSize {
    case sm
    case md
    case lg
}

public struct WerewolfGroupAvatar<TileContent: View>: View {
    private let count: Int
    private let alt: String
    private let size: WerewolfGroupAvatarSize
    private let tile: (Int) -> TileContent

    public init(
        count: Int,
        alt: String,
        size: WerewolfGroupAvatarSize = .md,
        @ViewBuilder tile: @escaping (Int) -> TileContent
    ) {
        self.count = count
        self.alt = alt
        self.size = size
        self.tile = tile
    }

    public var body: some View {
        WerewolfGroupAvatarRendering(count: count, size: size, tile: tile)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(alt)
            .accessibilityHidden(alt.isEmpty)
            .accessibilityAddTraits(.isImage)
    }
}

private struct WerewolfGroupAvatarRendering<TileContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    let count: Int
    let size: WerewolfGroupAvatarSize
    let tile: (Int) -> TileContent

    var body: some View {
        WerewolfCluster(count: count, rootSize: rootWidth ?? t.spacing2xl, ringWidth: t.spacing2xs, ringColor: t.colorBackgroundPage, showText: size != .sm) { index in
            tile(index)
        } more: { rest in
            Text(werewolfClusterMoreText(rest, showText: size != .sm, showPlus: size == .lg))
                .monospacedDigit()
                .lineLimit(1)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .applying(moreFontSize) { $0.werewolfFont(.sans, size: $1, weight: moreFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                .applying(moreColor) { $0.foregroundStyle($1) }
                .background(moreShape.fill(moreBackgroundColor ?? .clear))
        }
            .applying(rootFontWeight) { $0.werewolfFont(.sans, weight: WerewolfFonts.weight(forToken: $1)) }
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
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
            return t.spacingXl
        // werewolf:size=md
        case .md:
            return t.spacing2xl
        // werewolf:size=lg
        case .lg:
            return t.spacing2xl + t.spacingSm
        }
    }

    private var rootWidth: CGFloat? {
        // werewolf:property=root.width
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingXl
        // werewolf:size=md
        case .md:
            return t.spacing2xl
        // werewolf:size=lg
        case .lg:
            return t.spacing2xl + t.spacingSm
        }
    }

    private var tileBorderRadius: CGFloat? {
        // werewolf:property=tile.border-radius
        return t.radiusFull
    }

    private var tileFontSize: CGFloat? {
        // werewolf:property=tile.font-size
        return t.fontSizeXs
    }

    private var ringBackgroundColor: Color? {
        // werewolf:property=ring.background-color
        return t.colorBackgroundPage
    }

    private var ringPadding: CGFloat? {
        // werewolf:property=ring.padding
        return t.spacing2xs
    }

    private var moreBackgroundColor: Color? {
        // werewolf:property=more.background-color
        return t.colorBackgroundGray
    }

    private var moreBorderRadius: CGFloat? {
        // werewolf:property=more.border-radius
        return t.radiusFull
    }

    private var moreColor: Color? {
        // werewolf:property=more.color
        return t.colorTextGray
    }

    private var moreFontFamily: String? {
        // werewolf:property=more.font-family
        return t.fontFamilySans
    }

    private var moreFontSize: CGFloat? {
        // werewolf:property=more.font-size
        return t.fontSizeXs
    }

    private var moreFontWeight: Double? {
        // werewolf:property=more.font-weight
        return t.fontWeightMedium
    }

    private var ringShape: some InsettableShape {
        RoundedRectangle(cornerRadius: 0)
    }

    private var moreShape: some InsettableShape {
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
}
