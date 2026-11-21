// Werewolf native runtime. Hand-written, independent of the seed.
// A port of registry/werewolf/lib/chart/geometry.ts, checked against packages/core/test/fixtures/chart-geometry.json.
import Foundation

/// A pair of numbers: a value domain, or the pixel range a domain maps to.
public struct WerewolfChartSpan: Equatable {
    public var from: Double
    public var to: Double

    public init(from: Double, to: Double) {
        self.from = from
        self.to = to
    }
}

public struct WerewolfChartPoint: Equatable {
    public var x: Double
    public var y: Double

    public init(x: Double, y: Double) {
        self.x = x
        self.y = y
    }
}

public struct WerewolfChartStackValue: Equatable {
    public let start: Double
    public let end: Double
}

/// One command of a path in the web's vocabulary: M, L, C (three points), A (rx ry rotation large sweep x y) or Z.
public struct WerewolfChartPathCommand: Equatable {
    public let kind: Character
    public let values: [Double]
}

public struct WerewolfChartDonutSector {
    public var cx: Double
    public var cy: Double
    public var inner: Double
    public var outer: Double
    public var start: Double
    public var end: Double

    public init(cx: Double, cy: Double, inner: Double, outer: Double, start: Double, end: Double) {
        self.cx = cx
        self.cy = cy
        self.inner = inner
        self.outer = outer
        self.start = start
        self.end = end
    }
}

public struct WerewolfChartFrame: Equatable {
    public let left: Double
    public let right: Double
    public let top: Double
    public let bottom: Double
}

public struct WerewolfChartBreadth: Equatable {
    public let breadth: Double
    public let gutter: Double
}

public struct WerewolfChartDonutLayout: Equatable {
    public let diameter: Double
    public let radius: Double
    public let inner: Double
}

public struct WerewolfChartAngle: Equatable {
    public let row: Int
    public let start: Double
    public let end: Double
    public let drawStart: Double
    public let drawEnd: Double
}

public struct WerewolfChartSegment: Equatable {
    public let row: Int
    public let x: Double
    public let width: Double
}

/// One stripe of a series pattern: a line segment and its stroke width, in the plot's coordinates.
public struct WerewolfChartPatternLine: Equatable {
    public let x1: Double
    public let y1: Double
    public let x2: Double
    public let y2: Double
    public let width: Double
}

public enum WerewolfChartGeometry {
    public static let barShare = 0.62
    public static let barMax = 28.0
    public static let stackMax = 44.0
    public static let barGap = 2.0
    public static let axisTop = 14.0
    public static let axisBottom = 30.0
    public static let axisRight = 20.0
    public static let bareInset = 5.0
    public static let gutterMin = 32.0
    public static let gutterShare = 0.3
    public static let categoryGutterMax = 88.0
    public static let labelAdvance = 7.0
    public static let labelPadding = 12.0
    public static let activeGrowth = 4.0
    public static let partGap = 2.0
    public static let markerRadius = 3.0
    public static let labelCharacter = 8.0

    private static let fullCircle = Double.pi * 2

    /// A Double to an Int without trapping: not-a-number becomes `low`, and the result stays inside the bounds.
    static func clampedInt(_ value: Double, low: Int, high: Int) -> Int {
        if value.isNaN { return low }
        if value <= Double(low) { return low }
        if value >= Double(high) { return high }
        return Int(value)
    }

    public static func scaleLinear(_ value: Double, domain: WerewolfChartSpan, range: WerewolfChartSpan) -> Double {
        let originalDistance = domain.to - domain.from
        let originalOffset = value - domain.from
        let largest = max(max(abs(domain.from), abs(domain.to)), abs(value))
        let magnitude = (largest == 0 || largest.isNaN) ? 1.0 : largest
        let start = domain.from / magnitude
        let distance = domain.to / magnitude - start
        let proportion: Double
        if originalDistance == 0 {
            proportion = 0.5
        } else if originalDistance.isFinite && originalOffset.isFinite {
            proportion = originalOffset / originalDistance
        } else {
            proportion = (value / magnitude - start) / distance
        }
        return range.from * (1 - proportion) + range.to * proportion
    }

    public static func domainMidpoint(_ domain: WerewolfChartSpan) -> Double {
        domain.from / 2 + domain.to / 2
    }

    public static func valueDomain(_ values: [Double?], includeZero: Bool) -> WerewolfChartSpan {
        let finite = values.compactMap { $0 }.filter { $0.isFinite }
        if finite.isEmpty { return WerewolfChartSpan(from: 0, to: 1) }
        var low = includeZero ? 0.0 : Double.infinity
        var high = includeZero ? 0.0 : -Double.infinity
        for value in finite {
            low = Swift.min(low, value)
            high = Swift.max(high, value)
        }
        if low == high {
            if low == 0 { return WerewolfChartSpan(from: 0, to: 1) }
            let scaled = abs(low) * 0.1
            let padding = scaled == 0 ? Double.leastNonzeroMagnitude : scaled
            if (low - padding).isFinite { low -= padding }
            if (high + padding).isFinite { high += padding }
        }
        return WerewolfChartSpan(from: low, to: high)
    }

    public static func normalizedShares(_ values: [Double?]) -> [Double?] {
        var total = 0.0
        for value in values { total += value ?? 0 }
        return values.map { value -> Double? in
            guard let value = value else { return nil }
            return total == 0 ? 0 : value / total * 100
        }
    }

    public static func stackValues(_ values: [Double?]) -> [WerewolfChartStackValue?] {
        var positive = 0.0
        var negative = 0.0
        return values.map { value -> WerewolfChartStackValue? in
            guard let value = value else { return nil }
            let start = value < 0 ? negative : positive
            let end = start + value
            if value < 0 { negative = end } else { positive = end }
            return WerewolfChartStackValue(start: start, end: end)
        }
    }

    public static func lineSegments(_ points: [WerewolfChartPoint?]) -> [[WerewolfChartPoint]] {
        var segments: [[WerewolfChartPoint]] = []
        var current: [WerewolfChartPoint] = []
        for point in points {
            if let point = point {
                current.append(point)
            } else {
                if !current.isEmpty { segments.append(current) }
                current = []
            }
        }
        if !current.isEmpty { segments.append(current) }
        return segments
    }

    public static func linePath(_ points: [WerewolfChartPoint]) -> [WerewolfChartPathCommand] {
        points.enumerated().map { index, point in
            WerewolfChartPathCommand(kind: index == 0 ? "M" : "L", values: [point.x, point.y])
        }
    }

    /// Monotone cubic path through the points: smooth, yet it never overshoots a value or invents a peak.
    public static func smoothPath(_ points: [WerewolfChartPoint]) -> [WerewolfChartPathCommand] {
        let count = points.count
        if count < 3 { return linePath(points) }
        var dx = [Double](repeating: 0, count: count - 1)
        var slope = [Double](repeating: 0, count: count - 1)
        for index in 0..<(count - 1) {
            dx[index] = points[index + 1].x - points[index].x
            slope[index] = dx[index] == 0 ? 0 : (points[index + 1].y - points[index].y) / dx[index]
        }
        var tangent = [Double](repeating: 0, count: count)
        for index in 0..<count {
            if index == 0 {
                tangent[index] = slope[0]
            } else if index == count - 1 {
                tangent[index] = slope[count - 2]
            } else {
                let before = slope[index - 1]
                let after = slope[index]
                if before * after <= 0 {
                    tangent[index] = 0
                } else {
                    let numerator = 3 * (dx[index - 1] + dx[index])
                    let denominator = (2 * dx[index] + dx[index - 1]) / before + (dx[index] + 2 * dx[index - 1]) / after
                    tangent[index] = numerator / denominator
                }
            }
        }
        var commands = [WerewolfChartPathCommand(kind: "M", values: [points[0].x, points[0].y])]
        for index in 0..<(count - 1) {
            let third = dx[index] / 3
            let from = points[index]
            let to = points[index + 1]
            commands.append(WerewolfChartPathCommand(
                kind: "C",
                values: [from.x + third, from.y + tangent[index] * third, to.x - third, to.y - tangent[index + 1] * third, to.x, to.y]
            ))
        }
        return commands
    }

    private static func radialPoint(_ cx: Double, _ cy: Double, _ radius: Double, _ angle: Double) -> [Double] {
        [cx + radius * cos(angle - Double.pi / 2), cy + radius * sin(angle - Double.pi / 2)]
    }

    public static func donutSector(_ sector: WerewolfChartDonutSector) -> [WerewolfChartPathCommand] {
        let cx = sector.cx
        let cy = sector.cy
        let inner = sector.inner
        let outer = sector.outer
        let start = sector.start
        let end = sector.end
        if end <= start || outer <= 0 { return [] }
        func point(_ radius: Double, _ angle: Double) -> [Double] {
            radialPoint(cx, cy, radius, angle)
        }
        func arc(_ radius: Double, _ large: Double, _ sweep: Double, _ target: [Double]) -> WerewolfChartPathCommand {
            WerewolfChartPathCommand(kind: "A", values: [radius, radius, 0, large, sweep] + target)
        }
        if end - start >= fullCircle - Double.ulpOfOne * 8 {
            let middle = start + Double.pi
            return [
                WerewolfChartPathCommand(kind: "M", values: point(outer, start)),
                arc(outer, 1, 1, point(outer, middle)),
                arc(outer, 1, 1, point(outer, end)),
                WerewolfChartPathCommand(kind: "L", values: point(inner, end)),
                arc(inner, 1, 0, point(inner, middle)),
                arc(inner, 1, 0, point(inner, start)),
                WerewolfChartPathCommand(kind: "Z", values: []),
            ]
        }
        let large: Double = end - start > Double.pi ? 1 : 0
        return [
            WerewolfChartPathCommand(kind: "M", values: point(outer, start)),
            arc(outer, large, 1, point(outer, end)),
            WerewolfChartPathCommand(kind: "L", values: point(inner, end)),
            arc(inner, large, 0, point(inner, start)),
            WerewolfChartPathCommand(kind: "Z", values: []),
        ]
    }

    private static func tickStep(_ span: Double, _ intervals: Int) -> Double? {
        let rough = span / Double(Swift.max(1, intervals))
        if !span.isFinite || rough <= 0 { return nil }
        let magnitude = pow(10.0, floor(log10(rough)))
        let fraction = rough / magnitude
        let factor: Double = fraction < 1.5 ? 1 : (fraction < 3.5 ? 2 : (fraction < 7.5 ? 5 : 10))
        let step = factor * magnitude
        return step.isFinite && step > 0 ? step : nil
    }

    /// Human-readable ticks inside the domain, retaining the caller's exact scale bounds.
    public static func chartTicks(_ domain: WerewolfChartSpan, intervals: Int = 4) -> [Double] {
        let span = domain.to - domain.from
        if !span.isFinite || span <= 0 { return [domain.from, domainMidpoint(domain), domain.to] }
        guard let step = tickStep(span, intervals) else { return [domain.from, domain.to] }
        let first = ceil(domain.from / step) * step
        let count = clampedInt(floor((domain.to - first) / step) + 1, low: 0, high: 10)
        let ticks = (0..<count).map { first + Double($0) * step }
        return ticks.count >= 2 ? ticks : [domain.from, domain.to]
    }

    /// Extends a derived domain outward to whole tick steps, so the extreme marks never touch the plot edge unlabeled.
    public static func niceDomain(_ domain: WerewolfChartSpan, intervals: Int = 4) -> WerewolfChartSpan {
        guard let step = tickStep(domain.to - domain.from, intervals) else { return domain }
        let low = floor(domain.from / step) * step
        let high = ceil(domain.to / step) * step
        return low.isFinite && high.isFinite && high > low ? WerewolfChartSpan(from: low, to: high) : domain
    }

    /// Interval count for a value axis of a given pixel length, about one label per spacing.
    public static func tickIntervals(length: Double, spacing: Double) -> Int {
        clampedInt(floor(length / spacing), low: 1, high: 8)
    }

    public static func barBand(step: Double, count: Int, grouped: Bool) -> Double {
        let series = Swift.max(1, count)
        let limit = grouped ? Double(series) * barMax + Double(series - 1) * barGap : stackMax
        return Swift.min(step * barShare, limit)
    }

    public static func barBreadth(band: Double, count: Int, grouped: Bool) -> WerewolfChartBreadth {
        let breadth = band / (grouped ? Double(count) : 1)
        return WerewolfChartBreadth(breadth: breadth, gutter: grouped && count > 1 ? Swift.min(barGap, breadth * 0.25) : 0)
    }

    /// The per-character estimate gutter: the longest tick label, capped to a share of the plot. The count is UTF-16 units, like the web.
    public static func valueGutter(labels: [String], width: Double) -> Double {
        var widest = gutterMin
        for label in labels { widest = Swift.max(widest, Double(label.utf16.count) * labelAdvance + labelPadding) }
        return Swift.min(widest, width * gutterShare)
    }

    public static func categoryGutter(width: Double) -> Double {
        Swift.min(categoryGutterMax, width * gutterShare)
    }

    public static func axesVisible(width: Double, height: Double, compact: Bool, axes: Bool) -> Bool {
        !compact && axes && width >= 160 && height >= 100
    }

    public static func plotFrame(width: Double, height: Double, axes: Bool, gutter: Double) -> WerewolfChartFrame {
        let top = axes ? axisTop : bareInset
        let bottom = Swift.max(top + 1, height - (axes ? axisBottom : bareInset))
        let left = axes ? gutter : bareInset
        let right = Swift.max(left + 1, width - (axes ? axisRight : bareInset))
        return WerewolfChartFrame(left: left, right: right, top: top, bottom: bottom)
    }

    public static func labelCapacity(length: Double, horizontal: Bool) -> Int {
        clampedInt(floor(length / (horizontal ? 20 : 80)), low: 2, high: 100_000)
    }

    public static func shownLabels(count: Int, capacity: Int) -> [Int] {
        if count <= 0 { return [] }
        let step = clampedInt(ceil(Double(count - 1) / Double(Swift.max(1, capacity - 1))), low: 1, high: Swift.max(1, count))
        return (0..<count).filter { index in index == count - 1 || (index % step == 0 && index <= count - 1 - step) }
    }

    public static func donutLayout(width: Double, height: Double) -> WerewolfChartDonutLayout {
        let diameter = Swift.max(32, Swift.min(Swift.min(220, height), width * 0.52))
        let radius = diameter / 2 - activeGrowth
        return WerewolfChartDonutLayout(diameter: diameter, radius: radius, inner: radius * 0.68)
    }

    public static func donutAngles(shares: [Double], radius: Double) -> [WerewolfChartAngle] {
        let pad = shares.filter { $0 > 0 }.count > 1 ? partGap / radius : 0
        var angle = 0.0
        var sectors: [WerewolfChartAngle] = []
        for (row, share) in shares.enumerated() {
            let start = angle
            angle += share / 100 * Double.pi * 2
            if share > 0 {
                let trim = angle - start > pad * 2
                sectors.append(WerewolfChartAngle(
                    row: row,
                    start: start,
                    end: angle,
                    drawStart: trim ? start + pad / 2 : start,
                    drawEnd: trim ? angle - pad / 2 : angle
                ))
            }
        }
        return sectors
    }

    public static func compositionSegments(shares: [Double], width: Double, inset: Double = 2) -> [WerewolfChartSegment] {
        let visible = shares.filter { $0 > 0 }.count
        let room = Swift.max(1, Swift.max(1, width - inset * 2) - partGap * Double(Swift.max(0, visible - 1)))
        var x = inset
        var segments: [WerewolfChartSegment] = []
        for (row, share) in shares.enumerated() where share > 0 {
            let segmentWidth = share / 100 * room
            segments.append(WerewolfChartSegment(row: row, x: x, width: segmentWidth))
            x += segmentWidth + partGap
        }
        return segments
    }

    // Dash tables of the web's seriesDash: a number list is a dash then a gap, repeated.
    private static let dashes: [[Double]?] = [
        nil,
        [7, 4],
        [2, 4],
        [10, 3, 2, 3],
        [12, 4],
        [3, 3, 9, 3],
        [1, 3],
        [8, 3, 1, 3, 1, 3],
    ]
    private static let comparisonDashes: [[Double]?] = [
        [5, 4],
        [6, 4],
        [2, 4],
        [10, 3, 2, 3],
        [12, 4],
        [3, 3, 9, 3],
        [1, 3],
        [8, 3, 1, 3, 1, 3],
    ]

    public static func seriesDash(index: Int, comparison: Bool = false, distinguish: Bool = false) -> [Double]? {
        if !comparison && !distinguish { return nil }
        let table = comparison ? comparisonDashes : dashes
        let wrapped = ((index % table.count) + table.count) % table.count
        return table[wrapped]
    }

    /// The row whose position is nearest to `position`; the first of two equally near rows wins, as on the web.
    public static func nearestIndex(_ positions: [Double], position: Double) -> Int {
        var best = 0
        for (index, value) in positions.enumerated() where abs(value - position) < abs(positions[best] - position) {
            best = index
        }
        return best
    }

    /// Stripes that cover a rectangle for one series, at the web's pattern angle and spacing: a stripe every `6 + 2 * index`,
    /// rotated 45 degrees (-45 for odd series), plus a thinner cross line from the fifth series.
    public static func patternLines(left: Double, top: Double, right: Double, bottom: Double, index: Int) -> [WerewolfChartPatternLine] {
        let size = 6.0 + Double(index) * 2.0
        let angle = (index % 2 == 1 ? -45.0 : 45.0) * Double.pi / 180
        let ux = cos(angle)
        let uy = sin(angle)
        let vx = -uy
        let vy = ux
        let corners = [(left, top), (right, top), (left, bottom), (right, bottom)]
        let along = corners.map { $0.0 * ux + $0.1 * uy }
        let across = corners.map { $0.0 * vx + $0.1 * vy }
        let uLow = along.min() ?? 0
        let uHigh = along.max() ?? 0
        let vLow = across.min() ?? 0
        let vHigh = across.max() ?? 0
        var lines: [WerewolfChartPatternLine] = []
        var k = ceil(uLow / size)
        while k * size <= uHigh {
            let u = k * size
            lines.append(WerewolfChartPatternLine(x1: u * ux + vLow * vx, y1: u * uy + vLow * vy, x2: u * ux + vHigh * vx, y2: u * uy + vHigh * vy, width: 2))
            k += 1
        }
        if index > 3 {
            let offset = 3.0 + Double(index)
            var j = ceil((vLow - offset) / size)
            while j * size + offset <= vHigh {
                let v = j * size + offset
                lines.append(WerewolfChartPatternLine(x1: uLow * ux + v * vx, y1: uLow * uy + v * vy, x2: uHigh * ux + v * vx, y2: uHigh * uy + v * vy, width: 1))
                j += 1
            }
        }
        return lines
    }
}
