// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

struct WerewolfSliderBubbleStyle {
    var background: Color
    var foreground: Color
    var radius: CGFloat
    var shadow: [WerewolfShadowLayer]
    var role: WerewolfFontRole
    var fontSize: CGFloat
    var horizontalPadding: CGFloat
    var verticalPadding: CGFloat
    var gap: CGFloat
}

struct WerewolfSliderStyle {
    var trackColor: Color
    var rangeColor: Color
    var trackHeight: CGFloat
    var trackBorderWidth: CGFloat
    var trackInsetShadow: [WerewolfShadowLayer]
    var thumbColor: Color
    var thumbBorderColor: Color
    var thumbBorderWidth: CGFloat
    var thumbRadius: CGFloat
    var thumbShadow: [WerewolfShadowLayer]
    var thumbWidth: CGFloat
    var thumbHeight: CGFloat
    var focusColor: Color?
    var gripColor: Color
    var gripWidth: CGFloat
    var gripHeight: CGFloat
    var tickColor: Color
    var tickActiveColor: Color
    var tickWidth: CGFloat
    var tickHeight: CGFloat
    var tickGap: CGFloat
    var bubble: WerewolfSliderBubbleStyle
}

private extension View {
    func werewolfSliderShadow(_ layers: [WerewolfShadowLayer]) -> some View {
        let outer = layers.filter { !$0.inset }
        guard !outer.isEmpty else { return AnyView(self) }
        return outer.reduce(AnyView(self.compositingGroup())) { view, layer in
            AnyView(view.shadow(color: layer.color, radius: layer.blur / 2, x: layer.x, y: layer.y))
        }
    }
}

/// A single-thumb horizontal slider. A horizontal drag moves the thumb, a vertical-first drag is left to the surrounding scroll
/// view, and a tap jumps to that position. With `snaps` the value lands on `step` and a drag that changes the step emits one
/// throttled selection tick (when `haptics` is true); a continuous slider emits none. The track mirrors in a right-to-left layout.
struct WerewolfSliderControl: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.layoutDirection) private var direction
    @Environment(\.isEnabled) private var isEnabled
    private let motion = WerewolfMotion()

    let label: String
    let value: Double
    let lower: Double
    let upper: Double
    let step: Double
    let snaps: Bool
    let haptics: Bool
    let focused: Bool
    let style: WerewolfSliderStyle
    let onChange: (Double) -> Void
    let onCommit: (Double) -> Void

    @State private var dragging = false
    @State private var engaged = false
    @State private var ignoring = false
    @State private var grabOffset: CGFloat = 0
    @State private var lastEmitted: Double?
    @GestureState private var dragActive = false
    @StateObject private var feedback = WerewolfScrubFeedback()

    private var ticks: [Double] {
        snaps ? WerewolfRange.tickValues(min: lower, max: upper, step: step) : []
    }

    private var rowHeight: CGFloat {
        Swift.max(style.thumbHeight, t.sizeTargetMin)
    }

    private var totalHeight: CGFloat {
        ticks.isEmpty ? rowHeight : rowHeight + style.tickGap + style.tickHeight
    }

    var body: some View {
        GeometryReader { proxy in
            content(width: proxy.size.width)
        }
        .frame(height: totalHeight)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(label))
        .accessibilityValue(Text(WerewolfRange.text(value)))
        .accessibilityAdjustableAction { adjustment in
            switch adjustment {
            case .increment: adjust(by: 1)
            case .decrement: adjust(by: -1)
            @unknown default: break
            }
        }
    }

    // A press or an accessibility step glides to the new value; a drag follows the finger with no lag.
    private var glide: Animation? {
        dragging ? nil : motion.animation(t.easeStandard, duration: t.durationMedium)
    }

    private func travel(_ width: CGFloat) -> CGFloat {
        Swift.max(width - style.thumbWidth, 0)
    }

    private func center(in width: CGFloat) -> CGFloat {
        style.thumbWidth / 2 + CGFloat(WerewolfRange.fraction(value, min: lower, max: upper)) * travel(width)
    }

    private func leading(_ x: CGFloat, width: CGFloat) -> CGFloat {
        direction == .rightToLeft ? width - x : x
    }

    private func content(width: CGFloat) -> some View {
        let thumbCenter = center(in: width)
        let inset = style.trackBorderWidth + t.spacing2xs
        return VStack(alignment: .leading, spacing: 0) {
            ZStack(alignment: .leading) {
                Color.clear
                    .werewolfInsetShadow(style.trackInsetShadow, in: Capsule(), edge: style.trackBorderWidth)
                    .background(Capsule().fill(style.trackColor))
                    .frame(height: style.trackHeight)
                Color.clear
                    .frame(width: max(0, thumbCenter - inset), height: max(0, style.trackHeight - 2 * inset))
                    .werewolfTrackBackground(Capsule(), color: style.rangeColor, heat: isEnabled, theme: t)
                    .padding(.leading, inset)
                    .animation(glide, value: value)
                thumb
                    .padding(.leading, thumbCenter - style.thumbWidth / 2)
                    .animation(glide, value: value)
            }
            .frame(width: width, height: rowHeight, alignment: .leading)
            if !ticks.isEmpty {
                tickRow(width: width)
                    .padding(.top, style.tickGap)
            }
        }
        .frame(width: width, alignment: .leading)
        .contentShape(Rectangle())
        .simultaneousGesture(drag(width: width), including: isEnabled ? .all : .subviews)
        .simultaneousGesture(tap(width: width), including: isEnabled ? .all : .subviews)
        .onChange(of: dragActive) { active in
            if !active { finishCancelledDrag() }
        }
    }

    // A drag that the system cancels (a scroll view takes the touch) never reaches onEnded. Its gesture
    // state still resets, so on the next run loop, after any onEnded has run, a drag that is still
    // engaged commits where it got to and the thumb lets go.
    private func finishCancelledDrag() {
        DispatchQueue.main.async {
            guard engaged || ignoring || dragging else { return }
            if engaged { onCommit(lastEmitted ?? value) }
            engaged = false
            ignoring = false
            dragging = false
            grabOffset = 0
            lastEmitted = nil
        }
    }

    private var thumb: some View {
        let shape = Circle()
        return Color.clear
            .werewolfInsetShadow(style.thumbShadow, in: shape, edge: style.thumbBorderWidth)
            .background(shape.fill(style.thumbColor))
            .overlay(shape.strokeBorder(style.thumbBorderColor, lineWidth: style.thumbBorderWidth))
            .overlay(Capsule().fill(style.gripColor).frame(width: style.gripWidth, height: style.gripHeight))
            .frame(width: style.thumbWidth, height: style.thumbHeight)
            .werewolfSliderShadow(style.thumbShadow)
            .werewolfFocusRing(style.focusColor, in: shape)
            .werewolfPressScale(dragging)
            .overlay(alignment: .top) { bubble }
    }

    private var bubble: some View {
        let shown = dragging || focused
        let b = style.bubble
        return Text(verbatim: WerewolfRange.text(value))
            .werewolfFont(b.role, size: b.fontSize, weight: .regular)
            .foregroundStyle(b.foreground)
            .monospacedDigit()
            .fixedSize()
            .padding(.horizontal, b.horizontalPadding)
            .padding(.vertical, b.verticalPadding)
            .werewolfInsetShadow(b.shadow, in: WerewolfRoundedRectangle(cornerRadius: b.radius, theme: t))
            .background(WerewolfRoundedRectangle(cornerRadius: b.radius, theme: t).fill(b.background))
            .werewolfSliderShadow(b.shadow)
            .alignmentGuide(.top) { dimensions in dimensions[.bottom] + b.gap }
            .opacity(shown ? 1 : 0)
            .animation(motion.animation(t.easeEnter, duration: t.durationFast), value: shown)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }

    private func tickRow(width: CGFloat) -> some View {
        let active = ticks.min { abs($0 - value) < abs($1 - value) }
        return ZStack(alignment: .leading) {
            ForEach(Array(ticks.enumerated()), id: \.offset) { _, tick in
                let x = style.thumbWidth / 2 + CGFloat(WerewolfRange.fraction(tick, min: lower, max: upper)) * travel(width)
                Rectangle()
                    .fill(tick == active ? style.tickActiveColor : style.tickColor)
                    .frame(width: style.tickWidth, height: style.tickHeight)
                    .padding(.leading, x - style.tickWidth / 2)
            }
        }
        .frame(width: width, height: style.tickHeight, alignment: .leading)
        .accessibilityHidden(true)
    }

    private func moveTo(x: CGFloat, width: CGFloat) -> Double {
        let span = travel(width)
        let position = leading(x, width: width) + grabOffset - style.thumbWidth / 2
        let fraction = span > 0 ? Double(position / span) : 0
        return WerewolfRange.value(at: fraction, min: lower, max: upper, step: step, snaps: snaps)
    }

    private func emit(_ next: Double, tick: Bool) {
        if next == lastEmitted { return }
        lastEmitted = next
        onChange(next)
        if tick && snaps && haptics {
            let generator = feedback
            Task { @MainActor in generator.tick() }
        }
    }

    private func drag(width: CGFloat) -> some Gesture {
        DragGesture(minimumDistance: WerewolfScrub.slop, coordinateSpace: .local)
            .updating($dragActive) { _, active, _ in active = true }
            .onChanged { gesture in
                if !engaged && !ignoring {
                    if abs(gesture.translation.height) > abs(gesture.translation.width) {
                        ignoring = true
                        return
                    }
                    engaged = true
                    dragging = true
                    lastEmitted = value
                    let start = leading(gesture.startLocation.x, width: width)
                    let onThumb = abs(start - center(in: width)) <= Swift.max(style.thumbWidth, t.sizeTargetMin) / 2
                    grabOffset = onThumb ? center(in: width) - start : 0
                    let generator = feedback
                    Task { @MainActor in generator.prepare() }
                }
                guard engaged else { return }
                emit(moveTo(x: gesture.location.x, width: width), tick: true)
            }
            .onEnded { _ in
                if engaged { onCommit(lastEmitted ?? value) }
                engaged = false
                ignoring = false
                dragging = false
                grabOffset = 0
                lastEmitted = nil
            }
    }

    private func tap(width: CGFloat) -> some Gesture {
        SpatialTapGesture()
            .onEnded { gesture in
                grabOffset = 0
                let next = moveTo(x: gesture.location.x, width: width)
                lastEmitted = nil
                if next != value { onChange(next) }
                onCommit(next)
            }
    }

    private func adjust(by count: Int) {
        let next = WerewolfRange.adjusted(value, by: count, min: lower, max: upper, step: step, snaps: snaps)
        if next != value { onChange(next) }
        onCommit(next)
    }
}
