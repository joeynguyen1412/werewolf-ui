// Reads packages/core/test/fixtures/range-vectors.json, the same file the Kotlin test reads, so the Slider value math is
// checked on both platforms against one set of numbers. Built and run by scripts/native-gate.mjs with
// WerewolfRangeMath.swift, the pure value math; it needs no simulator.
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

let vectors = loadJSON("range-vectors.json")
let tolerance = vectors["tolerance"] as! Double

func double(_ value: Any?) -> Double { (value as! NSNumber).doubleValue }

func close(_ expected: Double, _ actual: Double, _ label: String) {
    checks += 1
    if abs(expected - actual) > tolerance { fail("\(label): expected \(expected), got \(actual)") }
}

for item in vectors["snap"] as! [[String: Any]] {
    close(double(item["expected"]), WerewolfRange.snap(double(item["value"]), min: double(item["min"]), max: double(item["max"]), step: double(item["step"])), "snap \(item)")
}
for item in vectors["fraction"] as! [[String: Any]] {
    close(double(item["expected"]), WerewolfRange.fraction(double(item["value"]), min: double(item["min"]), max: double(item["max"])), "fraction \(item)")
}
for item in vectors["valueAt"] as! [[String: Any]] {
    close(double(item["expected"]), WerewolfRange.value(at: double(item["fraction"]), min: double(item["min"]), max: double(item["max"]), step: double(item["step"]), snaps: (item["snaps"] as! NSNumber).boolValue), "valueAt \(item)")
}
for item in vectors["adjusted"] as! [[String: Any]] {
    close(double(item["expected"]), WerewolfRange.adjusted(double(item["value"]), by: (item["count"] as! NSNumber).intValue, min: double(item["min"]), max: double(item["max"]), step: double(item["step"])), "adjusted \(item)")
}
for item in vectors["tickValues"] as! [[String: Any]] {
    let expected = (item["expected"] as! [Any]).map(double)
    let actual = WerewolfRange.tickValues(min: double(item["min"]), max: double(item["max"]), step: double(item["step"]))
    checks += 1
    if expected.count != actual.count { fail("tickValues \(item): expected \(expected.count) ticks, got \(actual.count)"); continue }
    for index in expected.indices { close(expected[index], actual[index], "tick \(index) of \(item)") }
}
for item in vectors["text"] as! [[String: Any]] {
    checks += 1
    let actual = WerewolfRange.text(double(item["value"]))
    if actual != (item["expected"] as! String) { fail("text \(item): got \(actual)") }
}

if failures > 0 {
    print("range vectors: \(failures) of \(checks) checks failed")
    exit(1)
}
print("range vectors: \(checks) checks passed")
