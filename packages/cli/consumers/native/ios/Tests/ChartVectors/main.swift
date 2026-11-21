// Reads the vectors the web geometry wrote (packages/core/test/fixtures/chart-geometry.json) and the validation cases,
// so the Swift port is checked against the numbers a team sees in its web dashboard. Built and run by scripts/native-gate.mjs
// with the two pure runtime files (WerewolfChartModel.swift, WerewolfChartGeometry.swift); it needs no simulator.
import Foundation

var failures = 0
var checks = 0

func fail(_ message: String) {
    failures += 1
    print("FAIL: \(message)")
}

func loadJSON(_ name: String) -> [String: Any] {
    var url = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
    for _ in 0..<12 {
        let candidate = url.appendingPathComponent("packages/core/test/fixtures/\(name)")
        if FileManager.default.fileExists(atPath: candidate.path) {
            let data = try! Data(contentsOf: candidate)
            return try! JSONSerialization.jsonObject(with: data) as! [String: Any]
        }
        url = url.deletingLastPathComponent()
    }
    fatalError("\(name) not found above \(FileManager.default.currentDirectoryPath)")
}

func number(_ value: Any?) -> Double? {
    if value == nil || value is NSNull { return nil }
    return (value as? NSNumber)?.doubleValue
}

func numbers(_ value: Any?) -> [Double?] {
    (value as! [Any]).map { number($0) }
}

func integer(_ value: Any?) -> Int {
    (value as! NSNumber).intValue
}

func flag(_ value: Any?) -> Bool {
    (value as! NSNumber).boolValue
}

let vectors = loadJSON("chart-geometry.json")
let tolerance = number(vectors["tolerance"])!

func near(_ expected: Double?, _ actual: Double?, _ label: String) {
    checks += 1
    guard let expected = expected, let actual = actual else {
        if expected != nil || actual != nil { fail("\(label): expected \(String(describing: expected)), got \(String(describing: actual))") }
        return
    }
    if abs(expected - actual) > tolerance * max(1, abs(expected)) { fail("\(label): expected \(expected), got \(actual)") }
}

func nearAll(_ expected: [Double?], _ actual: [Double?], _ label: String) {
    if expected.count != actual.count {
        fail("\(label): expected \(expected.count) values, got \(actual.count)")
        return
    }
    for index in expected.indices { near(expected[index], actual[index], "\(label)[\(index)]") }
}

func same<T: Equatable>(_ expected: T, _ actual: T, _ label: String) {
    checks += 1
    if expected != actual { fail("\(label): expected \(expected), got \(actual)") }
}

func cases(_ section: String) -> [[String: Any]] {
    vectors[section] as! [[String: Any]]
}

func span(_ value: Any?) -> WerewolfChartSpan {
    let pair = numbers(value)
    return WerewolfChartSpan(from: pair[0]!, to: pair[1]!)
}

func points(_ value: Any?) -> [WerewolfChartPoint?] {
    (value as! [Any]).map { item -> WerewolfChartPoint? in
        if item is NSNull { return nil }
        let pair = numbers(item)
        return WerewolfChartPoint(x: pair[0]!, y: pair[1]!)
    }
}

func checkCommands(_ expected: Any?, _ actual: [WerewolfChartPathCommand], _ label: String) {
    let wanted = expected as! [[Any]]
    same(wanted.count, actual.count, "\(label) commands")
    if wanted.count != actual.count { return }
    for (index, command) in wanted.enumerated() {
        same(Character(command[0] as! String), actual[index].kind, "\(label)[\(index)] kind")
        nearAll(command.dropFirst().map { number($0) }, actual[index].values.map { Optional($0) }, "\(label)[\(index)]")
    }
}

let geometry = WerewolfChartGeometry.self

let constants = vectors["constants"] as! [String: Any]
let expectedConstants: [String: Double] = [
    "BAR_SHARE": geometry.barShare, "BAR_MAX": geometry.barMax, "STACK_MAX": geometry.stackMax, "BAR_GAP": geometry.barGap,
    "PART_GAP": geometry.partGap, "ACTIVE_GROWTH": geometry.activeGrowth, "AXIS_TOP": geometry.axisTop,
    "AXIS_BOTTOM": geometry.axisBottom, "AXIS_RIGHT": geometry.axisRight, "BARE_INSET": geometry.bareInset,
    "GUTTER_MIN": geometry.gutterMin, "GUTTER_SHARE": geometry.gutterShare, "CATEGORY_GUTTER_MAX": geometry.categoryGutterMax,
    "LABEL_ADVANCE": geometry.labelAdvance, "LABEL_PADDING": geometry.labelPadding,
]
same(constants.count, expectedConstants.count, "constant count")
for (name, value) in expectedConstants { same(number(constants[name]), Optional(value), "constant \(name)") }

for item in cases("scaleLinear") {
    near(number(item["result"]), geometry.scaleLinear(number(item["value"])!, domain: span(item["domain"]), range: span(item["range"])), "scaleLinear")
}

for item in cases("valueDomain") {
    let result = geometry.valueDomain(numbers(item["values"]), includeZero: flag(item["includeZero"]))
    let expected = numbers(item["result"])
    near(expected[0], result.from, "valueDomain from \(String(describing: item["values"]))")
    near(expected[1], result.to, "valueDomain to \(String(describing: item["values"]))")
}

for item in cases("normalizedShares") {
    nearAll(numbers(item["result"]), geometry.normalizedShares(numbers(item["values"])), "normalizedShares")
}

for item in cases("stackValues") {
    let expected = item["result"] as! [Any]
    let actual = geometry.stackValues(numbers(item["values"]))
    same(expected.count, actual.count, "stackValues count")
    if expected.count != actual.count { continue }
    for (index, value) in actual.enumerated() {
        if expected[index] is NSNull {
            same(true, value == nil, "stackValues null")
        } else {
            let wanted = expected[index] as! [String: Any]
            near(number(wanted["start"]), value?.start, "stack start")
            near(number(wanted["end"]), value?.end, "stack end")
        }
    }
}

for item in cases("lineSegments") {
    let expected = item["result"] as! [[Any]]
    let actual = geometry.lineSegments(points(item["points"]))
    same(expected.count, actual.count, "lineSegments count")
    if expected.count != actual.count { continue }
    for (index, segment) in actual.enumerated() {
        same(expected[index].count, segment.count, "segment length")
        if expected[index].count != segment.count { continue }
        for (at, point) in segment.enumerated() {
            let pair = numbers(expected[index][at])
            near(pair[0], point.x, "segment x")
            near(pair[1], point.y, "segment y")
        }
    }
}

for item in cases("smoothPath") {
    checkCommands(item["result"], geometry.smoothPath(points(item["points"]).compactMap { $0 }), "smoothPath")
}

for item in cases("chartTicks") {
    nearAll(numbers(item["result"]), geometry.chartTicks(span(item["domain"]), intervals: integer(item["intervals"])).map { Optional($0) }, "chartTicks \(String(describing: item["domain"]))")
}

for item in cases("niceDomain") {
    let result = geometry.niceDomain(span(item["domain"]), intervals: integer(item["intervals"]))
    let expected = numbers(item["result"])
    near(expected[0], result.from, "niceDomain from")
    near(expected[1], result.to, "niceDomain to")
}

for item in cases("tickIntervals") {
    same(integer(item["result"]), geometry.tickIntervals(length: number(item["length"])!, spacing: number(item["spacing"])!), "tickIntervals")
}

for item in cases("donutSector") {
    let sector = WerewolfChartDonutSector(
        cx: number(item["cx"])!, cy: number(item["cy"])!, inner: number(item["inner"])!,
        outer: number(item["outer"])!, start: number(item["start"])!, end: number(item["end"])!
    )
    checkCommands(item["result"], geometry.donutSector(sector), "donutSector")
}

for item in cases("barBand") {
    let band = geometry.barBand(step: number(item["step"])!, count: integer(item["count"]), grouped: flag(item["grouped"]))
    near(number(item["band"]), band, "band")
    let breadth = geometry.barBreadth(band: band, count: integer(item["count"]), grouped: flag(item["grouped"]))
    near(number(item["breadth"]), breadth.breadth, "breadth")
    near(number(item["gutter"]), breadth.gutter, "gutter")
}

for item in cases("valueGutter") {
    near(number(item["result"]), geometry.valueGutter(labels: item["labels"] as! [String], width: number(item["width"])!), "valueGutter")
}

for item in cases("plotFrame") {
    let visible = geometry.axesVisible(width: number(item["width"])!, height: number(item["height"])!, compact: flag(item["compact"]), axes: flag(item["axes"]))
    same(flag(item["visible"]), visible, "axesVisible")
    let frame = geometry.plotFrame(width: number(item["width"])!, height: number(item["height"])!, axes: visible, gutter: number(item["gutter"])!)
    let expected = item["result"] as! [String: Any]
    near(number(expected["left"]), frame.left, "left")
    near(number(expected["right"]), frame.right, "right")
    near(number(expected["top"]), frame.top, "top")
    near(number(expected["bottom"]), frame.bottom, "bottom")
}

for item in cases("labelThinning") {
    let capacity = geometry.labelCapacity(length: number(item["length"])!, horizontal: flag(item["horizontal"]))
    same(integer(item["capacity"]), capacity, "labelCapacity")
    let expected = (item["result"] as! [Any]).map { integer($0) }
    same(expected, geometry.shownLabels(count: integer(item["count"]), capacity: capacity), "shownLabels")
}

for item in cases("donutLayout") {
    let layout = geometry.donutLayout(width: number(item["width"])!, height: number(item["height"])!)
    let expected = item["result"] as! [String: Any]
    near(number(expected["diameter"]), layout.diameter, "diameter")
    near(number(expected["radius"]), layout.radius, "radius")
    near(number(expected["inner"]), layout.inner, "inner")
}

for item in cases("donutAngles") {
    let shares = numbers(item["shares"]).map { $0 ?? 0 }
    let actual = geometry.donutAngles(shares: shares, radius: number(item["radius"])!)
    let expected = item["result"] as! [[String: Any]]
    same(expected.count, actual.count, "donutAngles count")
    if expected.count != actual.count { continue }
    for (index, angle) in actual.enumerated() {
        same(integer(expected[index]["row"]), angle.row, "angle row")
        near(number(expected[index]["start"]), angle.start, "angle start")
        near(number(expected[index]["end"]), angle.end, "angle end")
        near(number(expected[index]["drawStart"]), angle.drawStart, "angle drawStart")
        near(number(expected[index]["drawEnd"]), angle.drawEnd, "angle drawEnd")
    }
}

for item in cases("compositionSegments") {
    let shares = numbers(item["shares"]).map { $0 ?? 0 }
    let actual = geometry.compositionSegments(shares: shares, width: number(item["width"])!)
    let expected = item["result"] as! [[String: Any]]
    same(expected.count, actual.count, "compositionSegments count")
    if expected.count != actual.count { continue }
    for (index, segment) in actual.enumerated() {
        same(integer(expected[index]["row"]), segment.row, "segment row")
        near(number(expected[index]["x"]), segment.x, "segment x")
        near(number(expected[index]["width"]), segment.width, "segment width")
    }
}

func revive(_ value: Any?) -> Double? {
    if let text = value as? String {
        if text == "NaN" { return Double.nan }
        if text == "Infinity" { return Double.infinity }
        if text == "-Infinity" { return -Double.infinity }
    }
    return number(value)
}

func chartData(_ type: String, _ chart: [String: Any]) -> WerewolfChartData {
    let data = chart["data"] as! [[String: Any]]
    if type == "composition" || type == "donut" {
        return .parts(data.map { item in
            WerewolfChartItem(
                id: item["id"] as! String,
                label: item["label"] as! String,
                value: revive(item["value"]) ?? 0,
                role: (item["role"] as? String) == "other" ? .other : .series
            )
        })
    }
    let rows = data.map { row -> WerewolfChartRow in
        let raw = row["values"] as! [String: Any]
        var values: [String: Double?] = [:]
        for (key, value) in raw { values[key] = .some(revive(value)) }
        return WerewolfChartRow(id: row["id"] as! String, label: row["label"] as! String, x: number(row["x"]), values: values)
    }
    let series = (chart["series"] as! [[String: Any]]).map { WerewolfChartSeries(id: $0["id"] as! String, label: $0["label"] as! String) }
    return .rows(rows, series: series)
}

let chartTypes: [String: WerewolfChartType] = [
    "line": .line, "area": .area, "bar": .bar, "sparkline": .sparkline, "composition": .composition, "donut": .donut,
]

let validation = loadJSON("chart-validation.json")
for item in validation["cases"] as! [[String: Any]] {
    let chart = item["chart"] as! [String: Any]
    let type = chart["type"] as! String
    let xScales: [String: WerewolfChartXScale] = ["category": .category, "linear": .linear, "time": .time]
    let layouts: [String: WerewolfChartLayout] = ["grouped": .grouped, "stacked": .stacked, "percentage": .percentage]
    let state = WerewolfChartModel.state(
        type: chartTypes[type]!,
        label: chart["label"] as! String,
        data: chartData(type, chart),
        height: chart["height"] == nil ? nil : revive(chart["height"]),
        xScale: xScales[(chart["xScale"] as? String) ?? "category"]!,
        domain: chart["domain"] == nil ? nil : span(chart["domain"]),
        stack: (chart["stack"] as? String) == "normal" ? .normal : .none,
        layout: layouts[(chart["layout"] as? String) ?? "grouped"]!,
        hidden: Set((item["hidden"] as! [Any]).map { $0 as! String })
    )
    let name: String
    switch state {
    case .valid: name = "valid"
    case .empty: name = "empty"
    case .allHidden: name = "allHidden"
    case .zeroTotal: name = "zeroTotal"
    case .invalid: name = "invalid"
    }
    same(item["expected"] as! String, name, item["name"] as! String)
}

same(1, geometry.nearestIndex([0, 10, 20], position: 12), "nearestIndex")
same(0, geometry.nearestIndex([0, 10], position: 5), "nearestIndex tie")
same(true, geometry.seriesDash(index: 0) == nil, "no dash")
same([7.0, 4.0], geometry.seriesDash(index: 1, distinguish: true) ?? [], "dash 1")
same([5.0, 4.0], geometry.seriesDash(index: 0, comparison: true) ?? [], "comparison dash")
same(true, geometry.seriesDash(index: 8, distinguish: true) == nil, "dash wraps")
let stripes = geometry.patternLines(left: 0, top: 0, right: 100, bottom: 60, index: 0)
same(true, !stripes.isEmpty && stripes.allSatisfy { $0.width == 2 }, "pattern stripes")
same(true, geometry.patternLines(left: 0, top: 0, right: 100, bottom: 60, index: 5).contains { $0.width == 1 }, "pattern cross line")

let readoutRow = WerewolfChartRow(id: "r", label: "Mon", values: ["a": 3.0, "b": nil])
let readoutSeries = [WerewolfChartSeries(id: "a", label: "Views"), WerewolfChartSeries(id: "b", label: "Visits"), WerewolfChartSeries(id: "c", label: "Hidden")]
let readout = WerewolfChartModel.readout(row: readoutRow, series: readoutSeries, hidden: ["c"], labels: WerewolfChartLabels()) { value, _ in "v\(Int(value))" }
same("Mon. Views: v3. Visits: Missing value", readout.spoken(), "readout")
same("Weekly, line chart, 3 series, 1 row", WerewolfChartModel.summary(label: "Weekly", type: .line, seriesCount: 3, rowCount: 1), "summary")

let mismatch = WerewolfChartModel.state(type: .donut, label: "Chart", data: .rows([], series: []))
if case .invalid = mismatch { checks += 1 } else { fail("rows for a donut are invalid, not a crash") }

print("chart vectors: \(checks) checks, \(failures) failures")
exit(failures == 0 ? 0 : 1)
