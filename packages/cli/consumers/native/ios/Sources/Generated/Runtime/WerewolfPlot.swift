// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI
import UIKit

/// Draw timing of a plot, in milliseconds: the time to issue the drawing commands of one pass, not the GPU time.
public final class WerewolfPlotStats {
    public private(set) var passes = 0
    public private(set) var lastMs = 0.0
    public private(set) var maxMs = 0.0
    private var totalMs = 0.0

    public init() {}

    public func record(_ ms: Double) {
        passes += 1
        lastMs = ms
        if ms > maxMs { maxMs = ms }
        totalMs += ms
    }

    public func reset() {
        passes = 0
        lastMs = 0
        maxMs = 0
        totalMs = 0
    }

    public func summary() -> String {
        let average = passes == 0 ? 0 : totalMs / Double(passes)
        return String(format: "draw %.2f ms last, %.2f avg, %.2f max, %d passes", lastMs, average, maxMs, passes)
    }
}

struct WerewolfLineLayout {
    let frame: WerewolfChartFrame
    let axes: Bool
    let domain: WerewolfChartSpan
    let ticks: [Double]
    let tickLabels: [String]
    let positions: [Double]
    let visible: [Int]
}

/// The line form's layout in points, from the same functions as the web: derived domain, nice ticks, gutter, frame, row positions.
func werewolfLineLayout(
    width: Double,
    height: Double,
    rows: [WerewolfChartRow],
    series: [WerewolfChartSeries],
    hidden: Set<String>,
    format: (Double) -> String
) -> WerewolfLineLayout {
    let geometry = WerewolfChartGeometry.self
    let visible = series.indices.filter { !hidden.contains(series[$0].id) }
    let axes = geometry.axesVisible(width: width, height: height, compact: false, axes: true)
    let bare = geometry.plotFrame(width: width, height: height, axes: axes, gutter: 0)
    let intervals = geometry.tickIntervals(length: bare.bottom - bare.top, spacing: 48)
    var values: [Double?] = []
    for row in rows {
        for index in visible { values.append(row.value(series[index].id)) }
    }
    let derived = geometry.valueDomain(values, includeZero: false)
    let domain = axes ? geometry.niceDomain(derived, intervals: intervals) : derived
    let ticks = geometry.chartTicks(domain, intervals: intervals)
    let tickLabels = ticks.map(format)
    let frame = geometry.plotFrame(width: width, height: height, axes: axes, gutter: geometry.valueGutter(labels: tickLabels, width: width))
    let count = rows.count
    let positions = rows.indices.map { index -> Double in
        if count <= 1 { return (frame.left + frame.right) / 2 }
        return geometry.scaleLinear(Double(index), domain: WerewolfChartSpan(from: 0, to: Double(count - 1)), range: WerewolfChartSpan(from: frame.left, to: frame.right))
    }
    return WerewolfLineLayout(frame: frame, axes: axes, domain: domain, ticks: ticks, tickLabels: tickLabels, positions: positions, visible: visible)
}

/// The line plot: one canvas, one gesture surface, no animation on the geometry. `patterned` fills under each line with the
/// series' clipped stripes, which is the draw cost of a patterned area, and is for measuring.
public struct WerewolfPlot: View {
    @Environment(\.werewolfTheme) private var theme
    @Environment(\.werewolfFonts) private var fonts
    @Environment(\.layoutDirection) private var direction
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    private let label: String
    private let rows: [WerewolfChartRow]
    private let series: [WerewolfChartSeries]
    private let hidden: Set<String>
    private let height: CGFloat
    private let interactive: Bool
    private let haptics: Bool
    private let patterned: Bool
    private let stats: WerewolfPlotStats?
    @Binding private var inspected: Int?

    public init(
        label: String,
        rows: [WerewolfChartRow],
        series: [WerewolfChartSeries],
        inspected: Binding<Int?>,
        hidden: Set<String> = [],
        height: CGFloat = 256,
        interactive: Bool = true,
        haptics: Bool = true,
        patterned: Bool = false,
        stats: WerewolfPlotStats? = nil
    ) {
        self.label = label
        self.rows = rows
        self.series = series
        self._inspected = inspected
        self.hidden = hidden
        self.height = height
        self.interactive = interactive
        self.haptics = haptics
        self.patterned = patterned
        self.stats = stats
    }

    public var body: some View {
        GeometryReader { proxy in
            let layout = werewolfLineLayout(
                width: Double(proxy.size.width),
                height: Double(proxy.size.height),
                rows: rows,
                series: series,
                hidden: hidden,
                format: { WerewolfChartFormat.compact($0) }
            )
            Canvas { context, size in
                draw(&context, size: size, layout: layout)
            }
            .modifier(WerewolfScrubModifier(positions: layout.positions, width: proxy.size.width, enabled: interactive, haptics: haptics, inspected: $inspected))
            .modifier(WerewolfChartAccessibilityModifier(
                label: label,
                summary: WerewolfChartModel.summary(label: label, type: .line, seriesCount: layout.visible.count, rowCount: rows.count),
                readout: readoutText,
                rowCount: rows.count,
                descriptor: descriptor(layout),
                inspected: $inspected
            ))
        }
        .frame(height: height)
    }

    private var readoutText: String? {
        guard let index = inspected, rows.indices.contains(index) else { return nil }
        return WerewolfChartModel.readout(row: rows[index], series: series, hidden: hidden, labels: WerewolfChartLabels()) { value, _ in
            WerewolfChartFormat.value(value)
        }.spoken()
    }

    private func descriptor(_ layout: WerewolfLineLayout) -> WerewolfChartDescriptor {
        WerewolfChartDescriptor(
            title: label,
            summary: WerewolfChartModel.summary(label: label, type: .line, seriesCount: layout.visible.count, rowCount: rows.count),
            categories: rows.map { $0.label },
            series: layout.visible.map { index -> (name: String, values: [Double?]) in
                (name: series[index].label, values: rows.map { $0.value(series[index].id) })
            },
            range: layout.domain.from...max(layout.domain.from, layout.domain.to),
            format: { WerewolfChartFormat.value($0) }
        )
    }

    private func draw(_ context: inout GraphicsContext, size: CGSize, layout: WerewolfLineLayout) {
        let started = CACurrentMediaTime()
        let width = Double(size.width)
        let frame = layout.frame
        let mirrored = direction == .rightToLeft
        func mx(_ x: Double) -> CGFloat { CGFloat(mirrored ? width - x : x) }
        func my(_ y: Double) -> CGFloat { CGFloat(y) }
        let domainRange = WerewolfChartSpan(from: frame.bottom, to: frame.top)
        func yOf(_ value: Double) -> Double {
            WerewolfChartGeometry.scaleLinear(value, domain: layout.domain, range: domainRange)
        }
        let tickFont = fonts.font(.sans, size: theme.fontSizeXs, weight: .regular, theme: theme, dynamicTypeSize: dynamicTypeSize)

        for tick in layout.ticks {
            var line = Path()
            line.move(to: CGPoint(x: mx(frame.left), y: my(yOf(tick))))
            line.addLine(to: CGPoint(x: mx(frame.right), y: my(yOf(tick))))
            context.stroke(line, with: .color(theme.colorBorder), style: StrokeStyle(lineWidth: 1, dash: tick == 0 ? [] : [2, 4]))
        }
        if layout.axes {
            for (index, tick) in layout.ticks.enumerated() {
                let text = Text(layout.tickLabels[index]).font(tickFont).monospacedDigit().foregroundColor(theme.colorTextSecondary)
                context.draw(text, at: CGPoint(x: mx(frame.left - 6), y: my(yOf(tick))), anchor: mirrored ? .leading : .trailing)
            }
            let capacity = WerewolfChartGeometry.labelCapacity(length: frame.right - frame.left, horizontal: false)
            for index in WerewolfChartGeometry.shownLabels(count: rows.count, capacity: capacity) {
                let text = Text(rows[index].label).font(tickFont).monospacedDigit().foregroundColor(theme.colorTextSecondary)
                let anchor: UnitPoint
                if index == 0 {
                    anchor = mirrored ? .topTrailing : .topLeading
                } else if index == rows.count - 1 {
                    anchor = mirrored ? .topLeading : .topTrailing
                } else {
                    anchor = .top
                }
                context.draw(text, at: CGPoint(x: mx(layout.positions[index]), y: my(frame.bottom + 8)), anchor: anchor)
            }
        }

        var plot = context
        let clip = CGRect(
            x: min(mx(frame.left), mx(frame.right)) - 4,
            y: CGFloat(frame.top - 4),
            width: abs(mx(frame.right) - mx(frame.left)) + 8,
            height: CGFloat(frame.bottom - frame.top + 8)
        )
        plot.clip(to: Path(clip))
        for seriesIndex in layout.visible {
            let item = series[seriesIndex]
            let color = WerewolfChartPalette.fill(theme, index: seriesIndex)
            let points = rows.indices.map { row -> WerewolfChartPoint? in
                guard let value = rows[row].value(item.id), value.isFinite else { return nil }
                return WerewolfChartPoint(x: layout.positions[row], y: yOf(value))
            }
            let dash = (WerewolfChartGeometry.seriesDash(index: seriesIndex, comparison: item.comparison, distinguish: series.count > 4) ?? []).map { CGFloat($0) }
            for segment in WerewolfChartGeometry.lineSegments(points) {
                if patterned && segment.count > 1 {
                    drawPattern(&plot, segment: segment, frame: frame, seriesIndex: seriesIndex, color: color, width: width)
                }
                let outline = path(from: WerewolfChartGeometry.smoothPath(segment), width: width)
                plot.stroke(outline, with: .color(color), style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round, dash: dash))
                if segment.count == 1 {
                    drawMarker(&plot, at: CGPoint(x: mx(segment[0].x), y: my(segment[0].y)), fill: color)
                }
            }
        }

        if let row = inspected, rows.indices.contains(row) {
            let x = mx(layout.positions[row])
            var rule = Path()
            rule.move(to: CGPoint(x: x, y: CGFloat(frame.top)))
            rule.addLine(to: CGPoint(x: x, y: CGFloat(frame.bottom)))
            context.stroke(rule, with: .color(theme.colorBorderStrong), lineWidth: 1)
            for seriesIndex in layout.visible {
                if let value = rows[row].value(series[seriesIndex].id), value.isFinite {
                    drawMarker(&context, at: CGPoint(x: x, y: my(yOf(value))), fill: WerewolfChartPalette.fill(theme, index: seriesIndex))
                }
            }
        }
        stats?.record((CACurrentMediaTime() - started) * 1000)
    }

    private func path(from commands: [WerewolfChartPathCommand], width: Double) -> Path {
        let mirrored = direction == .rightToLeft
        func point(_ x: Double, _ y: Double) -> CGPoint {
            CGPoint(x: CGFloat(mirrored ? width - x : x), y: CGFloat(y))
        }
        var path = Path()
        for command in commands {
            let v = command.values
            switch command.kind {
            case "M": path.move(to: point(v[0], v[1]))
            case "L": path.addLine(to: point(v[0], v[1]))
            case "C": path.addCurve(to: point(v[4], v[5]), control1: point(v[0], v[1]), control2: point(v[2], v[3]))
            default: break
            }
        }
        return path
    }

    private func drawMarker(_ context: inout GraphicsContext, at center: CGPoint, fill: Color) {
        let radius = CGFloat(WerewolfChartGeometry.markerRadius + 1)
        let circle = Path(ellipseIn: CGRect(x: center.x - radius, y: center.y - radius, width: radius * 2, height: radius * 2))
        context.fill(circle, with: .color(fill))
        context.stroke(circle, with: .color(WerewolfChartPalette.marker(theme)), lineWidth: 2)
    }

    private func drawPattern(_ context: inout GraphicsContext, segment: [WerewolfChartPoint], frame: WerewolfChartFrame, seriesIndex: Int, color: Color, width: Double) {
        let mirrored = direction == .rightToLeft
        func mx(_ x: Double) -> CGFloat { CGFloat(mirrored ? width - x : x) }
        var area = path(from: WerewolfChartGeometry.smoothPath(segment), width: width)
        area.addLine(to: CGPoint(x: mx(segment[segment.count - 1].x), y: CGFloat(frame.bottom)))
        area.addLine(to: CGPoint(x: mx(segment[0].x), y: CGFloat(frame.bottom)))
        area.closeSubpath()
        var layer = context
        layer.clip(to: area)
        for line in WerewolfChartGeometry.patternLines(left: 0, top: frame.top, right: width, bottom: frame.bottom, index: seriesIndex) {
            var stripe = Path()
            stripe.move(to: CGPoint(x: mx(line.x1), y: CGFloat(line.y1)))
            stripe.addLine(to: CGPoint(x: mx(line.x2), y: CGFloat(line.y2)))
            layer.stroke(stripe, with: .color(color), lineWidth: CGFloat(line.width))
        }
    }
}
