// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI
import UIKit

/// The scrub constants in one table. A haptic is allowed only where a drag snaps onto discrete values: Chart scrubbing and the
/// stepped Slider (Joey, 2026-11-19); any other component that wants one says so in its own addendum.
public enum WerewolfScrub {
    /// Points a finger moves before a scrub begins.
    public static let slop: CGFloat = 8

    /// At most one selection tick in this many seconds while a finger scrubs.
    public static let hapticThrottle: TimeInterval = 0.05

    /// After a drag the readout stays on the last row, like a tap (Joey, 2026-11-19). True clears it on lift.
    public static let clearOnLift = false

    public static func shouldTick(now: TimeInterval, last: TimeInterval) -> Bool {
        now - last >= hapticThrottle
    }
}

@MainActor
final class WerewolfScrubFeedback: ObservableObject {
    private let generator = UISelectionFeedbackGenerator()
    private var last: TimeInterval = 0

    func prepare() {
        generator.prepare()
    }

    func tick() {
        let now = ProcessInfo.processInfo.systemUptime
        guard WerewolfScrub.shouldTick(now: now, last: last) else { return }
        last = now
        generator.selectionChanged()
        generator.prepare()
    }
}

/// Tap pins the nearest row, a second tap on the pinned row dismisses it, and a horizontal drag scrubs. A drag whose first
/// movement is vertical is ignored, so the surrounding scroll view keeps it. `positions` are row positions in points from the
/// leading edge, in the order of the rows; `width` is the plot width, used to mirror them in a right-to-left layout.
struct WerewolfScrubModifier: ViewModifier {
    let positions: [Double]
    let width: CGFloat
    let enabled: Bool
    let haptics: Bool
    @Binding var inspected: Int?
    @Environment(\.layoutDirection) private var direction
    @State private var engaged = false
    @State private var ignoring = false
    @State private var lastRow: Int?
    @GestureState private var dragActive = false
    @StateObject private var feedback = WerewolfScrubFeedback()

    func body(content: Content) -> some View {
        if enabled && !positions.isEmpty {
            content
                .contentShape(Rectangle())
                .simultaneousGesture(drag)
                .simultaneousGesture(tap)
                .onChange(of: dragActive) { active in
                    if !active { endCancelledDrag() }
                }
        } else {
            content
        }
    }

    private func row(at x: CGFloat) -> Int {
        let leading = direction == .rightToLeft ? width - x : x
        return WerewolfChartGeometry.nearestIndex(positions, position: Double(leading))
    }

    private func scrub(to x: CGFloat) {
        let target = row(at: x)
        if target == lastRow { return }
        lastRow = target
        inspected = target
        if haptics {
            let generator = feedback
            Task { @MainActor in generator.tick() }
        }
    }

    private var drag: some Gesture {
        DragGesture(minimumDistance: WerewolfScrub.slop, coordinateSpace: .local)
            .updating($dragActive) { _, active, _ in active = true }
            .onChanged { value in
                if !engaged && !ignoring {
                    if abs(value.translation.height) > abs(value.translation.width) {
                        ignoring = true
                        return
                    }
                    engaged = true
                    lastRow = nil
                    let generator = feedback
                    Task { @MainActor in generator.prepare() }
                }
                guard engaged else { return }
                scrub(to: value.location.x)
            }
            .onEnded { _ in
                engaged = false
                ignoring = false
                lastRow = nil
                if WerewolfScrub.clearOnLift { inspected = nil }
            }
    }

    // A vertical drag is the one the scroll view takes, and a taken drag never reaches onEnded. Its gesture
    // state still resets, so on the next run loop, after any onEnded has run, the flags clear and the
    // next drag scrubs again.
    private func endCancelledDrag() {
        DispatchQueue.main.async {
            guard engaged || ignoring else { return }
            engaged = false
            ignoring = false
            lastRow = nil
            if WerewolfScrub.clearOnLift { inspected = nil }
        }
    }

    private var tap: some Gesture {
        SpatialTapGesture()
            .onEnded { value in
                let target = row(at: value.location.x)
                inspected = inspected == target ? nil : target
            }
    }
}
