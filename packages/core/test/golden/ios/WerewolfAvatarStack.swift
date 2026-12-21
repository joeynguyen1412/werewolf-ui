// Generated file, must not be edited by hand. Source: components/avatar-stack.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfAvatarStackSize {
    case sm
    case md
    case lg
}

public struct WerewolfAvatarStack<AvatarContent: View>: View {
    @FocusState private var isFocused: Bool
    private let count: Int
    private let label: String
    private let max: Int
    private let size: WerewolfAvatarStackSize
    private let action: (() -> Void)?
    private let avatar: (Int) -> AvatarContent

    public init(
        count: Int,
        label: String = "",
        max: Int = 3,
        size: WerewolfAvatarStackSize = .md,
        action: (() -> Void)? = nil,
        @ViewBuilder avatar: @escaping (Int) -> AvatarContent
    ) {
        self.count = count
        self.label = label
        self.max = max
        self.size = size
        self.action = action
        self.avatar = avatar
    }

    public var body: some View {
        if let action {
            Button(action: action) {
                WerewolfAvatarStackRendering(count: count, max: max, size: size, avatar: avatar)
            }
            .buttonStyle(WerewolfAvatarStackButtonStyle(isFocused: isFocused))
            .focused($isFocused)
            .applying(label.isEmpty ? nil : label) { $0.accessibilityLabel($1) }
        } else {
            WerewolfAvatarStackRendering(count: count, max: max, size: size, avatar: avatar)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(label)
                .accessibilityHidden(label.isEmpty)
                .accessibilityAddTraits(.isImage)
        }
    }
}

private struct WerewolfAvatarStackButtonStyle: ButtonStyle {
    let isFocused: Bool

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .werewolfFocusRing(isFocused, in: Capsule())
            .werewolfHitArea()
            .werewolfPressScale(configuration.isPressed)
    }
}

private struct WerewolfAvatarStackRendering<AvatarContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    let count: Int
    let max: Int
    let size: WerewolfAvatarStackSize
    let avatar: (Int) -> AvatarContent

    var body: some View {
        HStack(alignment: .center, spacing: rootGap ?? 0) {
            ForEach(0..<shownCount, id: \.self) { index in
                avatar(index)
                    .applying(ringPadding) { $0.padding($1) }
                    .background(ringShape.fill(ringBackgroundColor ?? .clear))
                    .zIndex(Double(shownCount - index))
            }
            if overflow > 0 {
                Text("+\(overflow)")
                    .monospacedDigit()
                    .lineLimit(1)
                    .applying(moreFontSize) { $0.werewolfFont(.sans, size: $1, weight: moreFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                    .applying(moreColor) { $0.foregroundStyle($1) }
                    .applying(moreWidth) { $0.frame(width: $1) }
                    .applying(moreHeight) { $0.frame(height: $1) }
                    .background(moreShape.fill(moreBackgroundColor ?? .clear))
                    .clipShape(moreShape)
                    .applying(ringPadding) { $0.padding($1) }
                    .background(ringShape.fill(ringBackgroundColor ?? .clear))
            }
        }
    }

    private var shownCount: Int {
        Swift.max(0, Swift.min(Swift.max(1, max), count))
    }

    private var overflow: Int {
        Swift.max(0, count - shownCount)
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        switch size {
        // werewolf:size=sm
        case .sm:
            return (-t.spacingXs) - 2 * t.spacing2xs
        // werewolf:size=md
        case .md:
            return (-t.spacingSm) - 2 * t.spacing2xs
        // werewolf:size=lg
        case .lg:
            return (-t.spacingSm) - 2 * t.spacing2xs
        }
    }

    private var ringBackgroundColor: Color? {
        // werewolf:property=ring.background-color
        return t.colorBackgroundPage
    }

    private var ringBorderRadius: CGFloat? {
        // werewolf:property=ring.border-radius
        return t.radiusFull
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
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.fontSizeXs
        // werewolf:size=md
        case .md:
            return t.fontSizeSm
        // werewolf:size=lg
        case .lg:
            return t.fontSizeMd
        }
    }

    private var moreFontWeight: Double? {
        // werewolf:property=more.font-weight
        return t.fontWeightMedium
    }

    private var moreHeight: CGFloat? {
        // werewolf:property=more.height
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

    private var moreWidth: CGFloat? {
        // werewolf:property=more.width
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

    private var ringShape: some InsettableShape {
        Capsule()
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
