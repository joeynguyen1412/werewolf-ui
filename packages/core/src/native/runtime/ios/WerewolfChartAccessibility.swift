// Werewolf native runtime. Hand-written, independent of the seed.
import Accessibility
import SwiftUI

/// The audio graph of a line chart: a categorical axis of the row labels, a numeric value axis, one continuous series per
/// visible series. VoiceOver then offers Audio Graph and Describe Chart. A missing value is left out of the series, never zero.
struct WerewolfChartDescriptor: AXChartDescriptorRepresentable {
    let title: String
    let summary: String
    let categories: [String]
    let series: [(name: String, values: [Double?])]
    let range: ClosedRange<Double>
    let format: (Double) -> String

    func makeChartDescriptor() -> AXChartDescriptor {
        let xAxis = AXCategoricalDataAxisDescriptor(title: title, categoryOrder: categories)
        let yAxis = AXNumericDataAxisDescriptor(title: title, range: range, gridlinePositions: [], valueDescriptionProvider: format)
        let descriptors = series.map { item -> AXDataSeriesDescriptor in
            var points: [AXDataPoint] = []
            for (index, category) in categories.enumerated() {
                if index < item.values.count, let value = item.values[index] {
                    points.append(AXDataPoint(x: category, y: value))
                }
            }
            return AXDataSeriesDescriptor(name: item.name, isContinuous: true, dataPoints: points)
        }
        return AXChartDescriptor(title: title, summary: summary, xAxis: xAxis, yAxis: yAxis, additionalAxes: [], series: descriptors)
    }

    func updateChartDescriptor(_ descriptor: AXChartDescriptor) {}
}

/// The plot is decorative geometry; its meaning is text. One accessibility element carries the label, the summary or the
/// inspected row, and swipe up and down step through the rows. Escape clears a pinned row.
struct WerewolfChartAccessibilityModifier: ViewModifier {
    let label: String
    let summary: String
    let readout: String?
    let rowCount: Int
    let descriptor: WerewolfChartDescriptor
    @Binding var inspected: Int?

    func body(content: Content) -> some View {
        content
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(label)
            .accessibilityValue(readout ?? summary)
            .accessibilityChartDescriptor(descriptor)
            .accessibilityAdjustableAction { direction in
                guard rowCount > 0 else { return }
                switch direction {
                case .increment: inspected = min(rowCount - 1, (inspected ?? -1) + 1)
                case .decrement: inspected = max(0, (inspected ?? 1) - 1)
                @unknown default: break
                }
            }
            .accessibilityAction(.escape) { inspected = nil }
    }
}
