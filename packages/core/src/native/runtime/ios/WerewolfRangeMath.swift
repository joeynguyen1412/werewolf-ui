// Werewolf native runtime. Hand-written, independent of the seed.
// Pure value math with no UI dependency, so a host build can run the shared vectors (Tests/RangeVectors).
import Foundation

/// The value math of a one-thumb range control, shared by the control, its accessibility actions and the tests.
public enum WerewolfRange {
    /// More ticks than this are not drawn under the track.
    public static let maxTicks = 21

    public static func clamp(_ value: Double, min lower: Double, max upper: Double) -> Double {
        guard upper > lower else { return lower }
        return Swift.min(Swift.max(value, lower), upper)
    }

    public static func fraction(_ value: Double, min lower: Double, max upper: Double) -> Double {
        guard upper > lower else { return 0 }
        return (clamp(value, min: lower, max: upper) - lower) / (upper - lower)
    }

    /// The nearest multiple of `step` counted from `min`, kept inside the range. A step of zero or less leaves the value as it is.
    public static func snap(_ value: Double, min lower: Double, max upper: Double, step: Double) -> Double {
        let clamped = clamp(value, min: lower, max: upper)
        guard step > 0 else { return clamped }
        let count = ((clamped - lower) / step).rounded()
        return clamp(tidy(lower + count * step), min: lower, max: upper)
    }

    /// The value under a finger at `fraction` (0 to 1) of the travel. Snaps to `step` only when `snaps` is true.
    public static func value(at fraction: Double, min lower: Double, max upper: Double, step: Double, snaps: Bool) -> Double {
        let clamped = Swift.min(Swift.max(fraction, 0), 1)
        let raw = lower + clamped * (upper - lower)
        return snaps ? snap(raw, min: lower, max: upper, step: step) : clamp(raw, min: lower, max: upper)
    }

    /// One accessibility increment or decrement: `count` steps away, snapped.
    public static func adjusted(_ value: Double, by count: Int, min lower: Double, max upper: Double, step: Double) -> Double {
        let size = step > 0 ? step : (upper - lower) / 100
        return snap(value + Double(count) * size, min: lower, max: upper, step: size)
    }

    /// The tick values of a stepped range, or none when there are fewer than two or more than `maxTicks`.
    public static func tickValues(min lower: Double, max upper: Double, step: Double) -> [Double] {
        guard step > 0, upper > lower else { return [] }
        let count = Int(((upper - lower) / step + 0.000001).rounded(.down)) + 1
        guard count >= 2, count <= maxTicks else { return [] }
        return (0..<count).map { tidy(lower + Double($0) * step) }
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

    private static func tidy(_ value: Double) -> Double {
        (value * 1_000_000).rounded() / 1_000_000
    }
}
