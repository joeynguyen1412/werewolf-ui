// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public struct WerewolfTypingDots: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var pulsing = false
    private let motion = WerewolfMotion()

    public init() {}

    public var body: some View {
        HStack(spacing: theme.spacing2xs) {
            ForEach(0..<3, id: \.self) { index in
                Circle()
                    .fill(Color.primary)
                    .frame(width: theme.spacingXs, height: theme.spacingXs)
                    .opacity(motion.reduced ? 1.0 : (pulsing ? 0.35 : 1.0))
                    .animation(
                        motion.reduced
                            ? nil
                            : .easeInOut(duration: theme.durationLoop / 2)
                                .repeatForever(autoreverses: true)
                                .delay(theme.durationLoop * Double(index) * 0.15),
                        value: pulsing
                    )
            }
        }
        .onAppear { pulsing = true }
        .accessibilityHidden(true)
    }
}

public func werewolfUnreadBadgeText(_ count: Int) -> String {
    count > 99 ? "99+" : "\(count)"
}

public struct WerewolfUnreadDot: View {
    @Environment(\.werewolfTheme) private var theme
    private let color: Color

    public init(color: Color) {
        self.color = color
    }

    public var body: some View {
        Circle()
            .fill(color)
            .frame(width: theme.spacingSm, height: theme.spacingSm)
            .accessibilityHidden(true)
    }
}

public struct WerewolfConversationTrailing<Content: View>: View {
    @Environment(\.werewolfTheme) private var theme
    private let content: Content

    public init(@ViewBuilder content: () -> Content) {
        self.content = content()
    }

    public var body: some View {
        VStack(alignment: .trailing, spacing: theme.spacing2xs) {
            content
        }
    }
}
