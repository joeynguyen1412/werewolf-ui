// Werewolf native runtime. Hand-written, independent of the seed.
import Foundation

public enum WerewolfChartType {
    case line
    case area
    case bar
    case sparkline
    case composition
    case donut
}

public enum WerewolfChartStack {
    case none
    case normal
}

public enum WerewolfChartOrientation {
    case vertical
    case horizontal
}

public enum WerewolfChartLayout {
    case grouped
    case stacked
    case percentage
}

public enum WerewolfChartXScale {
    case category
    case linear
    case time
}

public enum WerewolfChartItemRole {
    case series
    case other
}

public struct WerewolfChartSeries: Equatable {
    public let id: String
    public let label: String
    public let comparison: Bool

    public init(id: String, label: String, comparison: Bool = false) {
        self.id = id
        self.label = label
        self.comparison = comparison
    }
}

public struct WerewolfChartRow {
    public let id: String
    public let label: String
    public let x: Double?
    public let values: [String: Double?]

    public init(id: String, label: String, x: Double? = nil, values: [String: Double?]) {
        self.id = id
        self.label = label
        self.x = x
        self.values = values
    }

    /// The value of one series, or nil when the row has none. A missing key and a null are the same thing.
    public func value(_ seriesID: String) -> Double? {
        values[seriesID] ?? nil
    }
}

public struct WerewolfChartItem: Equatable {
    public let id: String
    public let label: String
    public let value: Double
    public let role: WerewolfChartItemRole

    public init(id: String, label: String, value: Double, role: WerewolfChartItemRole = .series) {
        self.id = id
        self.label = label
        self.value = value
        self.role = role
    }
}

public enum WerewolfChartData {
    case rows([WerewolfChartRow], series: [WerewolfChartSeries])
    case parts([WerewolfChartItem])
}

public struct WerewolfChartLabels {
    public var empty: String
    public var missing: String
    public var unobserved: String
    public var invalid: String
    public var noSeries: String
    public var zeroTotal: String
    public var value: String
    public var total: String
    public var share: String
    public var point: String
    public var loading: String

    public init(strings: WerewolfStrings = WerewolfStrings.default) {
        self.empty = strings.chartEmpty
        self.missing = strings.chartMissing
        self.unobserved = strings.chartUnobserved
        self.invalid = strings.chartInvalid
        self.noSeries = strings.chartNoSeries
        self.zeroTotal = strings.chartZeroTotal
        self.value = strings.chartValue
        self.total = strings.chartTotal
        self.share = strings.chartShare
        self.point = strings.chartPoint
        self.loading = strings.chartLoading
    }
}

/// The state a chart is in before anything is drawn. Invalid data is a state, never a crash.
public enum WerewolfChartState: Equatable {
    case valid
    case empty
    case allHidden
    case zeroTotal
    case invalid(String)
}

public struct WerewolfChartReadoutEntry: Equatable {
    public let id: String
    public let label: String
    public let value: String
}

/// What the readout row shows for one inspected row, and what assistive technology speaks for it.
public struct WerewolfChartReadout: Equatable {
    public let title: String
    public let entries: [WerewolfChartReadoutEntry]

    public func spoken() -> String {
        entries.isEmpty ? title : title + ". " + entries.map { "\($0.label): \($0.value)" }.joined(separator: ". ")
    }
}

public enum WerewolfChartModel {
    public static let maxSeries = 8
    public static let patternThreshold = 4
    private static let percentMax = 100.0

    public static func defaultHeight(_ type: WerewolfChartType) -> Double {
        type == .sparkline ? 48 : 256
    }

    public static func emptyMessage(_ state: WerewolfChartState, labels: WerewolfChartLabels) -> String? {
        switch state {
        case .valid: return nil
        case .empty: return labels.empty
        case .allHidden: return labels.noSeries
        case .zeroTotal: return labels.zeroTotal
        case .invalid: return labels.invalid
        }
    }

    public static func isCartesian(_ type: WerewolfChartType) -> Bool {
        type == .line || type == .area || type == .bar || type == .sparkline
    }

    public static func state(
        type: WerewolfChartType,
        label: String,
        data: WerewolfChartData,
        height: Double? = nil,
        xScale: WerewolfChartXScale = .category,
        domain: WerewolfChartSpan? = nil,
        stack: WerewolfChartStack = .none,
        layout: WerewolfChartLayout = .grouped,
        hidden: Set<String> = []
    ) -> WerewolfChartState {
        if let message = validate(type: type, label: label, data: data, height: height, xScale: xScale, domain: domain, stack: stack, layout: layout) {
            return .invalid(message)
        }
        switch data {
        case let .rows(rows, series):
            if series.allSatisfy({ hidden.contains($0.id) }) { return .allHidden }
            let missing = rows.allSatisfy { row in series.allSatisfy { row.value($0.id) == nil } }
            return missing ? .empty : .valid
        case let .parts(items):
            if items.isEmpty { return .empty }
            let total = items.reduce(0.0) { $0 + $1.value }
            return total == 0 ? .zeroTotal : .valid
        }
    }

    public static func validate(
        type: WerewolfChartType,
        label: String,
        data: WerewolfChartData,
        height: Double? = nil,
        xScale: WerewolfChartXScale = .category,
        domain: WerewolfChartSpan? = nil,
        stack: WerewolfChartStack = .none,
        layout: WerewolfChartLayout = .grouped
    ) -> String? {
        if label.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { return "Provide a nonempty chart label." }
        if let height = height, !height.isFinite || height <= 0 { return "Chart height must be a positive finite number." }
        let cartesian = isCartesian(type)
        switch data {
        case let .rows(rows, series):
            if !cartesian { return "This chart type takes parts." }
            if let message = identities(rows.map { ($0.id, $0.label) }, name: "Rows") { return message }
            return validateRows(type: type, rows: rows, series: series, xScale: xScale, domain: domain, stack: stack, layout: layout)
        case let .parts(items):
            if cartesian { return "This chart type takes rows." }
            if let message = identities(items.map { ($0.id, $0.label) }, name: "Rows") { return message }
            return validateParts(items)
        }
    }

    private static func blank(_ text: String) -> Bool {
        text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    private static func identities(_ items: [(String, String)], name: String) -> String? {
        var ids = Set<String>()
        for (id, label) in items {
            if blank(id) { return "\(name) require nonempty ids." }
            if blank(label) { return "\(name) require nonempty labels." }
            if !ids.insert(id).inserted { return "\(name) require unique ids." }
        }
        return nil
    }

    private static func isStacked(_ type: WerewolfChartType, _ stack: WerewolfChartStack, _ layout: WerewolfChartLayout) -> Bool {
        (type == .area && stack == .normal) || (type == .bar && layout == .stacked)
    }

    private static func requiresNonnegative(_ type: WerewolfChartType, _ stack: WerewolfChartStack, _ layout: WerewolfChartLayout) -> Bool {
        (type == .area && stack == .normal) || (type == .bar && layout == .percentage)
    }

    private static func rowValues(_ series: [WerewolfChartSeries], _ row: WerewolfChartRow) -> [Double] {
        series.compactMap { row.value($0.id) }
    }

    private static func validateRows(
        type: WerewolfChartType,
        rows: [WerewolfChartRow],
        series: [WerewolfChartSeries],
        xScale: WerewolfChartXScale,
        domain: WerewolfChartSpan?,
        stack: WerewolfChartStack,
        layout: WerewolfChartLayout
    ) -> String? {
        if let message = identities(series.map { ($0.id, $0.label) }, name: "Series") { return message }
        if series.count > maxSeries { return "Use at most eight colored series." }
        if type == .sparkline && series.count != 1 { return "A sparkline requires exactly one series." }
        var previous = -Double.infinity
        for row in rows {
            for case let value? in row.values.values where !value.isFinite {
                return "Series values must be finite numbers or null."
            }
            if let x = row.x, !x.isFinite { return "Each x value must be finite." }
            if xScale != .category {
                guard let x = row.x, x.isFinite else { return "Numeric axes require a finite x value for every row." }
                if x <= previous { return "Numeric x values must be strictly ascending." }
                previous = x
            }
            let values = rowValues(series, row)
            if requiresNonnegative(type, stack, layout) && values.contains(where: { $0 < 0 }) { return "This layout requires nonnegative values." }
            if type == .bar && layout == .percentage && !values.reduce(0.0, +).isFinite { return "Percentage totals must be finite." }
        }
        return validateDomain(type: type, rows: rows, series: series, domain: domain, stack: stack, layout: layout)
    }

    private static func validateDomain(
        type: WerewolfChartType,
        rows: [WerewolfChartRow],
        series: [WerewolfChartSeries],
        domain: WerewolfChartSpan?,
        stack: WerewolfChartStack,
        layout: WerewolfChartLayout
    ) -> String? {
        var minimum = Double.infinity
        var maximum = -Double.infinity
        if type == .bar && layout == .percentage {
            minimum = 0
            maximum = percentMax
        } else {
            for row in rows {
                let values = rowValues(series, row)
                var bounds = values
                if isStacked(type, stack, layout) {
                    bounds = [values.filter { $0 < 0 }.reduce(0.0, +), values.filter { $0 >= 0 }.reduce(0.0, +)]
                }
                for value in bounds {
                    if value < minimum { minimum = value }
                    if value > maximum { maximum = value }
                }
            }
        }
        if (minimum != Double.infinity && !minimum.isFinite) || (maximum != -Double.infinity && !maximum.isFinite) {
            return "Stack totals must be finite."
        }
        guard let domain = domain else { return nil }
        if !domain.from.isFinite || !domain.to.isFinite || domain.from >= domain.to { return "The value domain must be a finite ascending pair." }
        if type == .bar && (domain.from > 0 || domain.to < 0) { return "A bar domain must include zero." }
        if domain.from > minimum || domain.to < maximum { return "The value domain must contain all values and stack totals." }
        return nil
    }

    private static func validateParts(_ items: [WerewolfChartItem]) -> String? {
        if items.contains(where: { !$0.value.isFinite }) { return "Item values must be finite numbers." }
        if items.contains(where: { $0.value < 0 }) { return "Item values must be nonnegative." }
        if items.filter({ $0.role != .other }).count > maxSeries { return "Use at most eight colored categories." }
        if !items.reduce(0.0, { $0 + $1.value }).isFinite { return "The item total must be finite." }
        return nil
    }

    /// The readout of one row: every visible series with its formatted value. A missing value reads as the missing label, never as zero.
    public static func readout(
        row: WerewolfChartRow,
        series: [WerewolfChartSeries],
        hidden: Set<String>,
        labels: WerewolfChartLabels,
        format: (Double, String) -> String
    ) -> WerewolfChartReadout {
        let entries = series.filter { !hidden.contains($0.id) }.map { item -> WerewolfChartReadoutEntry in
            if let value = row.value(item.id), value.isFinite {
                return WerewolfChartReadoutEntry(id: item.id, label: item.label, value: format(value, item.id))
            }
            return WerewolfChartReadoutEntry(id: item.id, label: item.label, value: labels.missing)
        }
        return WerewolfChartReadout(title: row.label, entries: entries)
    }

    /// One-line summary a screen reader speaks for the plot.
    public static func summary(label: String, type: WerewolfChartType, seriesCount: Int, rowCount: Int, strings: WerewolfStrings = WerewolfStrings.default) -> String {
        let form: String
        switch type {
        case .line: form = strings.chartTypeLine
        case .area: form = strings.chartTypeArea
        case .bar: form = strings.chartTypeBar
        case .sparkline: form = strings.chartTypeSparkline
        case .composition: form = strings.chartTypeComposition
        case .donut: form = strings.chartTypeDonut
        }
        let series = seriesCount == 1 ? strings.chartSeriesSingular : strings.format(strings.chartSeriesPlural, ["count": "\(seriesCount)"])
        let rows = rowCount == 1 ? strings.chartRowSingular : strings.format(strings.chartRowPlural, ["count": "\(rowCount)"])
        return "\(label), \(form), \(series), \(rows)"
    }
}
