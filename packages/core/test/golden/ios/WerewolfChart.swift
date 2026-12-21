// Generated file, must not be edited by hand. Source: components/chart.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public struct WerewolfChart: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfStrings) private var strings
    private var motion = WerewolfMotion()
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.accessibilityDifferentiateWithoutColor) private var differentiateWithoutColor
    private let type: WerewolfChartType
    private let label: String
    private let data: WerewolfChartData
    private let description: String?
    private let height: CGFloat?
    private let legend: Bool?
    private let interactive: Bool?
    private let pending: Bool
    private let haptics: Bool
    private let hiddenSeries: [String]?
    private let defaultHiddenSeries: [String]
    private let onHiddenSeriesChange: (([String]) -> Void)?
    private let labels: WerewolfChartLabels?
    private let locale: Locale
    private let formatValue: ((Double, String) -> String)?
    private let xScale: WerewolfChartXScale
    private let formatX: ((Double) -> String)?
    private let domain: WerewolfChartSpan?
    private let axes: Bool
    private let grid: Bool?
    private let stack: WerewolfChartStack
    private let orientation: WerewolfChartOrientation
    private let layout: WerewolfChartLayout
    @State private var internalHidden: [String]
    @State private var inspected: Int? = nil

    public init(
        type: WerewolfChartType,
        label: String,
        data: WerewolfChartData,
        description: String? = nil,
        height: CGFloat? = nil,
        legend: Bool? = nil,
        interactive: Bool? = nil,
        pending: Bool = false,
        haptics: Bool = true,
        hiddenSeries: [String]? = nil,
        defaultHiddenSeries: [String] = [],
        onHiddenSeriesChange: (([String]) -> Void)? = nil,
        labels: WerewolfChartLabels? = nil,
        locale: Locale = .current,
        formatValue: ((Double, String) -> String)? = nil,
        xScale: WerewolfChartXScale = .category,
        formatX: ((Double) -> String)? = nil,
        domain: WerewolfChartSpan? = nil,
        axes: Bool = true,
        grid: Bool? = nil,
        stack: WerewolfChartStack = .none,
        orientation: WerewolfChartOrientation = .vertical,
        layout: WerewolfChartLayout = .grouped
    ) {
        self.type = type
        self.label = label
        self.data = data
        self.description = description
        self.height = height
        self.legend = legend
        self.interactive = interactive
        self.pending = pending
        self.haptics = haptics
        self.hiddenSeries = hiddenSeries
        self.defaultHiddenSeries = defaultHiddenSeries
        self.onHiddenSeriesChange = onHiddenSeriesChange
        self.labels = labels
        self.locale = locale
        self.formatValue = formatValue
        self.xScale = xScale
        self.formatX = formatX
        self.domain = domain
        self.axes = axes
        self.grid = grid
        self.stack = stack
        self.orientation = orientation
        self.layout = layout
        self._internalHidden = State(initialValue: defaultHiddenSeries)
    }

    private var currentHidden: [String] { hiddenSeries ?? internalHidden }
    private var hiddenSet: Set<String> { Set(currentHidden) }
    private var resolvedHeight: CGFloat { height ?? CGFloat(WerewolfChartModel.defaultHeight(type)) }
    private var resolvedInteractive: Bool { interactive ?? (type != .sparkline) }
    private var resolvedGrid: Bool { grid ?? axes }
    private var resolvedLegend: Bool {
        if let legend { return legend }
        if type == .sparkline { return false }
        if type == .bar, case let .rows(_, series) = data, series.count <= 1 { return false }
        return true
    }

    private func toggleSeries(_ id: String) {
        var next = currentHidden
        if let index = next.firstIndex(of: id) { next.remove(at: index) } else { next.append(id) }
        if hiddenSeries == nil { internalHidden = next }
        onHiddenSeriesChange?(next)
    }

    private var style: WerewolfChartStyle {
        _ = t.fontFamilySans
        return WerewolfChartStyle.resolve(
            theme: t,
            rootFontSize: t.fontSizeSm,
            rootColor: t.colorTextPrimary,
            rootGap: t.spacingMd,
            plotPendingOpacity: t.opacityPending
        )
    }

    private var resolvedLabels: WerewolfChartLabels { labels ?? WerewolfChartLabels(strings: strings) }

    private var currentReadout: WerewolfChartReadout? {
        if case let .rows(rows, series) = data {
            guard let index = inspected, rows.indices.contains(index) else { return nil }
            return WerewolfChartModel.readout(row: rows[index], series: series, hidden: hiddenSet, labels: resolvedLabels) { value, id in
                WerewolfChartFormatting.formatNumber(value, id: id, formatValue: formatValue, locale: locale)
            }
        }
        if case let .parts(items) = data {
            return WerewolfChartFormatting.partReadout(items: items, inspected: inspected, labels: resolvedLabels, locale: locale, formatValue: formatValue)
        }
        return nil
    }

    public var body: some View {
        // werewolf:state=default
        let s = style
        let state = WerewolfChartModel.state(type: type, label: label, data: data, height: Double(resolvedHeight), xScale: xScale, domain: domain, stack: stack, layout: layout, hidden: hiddenSet)
        VStack(alignment: .leading, spacing: s.rootGap) {
            if type != .sparkline {
                VStack(alignment: .leading, spacing: s.legendItemGap) {
                    if let readout = currentReadout {
                        Text(readout.title)
                            .werewolfFont(.sans, size: s.readoutLabelFontSize, weight: .regular)
                            .foregroundStyle(s.readoutLabelColor)
                            .lineLimit(dynamicTypeSize.isAccessibilitySize ? nil : 1)
                        WerewolfFlowLayout(spacing: s.legendGap, verticalSpacing: s.legendItemGap) {
                            ForEach(readout.entries, id: \.id) { entry in
                                Text("\(entry.label): \(entry.value)")
                                    .werewolfFont(.mono, size: s.readoutValueFontSize, weight: .medium)
                                    .monospacedDigit()
                                    .foregroundStyle(s.readoutValueColor)
                                    .fixedSize(horizontal: false, vertical: true)
                            }
                        }
                    }
                    else {
                        Text(" ")
                            .werewolfFont(.sans, size: s.readoutLabelFontSize, weight: .regular)
                            .accessibilityHidden(true)
                        Text(" ")
                            .werewolfFont(.mono, size: s.readoutValueFontSize, weight: .medium)
                            .accessibilityHidden(true)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .animation(motion.animation(s.readoutEasing, duration: s.readoutDuration), value: inspected)
            }
            Group {
                if case let .invalid(detail) = state {
                    Text("\(resolvedLabels.invalid): \(detail)").werewolfFont(.sans, size: s.rootFontSize, weight: .regular).foregroundStyle(s.invalidColor).fixedSize(horizontal: false, vertical: true).frame(maxWidth: .infinity, minHeight: resolvedHeight)
                }
                else if let message = WerewolfChartModel.emptyMessage(state, labels: resolvedLabels) {
                    Text(message).werewolfFont(.sans, size: s.rootFontSize, weight: .regular).foregroundStyle(s.plotAxisColor).fixedSize(horizontal: false, vertical: true).frame(maxWidth: .infinity, minHeight: resolvedHeight)
                }
                else {
                    WerewolfChartPlotView(type: type, label: label, data: data, hidden: hiddenSet, height: resolvedHeight, interactive: resolvedInteractive, haptics: haptics, pending: pending, locale: locale, labels: resolvedLabels, formatValue: formatValue, xScale: xScale, formatX: formatX, domain: domain, axes: axes, grid: resolvedGrid, stack: stack, orientation: orientation, layout: layout, style: s, inspected: $inspected)
                }
            }
            .opacity(pending ? s.plotPendingOpacity : 1)
            .animation(motion.animation(s.pendingEasing, duration: s.pendingDuration), value: pending)
            if resolvedLegend {
                if case let .rows(_, series) = data {
                    let distinguish = series.count > WerewolfChartModel.patternThreshold || differentiateWithoutColor
                    if dynamicTypeSize.isAccessibilitySize {
                        VStack(alignment: .leading, spacing: s.legendGap) {
                            ForEach(Array(series.enumerated()), id: \.element.id) { index, item in
                                WerewolfChartLegendItem(type: type, label: item.label, paletteIndex: index, comparison: item.comparison, distinguish: distinguish, hidden: hiddenSet.contains(item.id), style: s, onToggle: { toggleSeries(item.id) })
                            }
                        }
                    }
                    else {
                        WerewolfFlowLayout(spacing: s.legendGap) {
                            ForEach(Array(series.enumerated()), id: \.element.id) { index, item in
                                WerewolfChartLegendItem(type: type, label: item.label, paletteIndex: index, comparison: item.comparison, distinguish: distinguish, hidden: hiddenSet.contains(item.id), style: s, onToggle: { toggleSeries(item.id) })
                            }
                        }
                    }
                }
            }
            if case let .parts(items) = data {
                let coloredCount = items.filter { $0.role != .other }.count
                let distinguish = coloredCount > WerewolfChartModel.patternThreshold || differentiateWithoutColor
                let shares = WerewolfChartGeometry.normalizedShares(items.map { $0.value })
                VStack(alignment: .leading, spacing: s.legendGap) {
                    ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
                        let pIndex = item.role == .other ? -1 : items.prefix(index).filter { $0.role != .other }.count
                        let valueStr = WerewolfChartFormatting.formatNumber(item.value, id: item.id, formatValue: formatValue, locale: locale)
                        let shareStr = WerewolfChartFormatting.formatPercent((shares[index] ?? 0) / 100.0, locale: locale)
                        WerewolfChartLegendItem(type: type, label: item.label, valueText: valueStr, shareText: shareStr, paletteIndex: max(0, pIndex), distinguish: distinguish, isOther: item.role == .other, style: s)
                    }
                }
            }
        }
        .foregroundStyle(s.rootColor)
    }
}
