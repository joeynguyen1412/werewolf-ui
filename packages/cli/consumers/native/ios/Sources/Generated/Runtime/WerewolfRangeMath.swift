// Werewolf native runtime. Hand-written, independent of the seed.
// Pure value math with no UI dependency, so a host build can run the shared vectors (Tests/RangeVectors).
import Foundation

/// The value math of a one-thumb range control, shared by the control, its accessibility actions and the tests.
public enum WerewolfRange {
    /// More ticks than this are not drawn under the track.
    public static let maxTicks = 21

    public static func clamp(_ value: Double, min lower: Double, max upper: Double) -> Double {
        guard upper > lower, !value.isNaN else { return lower }
        return Swift.min(Swift.max(value, lower), upper)
    }

    public static func fraction(_ value: Double, min lower: Double, max upper: Double) -> Double {
        guard upper > lower else { return 0 }
        return (clamp(value, min: lower, max: upper) - lower) / (upper - lower)
    }

    /// The nearest stop to `value`. Stops are the multiples of `step` counted from `min`, plus `max`, so the end of the range is always reachable. A step of zero or less leaves the value as it is.
    public static func snap(_ value: Double, min lower: Double, max upper: Double, step: Double) -> Double {
        let clamped = clamp(value, min: lower, max: upper)
        guard step > 0, upper > lower else { return clamped }
        let grid = clamp(tidy(lower + ((clamped - lower) / step).rounded() * step), min: lower, max: upper)
        return Swift.abs(upper - clamped) <= Swift.abs(grid - clamped) ? upper : grid
    }

    /// The value under a finger at `fraction` (0 to 1) of the travel. Snaps to `step` only when `snaps` is true.
    public static func value(at fraction: Double, min lower: Double, max upper: Double, step: Double, snaps: Bool) -> Double {
        let clamped = Swift.min(Swift.max(fraction, 0), 1)
        let raw = lower + clamped * (upper - lower)
        return snaps ? snap(raw, min: lower, max: upper, step: step) : clamp(raw, min: lower, max: upper)
    }

    /// One accessibility increment or decrement, `count` steps away. A stepped range moves between its stops; a continuous range moves by the step and keeps the value it has.
    public static func adjusted(_ value: Double, by count: Int, min lower: Double, max upper: Double, step: Double, snaps: Bool) -> Double {
        guard upper > lower else { return lower }
        let size = step > 0 ? step : (upper - lower) / 100
        guard snaps else { return clamp(value + Double(count) * size, min: lower, max: upper) }
        var next = clamp(value, min: lower, max: upper)
        for _ in 0..<Swift.abs(count) {
            next = count > 0
                ? nextStop(after: next, min: lower, max: upper, step: size)
                : previousStop(before: next, min: lower, max: upper, step: size)
        }
        return next
    }

    /// The tick values of a stepped range: the multiples of `step` and `max`. None when there are fewer than two or more than `maxTicks`.
    public static func tickValues(min lower: Double, max upper: Double, step: Double) -> [Double] {
        guard step > 0, upper > lower else { return [] }
        let span = ((upper - lower) / step + 0.000001).rounded(.down)
        guard span < Double(maxTicks) else { return [] }
        let steps = Int(span)
        let onGrid = tidy(lower + Double(steps) * step) >= upper - 0.000001
        let count = steps + (onGrid ? 1 : 2)
        guard count >= 2, count <= maxTicks else { return [] }
        return (0..<count).map { $0 == count - 1 ? upper : tidy(lower + Double($0) * step) }
    }

    /// The value as text: whole numbers without a decimal point, others to at most two decimals.
    public static func text(_ value: Double) -> String {
        let rounded = (value * 100).rounded() / 100
        if rounded == rounded.rounded() { return String(Int(rounded)) }
        var fixed = String(format: "%.2f", locale: posixLocale, rounded)
        while fixed.hasSuffix("0") { fixed.removeLast() }
        return fixed
    }

    private static let posixLocale = Locale(identifier: "en_US_POSIX")

    private static func nextStop(after value: Double, min lower: Double, max upper: Double, step: Double) -> Double {
        if value >= upper { return upper }
        let index = ((value - lower) / step + 0.000001).rounded(.down) + 1
        return clamp(tidy(lower + index * step), min: lower, max: upper)
    }

    private static func previousStop(before value: Double, min lower: Double, max upper: Double, step: Double) -> Double {
        if value <= lower { return lower }
        let index = ((value - lower) / step - 0.000001).rounded(.up) - 1
        return clamp(tidy(lower + index * step), min: lower, max: upper)
    }

    private static func tidy(_ value: Double) -> Double {
        (value * 1_000_000).rounded() / 1_000_000
    }
}

/// Reads a number typed in a field. Where the device writes decimals with a comma, the decimal pad types a comma, so
/// the locale's separator reads as the decimal point; the point itself is read too.
public enum WerewolfNumberText {
    public static func parse(_ text: String, decimalSeparator: String? = Locale.current.decimalSeparator) -> Double? {
        var trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines).replacingOccurrences(of: "\u{2212}", with: "-")
        if let separator = decimalSeparator, separator != "." {
            trimmed = trimmed.replacingOccurrences(of: separator, with: ".")
        }
        guard let value = Double(trimmed), value.isFinite else { return nil }
        return value
    }
}
