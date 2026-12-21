// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

/// The ordered series roles, color-chart-1 to color-chart-8, pinned to tokens/chart-palette.json by a test.
public enum WerewolfChartPalette {
    public static let count = 8

    public static func fill(_ theme: WerewolfTokens, index: Int) -> Color {
        switch ((index % count) + count) % count {
        case 0: return theme.colorChart1
        case 1: return theme.colorChart2
        case 2: return theme.colorChart3
        case 3: return theme.colorChart4
        case 4: return theme.colorChart5
        case 5: return theme.colorChart6
        case 6: return theme.colorChart7
        default: return theme.colorChart8
        }
    }

    public static func soft(_ theme: WerewolfTokens, index: Int) -> Color {
        switch ((index % count) + count) % count {
        case 0: return theme.colorBackgroundChart1
        case 1: return theme.colorBackgroundChart2
        case 2: return theme.colorBackgroundChart3
        case 3: return theme.colorBackgroundChart4
        case 4: return theme.colorBackgroundChart5
        case 5: return theme.colorBackgroundChart6
        case 6: return theme.colorBackgroundChart7
        default: return theme.colorBackgroundChart8
        }
    }

    public static func strong(_ theme: WerewolfTokens, index: Int) -> Color {
        switch ((index % count) + count) % count {
        case 0: return theme.colorBackgroundChartStrong1
        case 1: return theme.colorBackgroundChartStrong2
        case 2: return theme.colorBackgroundChartStrong3
        case 3: return theme.colorBackgroundChartStrong4
        case 4: return theme.colorBackgroundChartStrong5
        case 5: return theme.colorBackgroundChartStrong6
        case 6: return theme.colorBackgroundChartStrong7
        default: return theme.colorBackgroundChartStrong8
        }
    }

    public static func marker(_ theme: WerewolfTokens) -> Color {
        theme.colorBorderChartMarker
    }
}
