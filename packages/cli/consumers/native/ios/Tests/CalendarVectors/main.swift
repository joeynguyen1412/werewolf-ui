// Reads packages/core/test/fixtures/calendar-vectors.json, the same file the Kotlin test reads, so WerewolfCalendarMath
// is checked on both platforms against one set of vectors. Built and run by scripts/native-gate.mjs.
import Foundation

var failures = 0
var checks = 0

func fail(_ message: String) {
    failures += 1
    print("FAIL: \(message)")
}

func check(_ condition: Bool, _ label: String) {
    checks += 1
    if !condition { fail(label) }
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

let vectors = loadJSON("calendar-vectors.json")

for item in vectors["isLeapYear"] as! [[String: Any]] {
    let year = (item["year"] as! NSNumber).intValue
    let expected = (item["expected"] as! NSNumber).boolValue
    check(WerewolfCalendarMath.isLeapYear(year) == expected, "isLeapYear \(year)")
}

for item in vectors["daysInMonth"] as! [[String: Any]] {
    let year = (item["year"] as! NSNumber).intValue
    let month = (item["month"] as! NSNumber).intValue
    let expected = (item["expected"] as! NSNumber).intValue
    check(WerewolfCalendarMath.daysInMonth(year: year, month: month) == expected, "daysInMonth \(year)-\(month)")
}

for item in vectors["weekdayOf"] as! [[String: Any]] {
    let year = (item["year"] as! NSNumber).intValue
    let month = (item["month"] as! NSNumber).intValue
    let day = (item["day"] as! NSNumber).intValue
    let expected = (item["expected"] as! NSNumber).intValue
    check(WerewolfCalendarMath.weekdayOf(year: year, month: month, day: day) == expected, "weekdayOf \(year)-\(month)-\(day)")
}

for item in vectors["monthGridDays"] as! [[String: Any]] {
    let year = (item["year"] as! NSNumber).intValue
    let month = (item["month"] as! NSNumber).intValue
    let weekStartsOn = (item["weekStartsOn"] as! NSNumber).intValue
    let cells = WerewolfCalendarMath.monthGridDays(year: year, month: month, weekStartsOn: weekStartsOn)
    check(cells.count == (item["expectedCount"] as! NSNumber).intValue, "monthGridDays count \(year)-\(month)")
    check(cells.first?.iso == (item["expectedFirst"] as! String), "monthGridDays first \(year)-\(month)")
    check(cells.first?.inMonth == (item["expectedFirstInMonth"] as! NSNumber).boolValue, "monthGridDays first inMonth")
    check(cells.last?.iso == (item["expectedLast"] as! String), "monthGridDays last \(year)-\(month)")
    check(cells.last?.inMonth == (item["expectedLastInMonth"] as! NSNumber).boolValue, "monthGridDays last inMonth")
}

for item in vectors["shiftMonth"] as! [[String: Any]] {
    let year = (item["year"] as! NSNumber).intValue
    let month = (item["month"] as! NSNumber).intValue
    let delta = (item["delta"] as! NSNumber).intValue
    let next = WerewolfCalendarMath.shiftMonth(year: year, month: month, delta: delta)
    check(next.year == (item["expectedYear"] as! NSNumber).intValue && next.month == (item["expectedMonth"] as! NSNumber).intValue, "shiftMonth \(item)")
}

for item in vectors["canNavigateMonth"] as! [[String: Any]] {
    let year = (item["year"] as! NSNumber).intValue
    let month = (item["month"] as! NSNumber).intValue
    let delta = (item["delta"] as! NSNumber).intValue
    let minDate = item["minDate"] as? String
    let maxDate = item["maxDate"] as? String
    let expected = (item["expected"] as! NSNumber).boolValue
    check(WerewolfCalendarMath.canNavigateMonth(year: year, month: month, delta: delta, minDate: minDate, maxDate: maxDate) == expected, "canNavigateMonth \(item)")
}

for item in vectors["isDateDisabled"] as! [[String: Any]] {
    let iso = item["iso"] as! String
    let minDate = item["minDate"] as? String
    let maxDate = item["maxDate"] as? String
    let disabled = (item["disabled"] as! NSNumber).boolValue
    let expected = (item["expected"] as! NSNumber).boolValue
    check(WerewolfCalendarMath.isDateDisabled(iso, minDate: minDate, maxDate: maxDate, disabled: disabled) == expected, "isDateDisabled \(item)")
}

for item in vectors["selectRange"] as! [[String: Any]] {
    let currentFrom = item["currentFrom"] as? String
    let currentTo = item["currentTo"] as? String
    let current = currentFrom.map { WerewolfDateRange(from: $0, to: currentTo) }
    let tapped = item["tapped"] as! String
    let minDate = item["minDate"] as? String
    let maxDate = item["maxDate"] as? String
    let disabled = (item["disabled"] as! NSNumber).boolValue
    let expectedFrom = item["expectedFrom"] as? String
    let expectedTo = item["expectedTo"] as? String
    let actual = WerewolfCalendarMath.selectRange(current: current, tapped: tapped, minDate: minDate, maxDate: maxDate, disabled: disabled)
    check(actual?.from == expectedFrom && actual?.to == expectedTo, "selectRange \(item)")
}

if failures > 0 {
    print("calendar vectors: \(failures) of \(checks) checks failed")
    exit(1)
}
print("calendar vectors: \(checks) checks passed")
