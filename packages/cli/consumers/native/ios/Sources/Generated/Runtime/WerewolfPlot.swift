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
    @Environment(\.werewolfStrings) private var strings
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
                summary: WerewolfChartModel.summary(label: label, type: .line, seriesCount: layout.visible.count, rowCount: rows.count, strings: strings),
                readout: readoutText,
                rowCount: rows.count,
                interactive: interactive,
                descriptor: descriptor(layout),
                inspected: $inspected
            ))
        }
        .frame(height: height)
    }

    private var readoutText: String? {
        guard let index = inspected, rows.indices.contains(index) else { return nil }
        return WerewolfChartModel.readout(row: rows[index], series: series, hidden: hidden, labels: WerewolfChartLabels(strings: strings)) { value, _ in
            WerewolfChartFormat.value(value)
        }.spoken()
    }

    private func descriptor(_ layout: WerewolfLineLayout) -> WerewolfChartDescriptor {
        WerewolfChartDescriptor(
            title: label,
            summary: WerewolfChartModel.summary(label: label, type: .line, seriesCount: layout.visible.count, rowCount: rows.count, strings: strings),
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

/// Token-derived visual style passed from the generated `WerewolfChart` into the runtime plot.
public struct WerewolfChartStyle {
    public let rootFontSize: CGFloat
    public let rootColor: Color
    public let rootGap: CGFloat
    public let readoutLabelFontSize: CGFloat
    public let readoutLabelColor: Color
    public let readoutValueFontSize: CGFloat
    public let readoutValueColor: Color
    public let plotAxisColor: Color
    public let plotAxisFontSize: CGFloat
    public let plotGridColor: Color
    public let plotPendingOpacity: Double
    public let legendGap: CGFloat
    public let legendItemMinHeight: CGFloat
    public let legendItemGap: CGFloat
    public let legendItemRadius: CGFloat
    public let legendLabelFontSize: CGFloat
    public let legendLabelColor: Color
    public let legendValueFontSize: CGFloat
    public let legendValueColor: Color
    public let readoutDuration: Double
    public let readoutEasing: WerewolfEasing
    public let pendingDuration: Double
    public let pendingEasing: WerewolfEasing
    public let invalidColor: Color

    public init(
        rootFontSize: CGFloat,
        rootColor: Color,
        rootGap: CGFloat,
        readoutLabelFontSize: CGFloat,
        readoutLabelColor: Color,
        readoutValueFontSize: CGFloat,
        readoutValueColor: Color,
        plotAxisColor: Color,
        plotAxisFontSize: CGFloat,
        plotGridColor: Color,
        plotPendingOpacity: Double,
        legendGap: CGFloat,
        legendItemMinHeight: CGFloat,
        legendItemGap: CGFloat,
        legendItemRadius: CGFloat,
        legendLabelFontSize: CGFloat,
        legendLabelColor: Color,
        legendValueFontSize: CGFloat,
        legendValueColor: Color,
        readoutDuration: Double = 0,
        readoutEasing: WerewolfEasing = WerewolfTokens.light.easeEnter,
        pendingDuration: Double = 0,
        pendingEasing: WerewolfEasing = WerewolfTokens.light.easeStandard,
        invalidColor: Color = WerewolfTokens.light.colorTextDanger
    ) {
        self.rootFontSize = rootFontSize
        self.rootColor = rootColor
        self.rootGap = rootGap
        self.readoutLabelFontSize = readoutLabelFontSize
        self.readoutLabelColor = readoutLabelColor
        self.readoutValueFontSize = readoutValueFontSize
        self.readoutValueColor = readoutValueColor
        self.plotAxisColor = plotAxisColor
        self.plotAxisFontSize = plotAxisFontSize
        self.plotGridColor = plotGridColor
        self.plotPendingOpacity = plotPendingOpacity
        self.legendGap = legendGap
        self.legendItemMinHeight = legendItemMinHeight
        self.legendItemGap = legendItemGap
        self.legendItemRadius = legendItemRadius
        self.legendLabelFontSize = legendLabelFontSize
        self.legendLabelColor = legendLabelColor
        self.legendValueFontSize = legendValueFontSize
        self.legendValueColor = legendValueColor
        self.readoutDuration = readoutDuration
        self.readoutEasing = readoutEasing
        self.pendingDuration = pendingDuration
        self.pendingEasing = pendingEasing
        self.invalidColor = invalidColor
    }

    public static func resolve(
        theme: WerewolfTokens,
        rootFontSize: CGFloat,
        rootColor: Color,
        rootGap: CGFloat,
        plotPendingOpacity: Double
    ) -> WerewolfChartStyle {
        WerewolfChartStyle(
            rootFontSize: rootFontSize,
            rootColor: rootColor,
            rootGap: rootGap,
            readoutLabelFontSize: theme.fontSizeXs,
            readoutLabelColor: theme.colorTextSecondary,
            readoutValueFontSize: theme.fontSizeMd,
            readoutValueColor: theme.colorTextPrimary,
            plotAxisColor: theme.colorTextSecondary,
            plotAxisFontSize: theme.fontSizeXs,
            plotGridColor: theme.colorBorder,
            plotPendingOpacity: plotPendingOpacity,
            legendGap: theme.spacingSm,
            legendItemMinHeight: theme.sizeTargetMin,
            legendItemGap: theme.spacingXs,
            legendItemRadius: theme.radiusElement,
            legendLabelFontSize: theme.fontSizeSm,
            legendLabelColor: theme.colorTextPrimary,
            legendValueFontSize: theme.fontSizeSm,
            legendValueColor: theme.colorTextSecondary,
            readoutDuration: theme.durationFast,
            readoutEasing: theme.easeEnter,
            pendingDuration: theme.durationMedium,
            pendingEasing: theme.easeStandard,
            invalidColor: theme.colorTextDanger
        )
    }
}

/// The key glyph for one series or part: stroke for lines, swatch for area/bar, dot for composition/donut; hollow when hidden.
public struct WerewolfChartKey: View {
    @Environment(\.werewolfTheme) private var theme

    private let type: WerewolfChartType
    private let paletteIndex: Int
    private let comparison: Bool
    private let distinguish: Bool
    private let hidden: Bool
    private let isOther: Bool

    public init(
        type: WerewolfChartType,
        paletteIndex: Int,
        comparison: Bool = false,
        distinguish: Bool = false,
        hidden: Bool = false,
        isOther: Bool = false
    ) {
        self.type = type
        self.paletteIndex = paletteIndex
        self.comparison = comparison
        self.distinguish = distinguish
        self.hidden = hidden
        self.isOther = isOther
    }

    public var body: some View {
        let color = isOther ? theme.colorBackgroundGray : WerewolfChartPalette.fill(theme, index: paletteIndex)
        let muted = theme.colorTextTertiary
        if type == .line || type == .area || type == .sparkline {
            Canvas { context, size in
                let y = size.height / 2
                var stroke = Path()
                stroke.move(to: CGPoint(x: 0, y: y))
                stroke.addLine(to: CGPoint(x: size.width, y: y))
                let dash = (WerewolfChartGeometry.seriesDash(index: paletteIndex, comparison: comparison, distinguish: distinguish) ?? []).map { CGFloat($0) }
                let activeDash = hidden ? [CGFloat(2), CGFloat(2)] : dash
                context.stroke(stroke, with: .color(hidden ? muted : color), style: StrokeStyle(lineWidth: 2, lineCap: activeDash.isEmpty ? .round : .butt, dash: activeDash))
            }
            .frame(width: 16, height: 10)
            .accessibilityHidden(true)
        } else if type == .composition || type == .donut {
            Circle()
                .fill(hidden ? Color.clear : color)
                .overlay(Circle().stroke(hidden ? muted : (isOther ? theme.colorBorder : Color.clear), lineWidth: hidden ? 1.5 : 1))
                .frame(width: 8, height: 8)
                .accessibilityHidden(true)
        } else {
            Canvas { context, size in
                let rect = CGRect(origin: .zero, size: size)
                let box = Path(roundedRect: rect, cornerRadius: min(theme.radiusInner, 3))
                if hidden {
                    let inset = Path(roundedRect: rect.insetBy(dx: 0.75, dy: 0.75), cornerRadius: max(0, min(theme.radiusInner, 3) - 0.75))
                    context.stroke(inset, with: .color(muted), lineWidth: 1.5)
                } else {
                    context.fill(box, with: .color(color))
                    if distinguish {
                        var layer = context
                        layer.clip(to: box)
                        for line in WerewolfChartGeometry.patternLines(left: 0, top: 0, right: Double(size.width), bottom: Double(size.height), index: paletteIndex) {
                            var stripe = Path()
                            stripe.move(to: CGPoint(x: CGFloat(line.x1), y: CGFloat(line.y1)))
                            stripe.addLine(to: CGPoint(x: CGFloat(line.x2), y: CGFloat(line.y2)))
                            layer.stroke(stripe, with: .color(theme.colorBackgroundSurface), lineWidth: CGFloat(line.width))
                        }
                    }
                }
            }
            .frame(width: 10, height: 10)
            .accessibilityHidden(true)
        }
    }
}

public enum WerewolfChartFormatting {
    public static func formatNumber(_ value: Double, id: String, formatValue: ((Double, String) -> String)?, locale: Locale) -> String {
        if let formatValue { return formatValue(value, id) }
        return WerewolfChartFormat.value(value, locale: locale)
    }

    public static func formatPercent(_ share: Double, locale: Locale) -> String {
        share.formatted(.percent.precision(.fractionLength(0...1)).locale(locale))
    }

    public static func formatRowX(_ row: WerewolfChartRow, xScale: WerewolfChartXScale, formatX: ((Double) -> String)?, locale: Locale) -> String {
        guard xScale != .category, let x = row.x else { return row.label }
        if let formatX { return formatX(x) }
        if xScale == .time {
            let date = Date(timeIntervalSince1970: x / 1000.0)
            let formatter = DateFormatter()
            formatter.locale = locale
            formatter.timeZone = TimeZone(secondsFromGMT: 0)
            formatter.dateFormat = "MMM d"
            return formatter.string(from: date)
        }
        return WerewolfChartFormat.compact(x, locale: locale)
    }

    public static func partReadout(
        items: [WerewolfChartItem],
        inspected: Int?,
        labels: WerewolfChartLabels,
        locale: Locale,
        formatValue: ((Double, String) -> String)?
    ) -> WerewolfChartReadout {
        let total = items.reduce(0.0) { $0 + $1.value }
        let shares = WerewolfChartGeometry.normalizedShares(items.map { $0.value })
        if let index = inspected, items.indices.contains(index) {
            let item = items[index]
            let share = shares[index] ?? 0
            return WerewolfChartReadout(
                title: item.label,
                entries: [
                    WerewolfChartReadoutEntry(id: item.id, label: labels.value, value: formatNumber(item.value, id: item.id, formatValue: formatValue, locale: locale)),
                    WerewolfChartReadoutEntry(id: "\(item.id)-share", label: labels.share, value: formatPercent(share / 100.0, locale: locale)),
                ]
            )
        }
        return WerewolfChartReadout(
            title: labels.total,
            entries: [
                WerewolfChartReadoutEntry(id: "total", label: labels.total, value: formatNumber(total, id: "total", formatValue: formatValue, locale: locale)),
            ]
        )
    }
}

/// Full v1 plot renderer supporting `line`, `area`, `bar`, `sparkline`, `composition`, and `donut`.
public struct WerewolfChartPlotView: View {
    @Environment(\.werewolfTheme) private var theme
    @Environment(\.werewolfFonts) private var fonts
    @Environment(\.werewolfStrings) private var strings
    @Environment(\.layoutDirection) private var direction
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.accessibilityDifferentiateWithoutColor) private var differentiateWithoutColor

    private let type: WerewolfChartType
    private let label: String
    private let data: WerewolfChartData
    private let hidden: Set<String>
    private let height: CGFloat
    private let interactive: Bool
    private let haptics: Bool
    private let pending: Bool
    private let locale: Locale
    private let labels: WerewolfChartLabels
    private let formatValue: ((Double, String) -> String)?
    private let xScale: WerewolfChartXScale
    private let formatX: ((Double) -> String)?
    private let domain: WerewolfChartSpan?
    private let axes: Bool
    private let grid: Bool
    private let stack: WerewolfChartStack
    private let orientation: WerewolfChartOrientation
    private let layout: WerewolfChartLayout
    private let style: WerewolfChartStyle
    @Binding private var inspected: Int?

    public init(
        type: WerewolfChartType,
        label: String,
        data: WerewolfChartData,
        hidden: Set<String>,
        height: CGFloat,
        interactive: Bool,
        haptics: Bool,
        pending: Bool,
        locale: Locale,
        labels: WerewolfChartLabels,
        formatValue: ((Double, String) -> String)?,
        xScale: WerewolfChartXScale,
        formatX: ((Double) -> String)?,
        domain: WerewolfChartSpan?,
        axes: Bool,
        grid: Bool,
        stack: WerewolfChartStack,
        orientation: WerewolfChartOrientation,
        layout: WerewolfChartLayout,
        style: WerewolfChartStyle,
        inspected: Binding<Int?>
    ) {
        self.type = type
        self.label = label
        self.data = data
        self.hidden = hidden
        self.height = height
        self.interactive = interactive
        self.haptics = haptics
        self.pending = pending
        self.locale = locale
        self.labels = labels
        self.formatValue = formatValue
        self.xScale = xScale
        self.formatX = formatX
        self.domain = domain
        self.axes = axes
        self.grid = grid
        self.stack = stack
        self.orientation = orientation
        self.layout = layout
        self.style = style
        self._inspected = inspected
    }

    public var body: some View {
        switch data {
        case let .rows(rows, series):
            cartesianBody(rows: rows, series: series)
        case let .parts(items):
            partsBody(items: items)
        }
    }

    private func resolvedHeight() -> CGFloat {
        if type == .composition {
            return CGFloat(14 + WerewolfChartGeometry.activeGrowth * 2)
        }
        return height
    }

    private func cartesianBody(rows: [WerewolfChartRow], series: [WerewolfChartSeries]) -> some View {
        let isSparkline = type == .sparkline
        let showAxes = !isSparkline && axes
        let showGrid = !isSparkline && grid
        let effectiveInteractive = !isSparkline && interactive
        let horizontal = type == .bar && orientation == .horizontal
        return GeometryReader { proxy in
            let width = Double(proxy.size.width)
            let h = Double(proxy.size.height)
            let plan = buildCartesianPlan(width: width, height: h, rows: rows, series: series, showAxes: showAxes, showGrid: showGrid, horizontal: horizontal)
            let scrubPositions = horizontal ? [Double]() : plan.positions
            Canvas { context, size in
                drawCartesian(&context, size: size, rows: rows, series: series, plan: plan)
            }
            .modifier(WerewolfScrubModifier(positions: scrubPositions, width: proxy.size.width, enabled: effectiveInteractive && !horizontal, haptics: haptics, inspected: $inspected))
            .modifier(WerewolfPartTapModifier(enabled: effectiveInteractive && horizontal) { point in
                let target = WerewolfChartGeometry.nearestIndex(plan.positions, position: Double(point.y))
                inspected = inspected == target ? nil : target
            })
            .modifier(WerewolfChartAccessibilityModifier(
                label: label,
                summary: WerewolfChartModel.summary(label: label, type: type, seriesCount: plan.visibleIndices.count, rowCount: rows.count, strings: strings),
                readout: pending ? labels.loading : cartesianReadoutText(rows: rows, series: series),
                rowCount: rows.count,
                interactive: effectiveInteractive,
                descriptor: cartesianDescriptor(rows: rows, series: series, plan: plan),
                inspected: $inspected
            ))
        }
        .frame(height: resolvedHeight())
    }

    private func partsBody(items: [WerewolfChartItem]) -> some View {
        let summary = WerewolfChartModel.summary(label: label, type: type, seriesCount: items.count, rowCount: items.count, strings: strings)
        let partReadout = inspected != nil
            ? WerewolfChartFormatting.partReadout(items: items, inspected: inspected, labels: labels, locale: locale, formatValue: formatValue).spoken()
            : nil
        return GeometryReader { proxy in
            let width = Double(proxy.size.width)
            let h = Double(proxy.size.height)
            let shares = WerewolfChartGeometry.normalizedShares(items.map { $0.value }).map { $0 ?? 0 }
            Canvas { context, size in
                if type == .composition {
                    drawComposition(&context, size: size, items: items, shares: shares)
                } else {
                    drawDonut(&context, size: size, items: items, shares: shares)
                }
            }
            .modifier(WerewolfPartTapModifier(enabled: interactive) { point in
                if type == .composition {
                    let x = direction == .rightToLeft ? width - Double(point.x) : Double(point.x)
                    let segments = WerewolfChartGeometry.compositionSegments(shares: shares, width: width, inset: 0)
                    if let hit = segments.first(where: { x >= $0.x && x <= $0.x + $0.width }) {
                        inspected = inspected == hit.row ? nil : hit.row
                    } else {
                        inspected = nil
                    }
                } else {
                    let layoutInfo = WerewolfChartGeometry.donutLayout(width: width, height: h)
                    let cx = width / 2
                    let cy = h / 2
                    let dx = Double(point.x) - cx
                    let dy = Double(point.y) - cy
                    let dist = hypot(dx, dy)
                    if dist >= layoutInfo.inner && dist <= layoutInfo.radius + WerewolfChartGeometry.activeGrowth {
                        var angle = atan2(dy, dx) + Double.pi / 2
                        if angle < 0 { angle += Double.pi * 2 }
                        let angles = WerewolfChartGeometry.donutAngles(shares: shares, radius: layoutInfo.radius)
                        if let hit = angles.first(where: { angle >= $0.start && angle <= $0.end }) {
                            inspected = inspected == hit.row ? nil : hit.row
                        } else {
                            inspected = nil
                        }
                    } else {
                        inspected = nil
                    }
                }
            })
            .modifier(WerewolfChartAccessibilityModifier(
                label: label,
                summary: summary,
                readout: pending ? labels.loading : partReadout,
                rowCount: items.count,
                interactive: interactive,
                descriptor: nil,
                inspected: $inspected
            ))
        }
        .frame(height: resolvedHeight())
    }

    private struct CartesianPlan {
        let frame: WerewolfChartFrame
        let axes: Bool
        let grid: Bool
        let horizontal: Bool
        let domain: WerewolfChartSpan
        let ticks: [Double]
        let tickLabels: [String]
        let positions: [Double]
        let visibleIndices: [Int]
        let stacks: [[WerewolfChartStackValue?]]
    }

    private func buildCartesianPlan(
        width: Double,
        height: Double,
        rows: [WerewolfChartRow],
        series: [WerewolfChartSeries],
        showAxes: Bool,
        showGrid: Bool,
        horizontal: Bool
    ) -> CartesianPlan {
        let g = WerewolfChartGeometry.self
        let visible = series.indices.filter { !hidden.contains(series[$0].id) }
        let axesOn = g.axesVisible(width: width, height: height, compact: type == .sparkline, axes: showAxes)
        let bare = g.plotFrame(width: width, height: height, axes: axesOn, gutter: 0)
        let percentage = type == .bar && layout == .percentage
        let stacked = (type == .area && stack == .normal) || (type == .bar && layout != .grouped)
        let stacks: [[WerewolfChartStackValue?]] = rows.map { row in
            let raw = visible.map { row.value(series[$0].id) }
            if type == .area && stack == .normal && raw.contains(where: { $0 == nil }) {
                return raw.map { _ in nil }
            }
            let normalized = percentage ? g.normalizedShares(raw) : raw
            if stacked {
                return g.stackValues(normalized)
            }
            return normalized.map { value in value.map { WerewolfChartStackValue(start: 0, end: $0) } }
        }
        var flatValues: [Double?] = []
        for rowStacks in stacks {
            for seg in rowStacks {
                if let seg { flatValues.append(seg.end) }
            }
        }
        let categoryBand = g.categoryGutter(width: width)
        let intervals = horizontal
            ? g.tickIntervals(length: width - (axesOn ? 20 : 5) - (axesOn ? categoryBand : 5), spacing: 80)
            : g.tickIntervals(length: bare.bottom - bare.top, spacing: 48)
        let derived = g.valueDomain(flatValues, includeZero: type == .bar || type == .area)
        let resolvedDomain = domain ?? (percentage ? WerewolfChartSpan(from: 0, to: 100) : (axesOn ? g.niceDomain(derived, intervals: intervals) : derived))
        let ticks = g.chartTicks(resolvedDomain, intervals: intervals)
        let tickLabels = ticks.map { tick in
            percentage ? WerewolfChartFormatting.formatPercent(tick / 100.0, locale: locale) : (formatValue?(tick, series.first?.id ?? "") ?? WerewolfChartFormat.compact(tick, locale: locale))
        }
        let gutter = horizontal ? categoryBand : g.valueGutter(labels: tickLabels, width: width)
        let frame = g.plotFrame(width: width, height: height, axes: axesOn, gutter: gutter)
        let start = horizontal ? frame.top : frame.left
        let end = horizontal ? frame.bottom : frame.right
        let count = rows.count
        let positions: [Double]
        if xScale != .category, count > 0 {
            let first = rows[0].x ?? 0
            let last = rows[count - 1].x ?? first
            let inset = type == .bar ? (end - start) / Double(max(1, count)) / 2 : 0
            positions = rows.map { g.scaleLinear($0.x ?? first, domain: WerewolfChartSpan(from: first, to: last), range: WerewolfChartSpan(from: start + inset, to: end - inset)) }
        } else if type == .bar {
            positions = rows.indices.map { index in start + ((Double(index) + 0.5) * (end - start)) / Double(max(1, count)) }
        } else {
            positions = rows.indices.map { index in
                if count <= 1 { return (start + end) / 2 }
                return g.scaleLinear(Double(index), domain: WerewolfChartSpan(from: 0, to: Double(count - 1)), range: WerewolfChartSpan(from: start, to: end))
            }
        }
        return CartesianPlan(
            frame: frame,
            axes: axesOn,
            grid: type != .sparkline && showGrid,
            horizontal: horizontal,
            domain: resolvedDomain,
            ticks: ticks,
            tickLabels: tickLabels,
            positions: positions,
            visibleIndices: visible,
            stacks: stacks
        )
    }

    private func drawCartesian(_ context: inout GraphicsContext, size: CGSize, rows: [WerewolfChartRow], series: [WerewolfChartSeries], plan: CartesianPlan) {
        let width = Double(size.width)
        let frame = plan.frame
        let mirrored = direction == .rightToLeft
        func mx(_ x: Double) -> CGFloat { CGFloat(mirrored ? width - x : x) }
        func my(_ y: Double) -> CGFloat { CGFloat(y) }
        let valueRange = plan.horizontal
            ? WerewolfChartSpan(from: frame.left, to: frame.right)
            : WerewolfChartSpan(from: frame.bottom, to: frame.top)
        func vPos(_ value: Double) -> Double {
            WerewolfChartGeometry.scaleLinear(value, domain: plan.domain, range: valueRange)
        }
        let tickFont = fonts.font(.sans, size: style.plotAxisFontSize, weight: .regular, theme: theme, dynamicTypeSize: dynamicTypeSize)
        let distinguish = series.count > 4 || differentiateWithoutColor

        for (index, tick) in plan.ticks.enumerated() {
            let pos = vPos(tick)
            if plan.grid {
                var gridLine = Path()
                if plan.horizontal {
                    gridLine.move(to: CGPoint(x: mx(pos), y: my(frame.top)))
                    gridLine.addLine(to: CGPoint(x: mx(pos), y: my(frame.bottom)))
                } else {
                    gridLine.move(to: CGPoint(x: mx(frame.left), y: my(pos)))
                    gridLine.addLine(to: CGPoint(x: mx(frame.right), y: my(pos)))
                }
                context.stroke(gridLine, with: .color(style.plotGridColor), style: StrokeStyle(lineWidth: 1, dash: tick == 0 ? [] : [2, 4]))
            }
            if plan.axes {
                let text = Text(plan.tickLabels[index]).font(tickFont).monospacedDigit().foregroundColor(style.plotAxisColor)
                if plan.horizontal {
                    let anchor: UnitPoint = index == 0 ? (mirrored ? .topTrailing : .topLeading) : (index == plan.ticks.count - 1 ? (mirrored ? .topLeading : .topTrailing) : .top)
                    context.draw(text, at: CGPoint(x: mx(pos), y: my(frame.bottom + 8)), anchor: anchor)
                } else {
                    context.draw(text, at: CGPoint(x: mx(frame.left - 6), y: my(pos)), anchor: mirrored ? .leading : .trailing)
                }
            }
        }
        if plan.axes {
            let axisLength = plan.horizontal ? (frame.bottom - frame.top) : (frame.right - frame.left)
            let capacity = dynamicTypeSize.isAccessibilitySize ? 2 : WerewolfChartGeometry.labelCapacity(length: axisLength, horizontal: plan.horizontal)
            for index in WerewolfChartGeometry.shownLabels(count: rows.count, capacity: capacity) {
                let rawLabel = WerewolfChartFormatting.formatRowX(rows[index], xScale: xScale, formatX: formatX, locale: locale)
                let labelText = rawLabel.count > 12 ? "\(rawLabel.prefix(11))\u{2026}" : rawLabel
                let text = Text(labelText).font(tickFont).monospacedDigit().foregroundColor(style.plotAxisColor)
                if plan.horizontal {
                    context.draw(text, at: CGPoint(x: mx(frame.left - 6), y: my(plan.positions[index])), anchor: mirrored ? .leading : .trailing)
                } else {
                    let anchor: UnitPoint
                    if type == .bar {
                        anchor = .top
                    } else if index == 0 {
                        anchor = mirrored ? .topTrailing : .topLeading
                    } else if index == rows.count - 1 {
                        anchor = mirrored ? .topLeading : .topTrailing
                    } else {
                        anchor = .top
                    }
                    context.draw(text, at: CGPoint(x: mx(plan.positions[index]), y: my(frame.bottom + 8)), anchor: anchor)
                }
            }
            let baseVal = (plan.domain.from <= 0 && plan.domain.to >= 0) ? 0.0 : plan.domain.from
            let base = vPos(baseVal)
            var baseLine = Path()
            if plan.horizontal {
                baseLine.move(to: CGPoint(x: mx(base), y: my(frame.top)))
                baseLine.addLine(to: CGPoint(x: mx(base), y: my(frame.bottom)))
            } else {
                baseLine.move(to: CGPoint(x: mx(frame.left), y: my(base)))
                baseLine.addLine(to: CGPoint(x: mx(frame.right), y: my(base)))
            }
            context.stroke(baseLine, with: .color(theme.colorBorderStrong), lineWidth: 1)
        }

        var plot = context
        let clip = CGRect(
            x: min(mx(frame.left), mx(frame.right)) - 4,
            y: CGFloat(frame.top - 4),
            width: abs(mx(frame.right) - mx(frame.left)) + 8,
            height: CGFloat(frame.bottom - frame.top + 8)
        )
        plot.clip(to: Path(clip))

        if type == .bar {
            let grouped = layout == .grouped
            let uniformStep = (plan.horizontal ? (frame.bottom - frame.top) : (frame.right - frame.left)) / Double(max(1, rows.count))
            let step: Double
            if xScale != .category && plan.positions.count > 1 {
                let gaps = zip(plan.positions, plan.positions.dropFirst()).map { abs($1 - $0) }.filter { $0 > 0 }
                step = gaps.min() ?? uniformStep
            } else {
                step = uniformStep
            }
            let band = WerewolfChartGeometry.barBand(step: step, count: plan.visibleIndices.count, grouped: grouped)
            let breadthInfo = WerewolfChartGeometry.barBreadth(band: band, count: plan.visibleIndices.count, grouped: grouped)
            for (slot, seriesIndex) in plan.visibleIndices.enumerated() {
                let color = WerewolfChartPalette.fill(theme, index: seriesIndex)
                for rowIndex in rows.indices {
                    guard let seg = plan.stacks[rowIndex][slot], seg.start != seg.end else { continue }
                    let startPos = vPos(seg.start)
                    let endPos = vPos(seg.end)
                    let cross = plan.positions[rowIndex] - band / 2 + (grouped ? Double(slot) * breadthInfo.breadth + breadthInfo.gutter / 2 : 0)
                    let barThickness = max(0, breadthInfo.breadth - breadthInfo.gutter)
                    let minV = min(startPos, endPos)
                    let lenV = abs(endPos - startPos)
                    let rect: CGRect
                    if plan.horizontal {
                        let rx = mirrored ? width - (minV + lenV) : minV
                        rect = CGRect(x: rx, y: cross, width: lenV, height: barThickness)
                    } else {
                        rect = CGRect(x: min(mx(cross), mx(cross + barThickness)), y: minV, width: barThickness, height: lenV)
                    }
                    let barPath = Path(roundedRect: rect, cornerRadius: min(theme.radiusInner, min(rect.width, rect.height) / 2))
                    plot.fill(barPath, with: .color(color))
                    if distinguish {
                        var layer = plot
                        layer.clip(to: barPath)
                        for stripe in WerewolfChartGeometry.patternLines(left: Double(rect.minX), top: Double(rect.minY), right: Double(rect.maxX), bottom: Double(rect.maxY), index: seriesIndex) {
                            var sp = Path()
                            sp.move(to: CGPoint(x: stripe.x1, y: stripe.y1))
                            sp.addLine(to: CGPoint(x: stripe.x2, y: stripe.y2))
                            layer.stroke(sp, with: .color(theme.colorBackgroundSurface), lineWidth: CGFloat(stripe.width))
                        }
                    }
                }
            }
        } else {
            for (slot, seriesIndex) in plan.visibleIndices.enumerated() {
                let item = series[seriesIndex]
                let color = WerewolfChartPalette.fill(theme, index: seriesIndex)
                let soft = WerewolfChartPalette.soft(theme, index: seriesIndex)
                let strong = WerewolfChartPalette.strong(theme, index: seriesIndex)
                let topPoints = rows.indices.map { row -> WerewolfChartPoint? in
                    guard let seg = plan.stacks[row][slot] else { return nil }
                    return WerewolfChartPoint(x: plan.positions[row], y: vPos(seg.end))
                }
                let bottomPoints = rows.indices.map { row -> WerewolfChartPoint? in
                    guard let seg = plan.stacks[row][slot] else { return nil }
                    return WerewolfChartPoint(x: plan.positions[row], y: vPos(seg.start))
                }
                if (type == .area || type == .sparkline) && !item.comparison {
                    var run: [Int] = []
                    func flushArea() {
                        guard !run.isEmpty else { return }
                        let upper = run.compactMap { topPoints[$0] }
                        let lower = run.reversed().compactMap { bottomPoints[$0] }
                        if upper.count > 1 {
                            var areaPath = path(from: WerewolfChartGeometry.smoothPath(upper), width: width)
                            let lowerCmds = WerewolfChartGeometry.smoothPath(lower)
                            for cmd in lowerCmds {
                                let v = cmd.values
                                switch cmd.kind {
                                case "M": areaPath.addLine(to: CGPoint(x: mx(v[0]), y: my(v[1])))
                                case "L": areaPath.addLine(to: CGPoint(x: mx(v[0]), y: my(v[1])))
                                case "C": areaPath.addCurve(to: CGPoint(x: mx(v[4]), y: my(v[5])), control1: CGPoint(x: mx(v[0]), y: my(v[1])), control2: CGPoint(x: mx(v[2]), y: my(v[3])))
                                default: break
                                }
                            }
                            areaPath.closeSubpath()
                            if distinguish && type == .area {
                                plot.fill(areaPath, with: .color(soft))
                                var layer = plot
                                layer.clip(to: areaPath)
                                for stripe in WerewolfChartGeometry.patternLines(left: 0, top: frame.top, right: width, bottom: frame.bottom, index: seriesIndex) {
                                    var sp = Path()
                                    sp.move(to: CGPoint(x: mx(stripe.x1), y: my(stripe.y1)))
                                    sp.addLine(to: CGPoint(x: mx(stripe.x2), y: my(stripe.y2)))
                                    layer.stroke(sp, with: .color(color), lineWidth: CGFloat(stripe.width))
                                }
                            } else {
                                // Solid stops only (no color alpha), fading from the strong series tint into the surface.
                                let gradient = Gradient(colors: [strong, theme.colorBackgroundSurface])
                                plot.fill(areaPath, with: .linearGradient(gradient, startPoint: CGPoint(x: 0, y: CGFloat(frame.top)), endPoint: CGPoint(x: 0, y: CGFloat(frame.bottom))))
                            }
                        }
                        run = []
                    }
                    for row in rows.indices {
                        if topPoints[row] != nil { run.append(row) } else { flushArea() }
                    }
                    flushArea()
                }
                let dash = (WerewolfChartGeometry.seriesDash(index: seriesIndex, comparison: item.comparison, distinguish: distinguish) ?? []).map { CGFloat($0) }
                let segments = WerewolfChartGeometry.lineSegments(topPoints)
                for segment in segments {
                    let outline = path(from: WerewolfChartGeometry.smoothPath(segment), width: width)
                    plot.stroke(outline, with: .color(color), style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round, dash: dash))
                    if segment.count == 1 {
                        drawMarker(&plot, at: CGPoint(x: mx(segment[0].x), y: my(segment[0].y)), fill: color)
                    }
                }
                if type == .sparkline, let lastPoint = segments.last?.last {
                    drawMarker(&plot, at: CGPoint(x: mx(lastPoint.x), y: my(lastPoint.y)), fill: color)
                }
            }
        }

        if let row = inspected, rows.indices.contains(row), type != .sparkline {
            if plan.horizontal {
                let y = my(plan.positions[row])
                var rule = Path()
                rule.move(to: CGPoint(x: mx(frame.left), y: y))
                rule.addLine(to: CGPoint(x: mx(frame.right), y: y))
                context.stroke(rule, with: .color(theme.colorBorderStrong), lineWidth: 1)
            } else {
                let x = mx(plan.positions[row])
                var rule = Path()
                rule.move(to: CGPoint(x: x, y: CGFloat(frame.top)))
                rule.addLine(to: CGPoint(x: x, y: CGFloat(frame.bottom)))
                context.stroke(rule, with: .color(theme.colorBorderStrong), lineWidth: 1)
                if type != .bar {
                    for (slot, seriesIndex) in plan.visibleIndices.enumerated() {
                        if let seg = plan.stacks[row][slot] {
                            drawMarker(&context, at: CGPoint(x: x, y: my(vPos(seg.end))), fill: WerewolfChartPalette.fill(theme, index: seriesIndex))
                        }
                    }
                }
            }
        }
    }

    private func drawComposition(_ context: inout GraphicsContext, size: CGSize, items: [WerewolfChartItem], shares: [Double]) {
        let width = Double(size.width)
        let mirrored = direction == .rightToLeft
        let segments = WerewolfChartGeometry.compositionSegments(shares: shares, width: width, inset: 0)
        let coloredCount = items.filter { $0.role != .other }.count
        let distinguish = coloredCount > 4 || differentiateWithoutColor
        var paletteSlot = 0
        let paletteIndices = items.map { item -> Int in
            if item.role == .other { return -1 }
            let idx = paletteSlot
            paletteSlot += 1
            return idx
        }
        for seg in segments {
            let isInspected = inspected == seg.row
            let barTop = isInspected ? 0.0 : WerewolfChartGeometry.activeGrowth
            let barHeight = isInspected ? (14.0 + WerewolfChartGeometry.activeGrowth * 2) : 14.0
            let rx = mirrored ? width - (seg.x + seg.width) : seg.x
            let rect = CGRect(x: rx, y: barTop, width: seg.width, height: barHeight)
            let pIdx = paletteIndices[seg.row]
            let fillColor = pIdx == -1 ? theme.colorBackgroundGray : WerewolfChartPalette.fill(theme, index: pIdx)
            let p = Path(roundedRect: rect, cornerRadius: min(rect.width, rect.height) / 2)
            context.fill(p, with: .color(fillColor))
            if pIdx == -1 {
                var layer = context
                layer.clip(to: p)
                for stripe in WerewolfChartGeometry.patternLines(left: Double(rect.minX), top: Double(rect.minY), right: Double(rect.maxX), bottom: Double(rect.maxY), index: 0) {
                    var sp = Path()
                    sp.move(to: CGPoint(x: stripe.x1, y: stripe.y1))
                    sp.addLine(to: CGPoint(x: stripe.x2, y: stripe.y2))
                    layer.stroke(sp, with: .color(theme.colorBorder), lineWidth: CGFloat(stripe.width))
                }
                context.stroke(p, with: .color(theme.colorBorder), lineWidth: 1)
            } else if distinguish {
                var layer = context
                layer.clip(to: p)
                for stripe in WerewolfChartGeometry.patternLines(left: Double(rect.minX), top: Double(rect.minY), right: Double(rect.maxX), bottom: Double(rect.maxY), index: pIdx) {
                    var sp = Path()
                    sp.move(to: CGPoint(x: stripe.x1, y: stripe.y1))
                    sp.addLine(to: CGPoint(x: stripe.x2, y: stripe.y2))
                    layer.stroke(sp, with: .color(theme.colorBackgroundSurface), lineWidth: CGFloat(stripe.width))
                }
            }
        }
    }

    private func drawDonut(_ context: inout GraphicsContext, size: CGSize, items: [WerewolfChartItem], shares: [Double]) {
        let width = Double(size.width)
        let h = Double(size.height)
        let dl = WerewolfChartGeometry.donutLayout(width: width, height: h)
        let cx = width / 2
        let cy = h / 2
        let angles = WerewolfChartGeometry.donutAngles(shares: shares, radius: dl.radius)
        let coloredCount = items.filter { $0.role != .other }.count
        let distinguish = coloredCount > 4 || differentiateWithoutColor
        var paletteSlot = 0
        let paletteIndices = items.map { item -> Int in
            if item.role == .other { return -1 }
            let idx = paletteSlot
            paletteSlot += 1
            return idx
        }
        let ordered = angles.filter { inspected != $0.row } + angles.filter { inspected == $0.row }
        for sector in ordered {
            let isInspected = inspected == sector.row
            let outer = isInspected ? dl.radius + WerewolfChartGeometry.activeGrowth : dl.radius
            let cmds = WerewolfChartGeometry.donutSector(WerewolfChartDonutSector(cx: cx, cy: cy, inner: dl.inner, outer: outer, start: sector.drawStart, end: sector.drawEnd))
            var p = Path()
            for cmd in cmds {
                let v = cmd.values
                switch cmd.kind {
                case "M": p.move(to: CGPoint(x: v[0], y: v[1]))
                case "L": p.addLine(to: CGPoint(x: v[0], y: v[1]))
                case "A":
                    let rx = v[0]
                    let large = v[3] > 0.5
                    let sweep = v[4] > 0.5
                    let ex = v[5]
                    let ey = v[6]
                    let a0 = atan2(Double(p.currentPoint?.y ?? CGFloat(cy)) - cy, Double(p.currentPoint?.x ?? CGFloat(cx)) - cx)
                    let a1 = atan2(ey - cy, ex - cx)
                    p.addArc(center: CGPoint(x: cx, y: cy), radius: CGFloat(rx), startAngle: .radians(a0), endAngle: .radians(a1), clockwise: !sweep)
                    _ = large
                case "Z": p.closeSubpath()
                default: break
                }
            }
            let pIdx = paletteIndices[sector.row]
            let fillColor = pIdx == -1 ? theme.colorBackgroundGray : WerewolfChartPalette.fill(theme, index: pIdx)
            context.fill(p, with: .color(fillColor))
            if pIdx == -1 {
                var layer = context
                layer.clip(to: p)
                for stripe in WerewolfChartGeometry.patternLines(left: cx - outer, top: cy - outer, right: cx + outer, bottom: cy + outer, index: 0) {
                    var sp = Path()
                    sp.move(to: CGPoint(x: stripe.x1, y: stripe.y1))
                    sp.addLine(to: CGPoint(x: stripe.x2, y: stripe.y2))
                    layer.stroke(sp, with: .color(theme.colorBorder), lineWidth: CGFloat(stripe.width))
                }
                context.stroke(p, with: .color(theme.colorBorder), lineWidth: 1)
            } else if distinguish {
                var layer = context
                layer.clip(to: p)
                for stripe in WerewolfChartGeometry.patternLines(left: cx - outer, top: cy - outer, right: cx + outer, bottom: cy + outer, index: pIdx) {
                    var sp = Path()
                    sp.move(to: CGPoint(x: stripe.x1, y: stripe.y1))
                    sp.addLine(to: CGPoint(x: stripe.x2, y: stripe.y2))
                    layer.stroke(sp, with: .color(theme.colorBackgroundSurface), lineWidth: CGFloat(stripe.width))
                }
            }
        }
        let total = items.reduce(0.0) { $0 + $1.value }
        let formattedTotal = WerewolfChartFormatting.formatNumber(total, id: "total", formatValue: formatValue, locale: locale)
        let compactTotal = WerewolfChartFormat.compact(total, locale: locale)
        let shownTotal = Double(formattedTotal.count * 12) <= dl.inner * 1.6 ? formattedTotal : (Double(compactTotal.count * 12) <= dl.inner * 1.6 ? compactTotal : "")
        if !shownTotal.isEmpty {
            let totalFont = fonts.font(.sans, size: theme.fontSizeLg, weight: .medium, theme: theme, dynamicTypeSize: dynamicTypeSize)
            let subFont = fonts.font(.sans, size: style.plotAxisFontSize, weight: .regular, theme: theme, dynamicTypeSize: dynamicTypeSize)
            let totalResolved = context.resolve(Text(shownTotal).font(totalFont).monospacedDigit().foregroundColor(style.rootColor))
            let subResolved = context.resolve(Text(labels.total).font(subFont).foregroundColor(style.plotAxisColor))
            let totalHeight = totalResolved.measure(in: size).height
            let subHeight = subResolved.measure(in: size).height
            let gap = Double(theme.spacing2xs)
            let blockTop = cy - (Double(totalHeight + subHeight) + gap) / 2
            context.draw(totalResolved, at: CGPoint(x: cx, y: blockTop + Double(totalHeight) / 2), anchor: .center)
            context.draw(subResolved, at: CGPoint(x: cx, y: blockTop + Double(totalHeight) + gap + Double(subHeight) / 2), anchor: .center)
        }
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

    private func cartesianReadoutText(rows: [WerewolfChartRow], series: [WerewolfChartSeries]) -> String? {
        guard let index = inspected, rows.indices.contains(index) else { return nil }
        return WerewolfChartModel.readout(row: rows[index], series: series, hidden: hidden, labels: labels) { value, id in
            WerewolfChartFormatting.formatNumber(value, id: id, formatValue: formatValue, locale: locale)
        }.spoken()
    }

    private func cartesianDescriptor(rows: [WerewolfChartRow], series: [WerewolfChartSeries], plan: CartesianPlan) -> WerewolfChartDescriptor {
        WerewolfChartDescriptor(
            title: label,
            summary: WerewolfChartModel.summary(label: label, type: type, seriesCount: plan.visibleIndices.count, rowCount: rows.count, strings: strings),
            categories: rows.map { $0.label },
            series: plan.visibleIndices.map { index -> (name: String, values: [Double?]) in
                (name: series[index].label, values: rows.map { $0.value(series[index].id) })
            },
            range: plan.domain.from...max(plan.domain.from, plan.domain.to),
            format: { WerewolfChartFormatting.formatNumber($0, id: "", formatValue: formatValue, locale: locale) }
        )
    }
}

private struct WerewolfPartTapModifier: ViewModifier {
    let enabled: Bool
    let onTap: (CGPoint) -> Void

    func body(content: Content) -> some View {
        if enabled {
            content
                .contentShape(Rectangle())
                .simultaneousGesture(
                    SpatialTapGesture().onEnded { value in
                        onTap(value.location)
                    }
                )
        } else {
            content
        }
    }
}

private struct WerewolfChartLegendButtonStyle: ButtonStyle {
    @Environment(\.werewolfTheme) private var t
    let overlay: Color
    let radius: CGFloat

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .werewolfOverlay(overlay, in: WerewolfRoundedRectangle(cornerRadius: radius, theme: t), active: configuration.isPressed)
            .werewolfPressScale(configuration.isPressed)
    }
}

public struct WerewolfChartLegendItem: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    private let type: WerewolfChartType
    private let label: String
    private let valueText: String?
    private let shareText: String?
    private let paletteIndex: Int
    private let comparison: Bool
    private let distinguish: Bool
    private let hidden: Bool
    private let isOther: Bool
    private let style: WerewolfChartStyle
    private let onToggle: (() -> Void)?

    public init(
        type: WerewolfChartType,
        label: String,
        valueText: String? = nil,
        shareText: String? = nil,
        paletteIndex: Int,
        comparison: Bool = false,
        distinguish: Bool = false,
        hidden: Bool = false,
        isOther: Bool = false,
        style: WerewolfChartStyle,
        onToggle: (() -> Void)? = nil
    ) {
        self.type = type
        self.label = label
        self.valueText = valueText
        self.shareText = shareText
        self.paletteIndex = paletteIndex
        self.comparison = comparison
        self.distinguish = distinguish
        self.hidden = hidden
        self.isOther = isOther
        self.style = style
        self.onToggle = onToggle
    }

    public var body: some View {
        let labelColor = hidden ? t.colorTextTertiary : (onToggle != nil ? t.colorTextSecondary : style.legendLabelColor)
        let row = HStack(spacing: style.legendItemGap) {
            WerewolfChartKey(type: type, paletteIndex: paletteIndex, comparison: comparison, distinguish: distinguish, hidden: hidden, isOther: isOther)
            Text(label)
                .werewolfFont(.sans, size: style.legendLabelFontSize, weight: .regular)
                .foregroundStyle(labelColor)
                .strikethrough(hidden)
                .lineLimit(dynamicTypeSize.isAccessibilitySize ? nil : 1)
                .fixedSize(horizontal: false, vertical: true)
            if let valueText {
                Spacer(minLength: style.legendItemGap)
                Text(valueText)
                    .werewolfFont(.sans, size: style.legendValueFontSize, weight: .regular)
                    .monospacedDigit()
                    .foregroundStyle(style.legendValueColor)
            }
            if let shareText {
                Text(shareText)
                    .werewolfFont(.sans, size: style.legendValueFontSize, weight: .regular)
                    .monospacedDigit()
                    .foregroundStyle(style.legendValueColor)
            }
        }
        if let onToggle {
            Button(action: onToggle) {
                row
                    .padding(.horizontal, t.spacingSm)
                    .frame(maxWidth: dynamicTypeSize.isAccessibilitySize ? .infinity : nil, minHeight: style.legendItemMinHeight, alignment: .leading)
                    .werewolfHitArea()
            }
            .buttonStyle(WerewolfChartLegendButtonStyle(overlay: t.colorOverlayPressed, radius: style.legendItemRadius))
            .accessibilityLabel(label)
            .accessibilityAddTraits(hidden ? [] : .isSelected)
        } else {
            row.frame(maxWidth: .infinity, minHeight: dynamicTypeSize.isAccessibilitySize ? style.legendItemMinHeight : nil, alignment: .leading)
        }
    }
}
