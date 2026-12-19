// Generated file, must not be edited by hand. Source: components/tag.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfTagSize {
    case sm
    case md
}

public enum WerewolfTagVariant {
    case neutral
    case accent
}

public struct WerewolfTag<LabelContent: View>: View {
    private let size: WerewolfTagSize
    private let variant: WerewolfTagVariant
    private let label: LabelContent

    public init(
        size: WerewolfTagSize = .md,
        variant: WerewolfTagVariant = .neutral,
        @ViewBuilder label: () -> LabelContent
    ) {
        self.size = size
        self.variant = variant
        self.label = label()
    }

    public var body: some View {
        WerewolfTagRendering(size: size, variant: variant, isPressed: false, label: label)
    }
}

private struct WerewolfTagRendering<LabelContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    let size: WerewolfTagSize
    let variant: WerewolfTagVariant
    let isPressed: Bool
    let label: LabelContent

    var body: some View {
        HStack(alignment: .center, spacing: rootGap ?? 0) {
            label
                .applying(labelFontSize) { $0.werewolfFont(.sans, size: $1, weight: labelFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                .applying(labelColor) { $0.foregroundStyle($1) }
        }
        .applying(rootPaddingInline) { $0.padding(.horizontal, $1) }
        .werewolfDynamicVerticalPadding()
        .applying(rootHeight) { $0.frame(minHeight: $1) }
        .background(rootShape.fill(rootBackgroundColor ?? .clear))
    }

    private var rootBackgroundColor: Color? {
        // werewolf:property=root.background-color
        switch variant {
        // werewolf:variant=neutral
        case .neutral:
            return t.colorBackgroundGray
        // werewolf:variant=accent
        case .accent:
            return t.colorAccentMuted
        }
    }

    private var rootBorderRadius: CGFloat? {
        // werewolf:property=root.border-radius
        return t.radiusElement
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        return t.spacingXs
    }

    private var rootHeight: CGFloat? {
        // werewolf:property=root.height
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.sizeInlineSm
        // werewolf:size=md
        case .md:
            return t.sizeInlineMd
        }
    }

    private var rootPaddingInline: CGFloat? {
        // werewolf:property=root.padding-inline
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingXs
        // werewolf:size=md
        case .md:
            return t.spacingSm
        }
    }

    private var labelColor: Color? {
        // werewolf:property=label.color
        switch variant {
        // werewolf:variant=neutral
        case .neutral:
            return t.colorTextGray
        // werewolf:variant=accent
        case .accent:
            return t.colorTextOnMuted
        }
    }

    private var labelFontFamily: String? {
        // werewolf:property=label.font-family
        return t.fontFamilySans
    }

    private var labelFontSize: CGFloat? {
        // werewolf:property=label.font-size
        return t.fontSizeXs
    }

    private var labelFontWeight: Double? {
        // werewolf:property=label.font-weight
        return t.fontWeightMedium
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
}
