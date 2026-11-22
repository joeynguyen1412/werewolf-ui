import SwiftUI
import UIKit

// The chart spike (docs/specs/2026-11-19-native-chart-design.md, answer 6): a line chart inside a vertical scroll, the readout
// and the accessibility element, and a patterned eight-series chart with its draw time and frame times. Remove it when the
// spike results are in.
private func spikeRows(count: Int, ids: [String]) -> [WerewolfChartRow] {
    (0..<count).map { row -> WerewolfChartRow in
        var values: [String: Double?] = [:]
        for (index, id) in ids.enumerated() {
            if (row + index * 5) % 23 == 7 {
                values[id] = .some(nil)
            } else {
                values[id] = 400 + 180 * sin(Double(row) * 0.31 + Double(index)) + Double(index) * 90
            }
        }
        return WerewolfChartRow(id: "row-\(row)", label: "Day \(row + 1)", values: values)
    }
}

/// Counts frames while it runs, so scrubbing can be judged by its slow frames and not only by a feeling.
final class SpikeFrameMeter: NSObject {
    private var link: CADisplayLink?
    private var last: CFTimeInterval = 0
    private(set) var frames = 0
    private(set) var slow = 0
    private(set) var longest: CFTimeInterval = 0

    func start() {
        guard link == nil else { return }
        let display = CADisplayLink(target: self, selector: #selector(tick(_:)))
        display.add(to: .main, forMode: .common)
        link = display
    }

    func stop() {
        link?.invalidate()
        link = nil
    }

    func reset() {
        frames = 0
        slow = 0
        longest = 0
        last = 0
    }

    @objc private func tick(_ display: CADisplayLink) {
        if last != 0 {
            let interval = display.timestamp - last
            frames += 1
            if interval > 0.020 { slow += 1 }
            if interval > longest { longest = interval }
        }
        last = display.timestamp
    }

    func summary() -> String {
        String(format: "frames %d, over 20 ms %d, longest %.1f ms", frames, slow, longest * 1000)
    }
}

public struct ChartSpike: View {
    public init() {}

    public var body: some View {
        WerewolfRoot { ChartSpikeBody() }
    }
}

private struct ChartSpikeBody: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var rtl = false
    @State private var haptics = true
    @State private var patterned = true
    @State private var smallInspected: Int?
    @State private var denseInspected: Int?
    @State private var report = ""
    private let small = spikeRows(count: 12, ids: ["views", "visits", "signups"])
    private let smallSeries = [
        WerewolfChartSeries(id: "views", label: "Views"),
        WerewolfChartSeries(id: "visits", label: "Visits"),
        WerewolfChartSeries(id: "signups", label: "Signups", comparison: true),
    ]
    private let dense = spikeRows(count: 60, ids: (1...8).map { "s\($0)" })
    private let denseSeries = (1...8).map { WerewolfChartSeries(id: "s\($0)", label: "Series \($0)") }
    @State private var stats = WerewolfPlotStats()
    @State private var meter = SpikeFrameMeter()
    private let timer = Timer.publish(every: 0.5, on: .main, in: .common).autoconnect()

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: theme.spacingMd) {
                Text("Chart spike: line form").foregroundColor(theme.colorTextPrimary)
                Text("Drag sideways on a chart to scrub; the readout stays on the last row after you lift. Start a vertical drag on a chart and the page must still scroll. Tap the pinned row, or anywhere off it, to move or close it.")
                    .font(.system(size: theme.fontSizeSm))
                    .foregroundColor(theme.colorTextSecondary)
                HStack(spacing: theme.spacingSm) {
                    toggle("Haptics \(haptics ? "on" : "off")") { haptics.toggle() }
                    toggle(rtl ? "Right to left" : "Left to right") { rtl.toggle() }
                    toggle("Patterns \(patterned ? "on" : "off")") { patterned.toggle() }
                }
                readout(small, smallSeries, smallInspected)
                WerewolfPlot(label: "Weekly activity", rows: small, series: smallSeries, inspected: $smallInspected, haptics: haptics)
                ForEach(0..<3, id: \.self) { index in
                    Text("Filler paragraph \(index + 1). It only makes the page tall enough to scroll, so a vertical drag that starts on a chart can be tried above and below it. Filler paragraph \(index + 1). It only makes the page tall enough to scroll.")
                        .font(.system(size: theme.fontSizeSm))
                        .foregroundColor(theme.colorTextSecondary)
                }
                Text("Eight series, 60 rows, \(patterned ? "patterned" : "plain") fills").foregroundColor(theme.colorTextPrimary)
                readout(dense, denseSeries, denseInspected)
                WerewolfPlot(label: "Eight series", rows: dense, series: denseSeries, inspected: $denseInspected, height: 320, haptics: haptics, patterned: patterned, stats: stats)
                Text(report)
                    .font(.system(size: theme.fontSizeSm))
                    .foregroundColor(theme.colorTextSecondary)
                toggle("Reset draw and frame numbers") {
                    stats.reset()
                    meter.reset()
                }
            }
            .padding(theme.spacingLg)
            .padding(.bottom, 96)
        }
        .background(theme.colorBackgroundPage)
        .environment(\.layoutDirection, rtl ? .rightToLeft : .leftToRight)
        .onAppear { meter.start() }
        .onDisappear { meter.stop() }
        .onReceive(timer) { _ in report = "\(stats.summary())\n\(meter.summary())" }
    }

    private func readout(_ rows: [WerewolfChartRow], _ series: [WerewolfChartSeries], _ inspected: Int?) -> some View {
        let text: String
        if let index = inspected, rows.indices.contains(index) {
            text = WerewolfChartModel.readout(row: rows[index], series: series, hidden: [], labels: WerewolfChartLabels()) { value, _ in
                WerewolfChartFormat.value(value)
            }.spoken()
        } else {
            text = " "
        }
        return Text(text)
            .font(.system(size: theme.fontSizeSm))
            .foregroundColor(theme.colorTextPrimary)
            .frame(maxWidth: .infinity, minHeight: 40, alignment: .topLeading)
    }

    private func toggle(_ title: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title)
                .font(.system(size: theme.fontSizeSm))
                .foregroundColor(theme.colorTextPrimary)
                .padding(.horizontal, theme.spacingMd)
                .padding(.vertical, theme.spacingSm)
                .overlay(RoundedRectangle(cornerRadius: theme.radiusInner).stroke(theme.colorBorderControl, lineWidth: 1))
        }
        .buttonStyle(.plain)
    }
}
