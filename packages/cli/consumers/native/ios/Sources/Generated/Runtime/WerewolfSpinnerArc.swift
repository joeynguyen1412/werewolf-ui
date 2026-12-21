// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public struct WerewolfSpinnerArc: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var turning = false
    private let motion = WerewolfMotion()
    private let size: CGFloat

    public init(size: CGFloat) {
        self.size = size
    }

    public var body: some View {
        Circle()
            .trim(from: 0, to: 0.75)
            .stroke(style: StrokeStyle(lineWidth: size / 12, lineCap: .round))
            .frame(width: size * 3 / 4, height: size * 3 / 4)
            .frame(width: size, height: size)
            .rotationEffect(.degrees(turning && !motion.reduced ? 360 : 0))
            .animation(motion.reduced ? nil : .linear(duration: theme.durationLoop / 2).repeatForever(autoreverses: false), value: turning)
            .onAppear { turning = true }
            .accessibilityHidden(true)
    }
}
