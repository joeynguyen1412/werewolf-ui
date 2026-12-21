// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

private struct WerewolfPendingModifier: ViewModifier {
    @Environment(\.werewolfTheme) private var theme
    private let motion = WerewolfMotion()
    let pending: Bool
    let label: String

    func body(content: Content) -> some View {
        content
            .opacity(pending ? theme.opacityPending : 1)
            .animation(motion.animation(theme.easeStandard, duration: theme.durationMedium), value: pending)
            .accessibilityValue(pending ? label : "")
            .onAppear {
                guard pending else { return }
                #if canImport(UIKit)
                UIAccessibility.post(notification: .announcement, argument: label)
                #endif
            }
            .onChange(of: pending) { now in
                guard now else { return }
                #if canImport(UIKit)
                UIAccessibility.post(notification: .announcement, argument: label)
                #endif
            }
    }
}

extension View {
    public func werewolfPending(_ pending: Bool, label: String) -> some View {
        modifier(WerewolfPendingModifier(pending: pending, label: label))
    }
}

private struct WerewolfBarArrivalModifier: ViewModifier {
    @Environment(\.werewolfTheme) private var theme
    private let motion = WerewolfMotion()
    let shown: Bool

    func body(content: Content) -> some View {
        let anim = shown
            ? motion.animation(theme.easeEnter, duration: theme.durationMedium)
            : motion.exitAnimation(duration: theme.durationMedium, theme: theme)
        return content.animation(anim, value: shown)
    }
}

extension View {
    public func werewolfBarArrival(_ shown: Bool) -> some View {
        modifier(WerewolfBarArrivalModifier(shown: shown))
    }
}
