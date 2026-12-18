// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public enum WerewolfMeterForm {
    case bar
    case ring
    case halfRing
}

public enum WerewolfMeterText {
    public static func percent(_ fraction: Double) -> String {
        guard fraction.isFinite else { return "0%" }
        return "\(Int((fraction * 100).rounded()))%"
    }
}

public struct WerewolfMeter: View {
    private struct Segment: Identifiable {
        let id: Int
        let color: Color
        let width: CGFloat
        let pulsing: Bool
    }

    private struct Span {
        let start: Double
        let end: Double
        let round: Bool
    }

    private let form: WerewolfMeterForm
    private let fraction: Double?
    private let track: Color
    private let indicator: Color
    private let thickness: CGFloat
    private let gap: CGFloat
    private let diameter: CGFloat
    private let animation: Animation?
    private let pulse: TimeInterval

    public init(
        form: WerewolfMeterForm,
        fraction: Double?,
        track: Color,
        indicator: Color,
        thickness: CGFloat,
        gap: CGFloat,
        diameter: CGFloat,
        animation: Animation?,
        pulse: TimeInterval
    ) {
        self.form = form
        self.fraction = fraction
        self.track = track
        self.indicator = indicator
        self.thickness = thickness
        self.gap = gap
        self.diameter = diameter
        self.animation = animation
        self.pulse = pulse
    }

    public var body: some View {
        Group {
            if form == .bar {
                bar
            } else {
                arcs
            }
        }
        .accessibilityHidden(true)
    }

    private var bar: some View {
        GeometryReader { proxy in
            HStack(spacing: 0) {
                ForEach(segments(width: proxy.size.width)) { segment in
                    pill(segment)
                }
            }
            .frame(width: proxy.size.width, height: thickness, alignment: .leading)
            .animation(animation, value: fraction)
        }
        .frame(height: thickness)
    }

    @ViewBuilder
    private func pill(_ segment: Segment) -> some View {
        let capsule = Capsule().fill(segment.color).frame(width: segment.width, height: thickness)
        if segment.pulsing {
            capsule.werewolfPulse(duration: pulse)
        } else {
            capsule
        }
    }

    private func segments(width: CGFloat) -> [Segment] {
        let clear = Color.clear
        guard let fraction else {
            let third = width / 3
            let side = Swift.max(0, third - gap)
            return [
                Segment(id: 0, color: track, width: side, pulsing: false),
                Segment(id: 1, color: clear, width: gap, pulsing: false),
                Segment(id: 2, color: indicator, width: third, pulsing: true),
                Segment(id: 3, color: clear, width: gap, pulsing: false),
                Segment(id: 4, color: track, width: side, pulsing: false),
            ]
        }
        if fraction <= 0 { return [Segment(id: 0, color: track, width: width, pulsing: false)] }
        if fraction >= 1 { return [Segment(id: 0, color: indicator, width: width, pulsing: false)] }
        let done = width * fraction
        return [
            Segment(id: 0, color: indicator, width: done, pulsing: false),
            Segment(id: 1, color: clear, width: gap, pulsing: false),
            Segment(id: 2, color: track, width: Swift.max(0, width - done - gap), pulsing: false),
        ]
    }

    private var half: Bool { form == .halfRing }

    private var arcs: some View {
        let reach = (diameter - thickness) / 2
        let length = (half ? Double.pi : 2 * Double.pi) * Double(reach)
        let result = spans(length: CGFloat(length))
        let height = half ? reach + thickness : diameter
        return ZStack {
            ForEach(Array(result.gray.enumerated()), id: \.offset) { _, span in
                arc(span, color: track, pulsing: false)
            }
            if let accent = result.accent {
                arc(accent, color: indicator, pulsing: fraction == nil)
            }
        }
        .frame(width: diameter, height: diameter)
        .frame(height: height, alignment: .top)
        .clipped()
        .animation(animation, value: fraction)
    }

    @ViewBuilder
    private func arc(_ span: Span, color: Color, pulsing: Bool) -> some View {
        let reach = diameter - thickness
        let share = half ? 0.5 : 1.0
        let shape = Circle()
            .trim(from: span.start * share, to: span.end * share)
            .stroke(color, style: StrokeStyle(lineWidth: thickness, lineCap: span.round ? .round : .butt))
            .frame(width: reach, height: reach)
            .rotationEffect(.degrees(half ? 180 : -90))
            .frame(width: diameter, height: diameter)
        if pulsing {
            shape.werewolfPulse(duration: pulse)
        } else {
            shape
        }
    }

    private func clip(_ start: Double, _ end: Double, round: Bool) -> Span? {
        end - start <= 0.0005 ? nil : Span(start: start, end: end, round: round)
    }

    private func spans(length: CGFloat) -> (accent: Span?, gray: [Span]) {
        let inset = Double((thickness / 2 + gap / 2) / length)
        let butt = Double((thickness / 2 + gap) / length)
        guard let fraction else {
            let lead = 1.0 / 3.0
            return (
                clip(lead + inset, lead * 2 - inset, round: true),
                [clip(0, lead - inset, round: true), clip(lead * 2 + inset, 1, round: true)].compactMap { $0 }
            )
        }
        let open = half
        if fraction <= 0 { return (nil, [Span(start: 0, end: 1, round: open)]) }
        if fraction >= 1 { return (Span(start: 0, end: 1, round: open), []) }
        let seam = half ? 0 : inset
        var accent = clip(seam, fraction - inset, round: true)
        var gray = clip(fraction + inset, 1 - seam, round: true)
        if accent == nil {
            accent = clip(0, fraction, round: false)
            gray = clip(fraction + butt, 1 - (half ? 0 : butt), round: true)
        } else if gray == nil {
            accent = clip(half ? 0 : butt, fraction - butt, round: true)
            gray = clip(fraction, 1, round: false)
        }
        return (accent, gray.map { [$0] } ?? [])
    }
}
