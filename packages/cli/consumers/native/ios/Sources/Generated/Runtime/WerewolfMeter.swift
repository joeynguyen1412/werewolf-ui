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
    @Environment(\.werewolfTheme) private var t
    private let trackShadow: [WerewolfShadowLayer]
    private let glow: [WerewolfShadowLayer]
    private let inset: CGFloat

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
        pulse: TimeInterval,
        trackShadow: [WerewolfShadowLayer] = [],
        glow: [WerewolfShadowLayer] = [],
        inset: CGFloat = 0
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
        self.trackShadow = trackShadow
        self.glow = glow
        self.inset = inset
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
            let width = max(0, proxy.size.width - 2 * inset)
            let share = CGFloat(fraction ?? (1.0 / 3))
            let fill = Color.clear
                .frame(width: width * share, height: max(0, thickness - 2 * inset))
                .werewolfTrackBackground(Capsule(), color: indicator, heat: true, theme: t)
            let lit = glow.reduce(AnyView(fill)) { view, layer in
                AnyView(view.shadow(color: layer.color, radius: layer.blur / 2, x: layer.x, y: layer.y))
            }
            ZStack {
                if fraction == nil {
                    lit.werewolfPulse(duration: pulse)
                } else {
                    lit
                }
            }
            .frame(width: width, height: thickness, alignment: fraction == nil ? .center : .leading)
            .padding(.horizontal, inset)
            .animation(animation, value: fraction)
        }
        .frame(height: thickness)
        .werewolfInsetShadow(trackShadow, in: Capsule(), edge: t.borderWidth)
        .background(Capsule().fill(track))
    }

    private var half: Bool { form == .halfRing }

    private var arcs: some View {
        let reach = (diameter - thickness) / 2
        let length = (half ? Double.pi : 2 * Double.pi) * Double(reach)
        let result = spans(length: CGFloat(length))
        let height = half ? reach + thickness : diameter
        return ZStack {
            ForEach(Array(result.gray.enumerated()), id: \.offset) { _, span in
                groove(span)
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

    private func groove(_ span: Span) -> some View {
        let cap: CGLineCap = span.round ? .round : .butt
        let inner = StrokeStyle(lineWidth: Swift.max(0, thickness - 2 * t.borderWidth), lineCap: cap)
        let shape = WerewolfMeterGroove(start: span.start, end: span.end, half: half, thickness: thickness)
        let edge = t.borderWidth
        let rising = half
        let color = track
        return ZStack {
            shape.stroke(track, style: StrokeStyle(lineWidth: thickness, lineCap: cap))
            shape.stroke(t.colorBackgroundRaised, style: inner)
            Canvas { context, size in
                context.stroke(WerewolfMeterHatch.lines(in: size, rising: rising), with: .color(color), lineWidth: edge)
            }
            .mask(shape.stroke(style: inner))
        }
        .frame(width: diameter, height: diameter)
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

private struct WerewolfMeterGroove: Shape {
    var start: Double
    var end: Double
    let half: Bool
    let thickness: CGFloat

    var animatableData: AnimatablePair<Double, Double> {
        get { AnimatablePair(start, end) }
        set {
            start = newValue.first
            end = newValue.second
        }
    }

    func path(in rect: CGRect) -> Path {
        let share = half ? 0.5 : 1.0
        let reach = Swift.max(0, rect.width - thickness)
        let turn: CGFloat = half ? .pi : -.pi / 2
        let rotation = CGAffineTransform(translationX: rect.midX, y: rect.midY)
            .rotated(by: turn)
            .translatedBy(x: -rect.midX, y: -rect.midY)
        return Circle()
            .trim(from: start * share, to: end * share)
            .path(in: CGRect(x: rect.minX + thickness / 2, y: rect.minY + thickness / 2, width: reach, height: reach))
            .applying(rotation)
    }
}

private enum WerewolfMeterHatch {
    static let spacing: CGFloat = 6

    static func lines(in size: CGSize, rising: Bool) -> Path {
        let step = spacing * 2.squareRoot()
        var lines = Path()
        var offset: CGFloat = -size.height
        while offset <= size.width + size.height {
            if rising {
                lines.move(to: CGPoint(x: offset, y: 0))
                lines.addLine(to: CGPoint(x: offset - size.height, y: size.height))
            } else {
                lines.move(to: CGPoint(x: offset, y: 0))
                lines.addLine(to: CGPoint(x: offset + size.height, y: size.height))
            }
            offset += step
        }
        return lines
    }
}
