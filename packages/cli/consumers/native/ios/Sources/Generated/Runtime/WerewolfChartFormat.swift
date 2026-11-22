// Werewolf native runtime. Hand-written, independent of the seed.
import Foundation

public enum WerewolfChartFormat {
    /// A tick label in compact locale notation, such as 1.2M, so it never needs truncation.
    public static func compact(_ value: Double, locale: Locale = .current) -> String {
        value.formatted(.number.notation(.compactName).precision(.fractionLength(0...1)).locale(locale))
    }

    /// A full value in locale notation, used by the readout.
    public static func value(_ value: Double, locale: Locale = .current) -> String {
        value.formatted(.number.locale(locale))
    }
}
