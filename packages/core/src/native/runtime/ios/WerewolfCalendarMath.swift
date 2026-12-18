// Werewolf native runtime. Hand-written, independent of the seed.
// Pure integer Gregorian date math with no UI dependency, so a host build can run the shared vectors (Tests/CalendarVectors).
import Foundation

/// Remembers that a caller has passed a value, so a later nil reads as "cleared" and not as "uncontrolled".
/// A reference held in @State: setting it never re-renders, and it is read in the same pass that sets it.
public final class WerewolfControlLatch {
    public private(set) var controlled = false

    public init() {}

    public func see(_ present: Bool) -> Bool {
        if present { controlled = true }
        return controlled
    }
}

public struct WerewolfDateRange: Equatable, Hashable {
    public var from: String
    public var to: String?

    public init(from: String, to: String? = nil) {
        self.from = from
        self.to = to
    }
}

public enum WerewolfDatePickerValue: Equatable, Hashable {
    case single(String)
    case range(from: String, to: String?)

    public var rangeValue: WerewolfDateRange? {
        switch self {
        case .single:
            return nil
        case let .range(from, to):
            return WerewolfDateRange(from: from, to: to)
        }
    }

    public var singleValue: String? {
        switch self {
        case let .single(date):
            return date
        case .range:
            return nil
        }
    }
}

public struct WerewolfCalendarDay: Equatable, Hashable {
    public let iso: String
    public let year: Int
    public let month: Int
    public let day: Int
    public let inMonth: Bool
}

public struct WerewolfYearMonth: Equatable, Hashable {
    public let year: Int
    public let month: Int
}

/// Pure integer Gregorian calendar math shared by Calendar, DatePicker and the cross-platform vector tests.
public enum WerewolfCalendarMath {
    public static func isLeapYear(_ year: Int) -> Bool {
        year % 4 == 0 && (year % 100 != 0 || year % 400 == 0)
    }

    public static func daysInMonth(year: Int, month: Int) -> Int {
        switch month {
        case 2:
            return isLeapYear(year) ? 29 : 28
        case 4, 6, 9, 11:
            return 30
        case 1, 3, 5, 7, 8, 10, 12:
            return 31
        default:
            return 0
        }
    }

    public static func parseIsoDate(_ iso: String) -> (year: Int, month: Int, day: Int)? {
        let bytes = Array(iso.utf8)
        guard bytes.count == 10, bytes[4] == 45, bytes[7] == 45 else { return nil }
        func digits(_ range: Range<Int>) -> Int? {
            var value = 0
            for index in range {
                let b = bytes[index]
                guard b >= 48, b <= 57 else { return nil }
                value = value * 10 + Int(b - 48)
            }
            return value
        }
        guard let year = digits(0..<4), let month = digits(5..<7), let day = digits(8..<10) else { return nil }
        let maxDay = daysInMonth(year: year, month: month)
        guard month >= 1, month <= 12, day >= 1, day <= maxDay else { return nil }
        return (year, month, day)
    }

    public static func formatIsoDate(year: Int, month: Int, day: Int) -> String {
        let y = String(format: "%04d", year)
        let m = String(format: "%02d", month)
        let d = String(format: "%02d", day)
        return "\(y)-\(m)-\(d)"
    }

    /// Day of week using Sakamoto's algorithm: 0 = Sunday ... 6 = Saturday.
    public static func weekdayOf(year: Int, month: Int, day: Int) -> Int {
        let offsets = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4]
        let y = month < 3 ? year - 1 : year
        return (y + y / 4 - y / 100 + y / 400 + offsets[month - 1] + day) % 7
    }

    public static func shiftMonth(year: Int, month: Int, delta: Int) -> WerewolfYearMonth {
        let total = year * 12 + (month - 1) + delta
        let nextYear = total >= 0 ? total / 12 : (total - 11) / 12
        let nextMonth = ((total % 12) + 12) % 12 + 1
        return WerewolfYearMonth(year: nextYear, month: nextMonth)
    }

    public static func monthGridDays(year: Int, month: Int, weekStartsOn: Int) -> [WerewolfCalendarDay] {
        let firstWeekday = weekdayOf(year: year, month: month, day: 1)
        let start = weekStartsOn == 1 ? 1 : 0
        let leadingCount = (firstWeekday - start + 7) % 7
        let currentDays = daysInMonth(year: year, month: month)
        let totalCells = ((leadingCount + currentDays + 6) / 7) * 7
        let prev = shiftMonth(year: year, month: month, delta: -1)
        let prevDays = daysInMonth(year: prev.year, month: prev.month)
        let next = shiftMonth(year: year, month: month, delta: 1)

        var cells: [WerewolfCalendarDay] = []
        cells.reserveCapacity(totalCells)
        for index in 0..<totalCells {
            if index < leadingCount {
                let day = prevDays - leadingCount + index + 1
                cells.append(WerewolfCalendarDay(
                    iso: formatIsoDate(year: prev.year, month: prev.month, day: day),
                    year: prev.year,
                    month: prev.month,
                    day: day,
                    inMonth: false
                ))
            } else if index < leadingCount + currentDays {
                let day = index - leadingCount + 1
                cells.append(WerewolfCalendarDay(
                    iso: formatIsoDate(year: year, month: month, day: day),
                    year: year,
                    month: month,
                    day: day,
                    inMonth: true
                ))
            } else {
                let day = index - leadingCount - currentDays + 1
                cells.append(WerewolfCalendarDay(
                    iso: formatIsoDate(year: next.year, month: next.month, day: day),
                    year: next.year,
                    month: next.month,
                    day: day,
                    inMonth: false
                ))
            }
        }
        return cells
    }

    public static func isDateDisabled(_ iso: String, minDate: String?, maxDate: String?, disabled: Bool) -> Bool {
        if disabled { return true }
        if let minDate, parseIsoDate(minDate) != nil, iso < minDate { return true }
        if let maxDate, parseIsoDate(maxDate) != nil, iso > maxDate { return true }
        return false
    }

    public static func canNavigateMonth(year: Int, month: Int, delta: Int, minDate: String?, maxDate: String?) -> Bool {
        let target = shiftMonth(year: year, month: month, delta: delta)
        let first = formatIsoDate(year: target.year, month: target.month, day: 1)
        let last = formatIsoDate(year: target.year, month: target.month, day: daysInMonth(year: target.year, month: target.month))
        if let minDate, parseIsoDate(minDate) != nil, last < minDate { return false }
        if let maxDate, parseIsoDate(maxDate) != nil, first > maxDate { return false }
        return true
    }

    public static func clampMonth(year: Int, month: Int, minDate: String?, maxDate: String?) -> WerewolfYearMonth {
        var y = year
        var m = month
        if let minDate, let minParts = parseIsoDate(minDate) {
            if y < minParts.year || (y == minParts.year && m < minParts.month) {
                y = minParts.year
                m = minParts.month
            }
        }
        if let maxDate, let maxParts = parseIsoDate(maxDate) {
            if y > maxParts.year || (y == maxParts.year && m > maxParts.month) {
                y = maxParts.year
                m = maxParts.month
            }
        }
        return WerewolfYearMonth(year: y, month: m)
    }

    public static func initialMonth(value: WerewolfDatePickerValue?, todayIso: String, minDate: String?, maxDate: String?) -> WerewolfYearMonth {
        if let value {
            let anchor: String
            switch value {
            case let .single(date):
                anchor = date
            case let .range(from, _):
                anchor = from
            }
            if let parts = parseIsoDate(anchor) {
                return clampMonth(year: parts.year, month: parts.month, minDate: minDate, maxDate: maxDate)
            }
        }
        if let todayParts = parseIsoDate(todayIso) {
            return clampMonth(year: todayParts.year, month: todayParts.month, minDate: minDate, maxDate: maxDate)
        }
        return WerewolfYearMonth(year: 2026, month: 1)
    }

    public static func selectSingle(current: String?, tapped: String, minDate: String?, maxDate: String?, disabled: Bool) -> String? {
        if isDateDisabled(tapped, minDate: minDate, maxDate: maxDate, disabled: disabled) {
            return current
        }
        return tapped
    }

    public static func selectRange(current: WerewolfDateRange?, tapped: String, minDate: String?, maxDate: String?, disabled: Bool) -> WerewolfDateRange? {
        if isDateDisabled(tapped, minDate: minDate, maxDate: maxDate, disabled: disabled) {
            return current
        }
        guard let current, current.to == nil else {
            if let current, current.from == tapped && current.to == tapped {
                return nil
            }
            return WerewolfDateRange(from: tapped, to: nil)
        }
        if tapped < current.from {
            return WerewolfDateRange(from: tapped, to: current.from)
        }
        return WerewolfDateRange(from: current.from, to: tapped)
    }

    public static func todayIsoDate(calendar: Calendar = .current) -> String {
        // The grid is Gregorian, so read today in Gregorian too: a Buddhist or Japanese user calendar gives another year.
        var gregorian = Calendar(identifier: .gregorian)
        gregorian.timeZone = calendar.timeZone
        let comps = gregorian.dateComponents([.year, .month, .day], from: Date())
        return formatIsoDate(year: comps.year ?? 2026, month: comps.month ?? 1, day: comps.day ?? 1)
    }

    public static func defaultWeekStartsOn(calendar: Calendar = .current) -> Int {
        calendar.firstWeekday == 2 ? 1 : 0
    }

    public static func monthYearTitle(year: Int, month: Int, locale: Locale = .current) -> String {
        var cal = Calendar(identifier: .gregorian)
        cal.locale = locale
        guard let date = cal.date(from: DateComponents(year: year, month: month, day: 1)) else {
            return "\(month)/\(year)"
        }
        let formatter = DateFormatter()
        formatter.calendar = cal
        formatter.locale = locale
        formatter.dateFormat = DateFormatter.dateFormat(fromTemplate: "yMMMM", options: 0, locale: locale) ?? "MMMM yyyy"
        return formatter.string(from: date)
    }

    public static func weekdaySymbols(weekStartsOn: Int, locale: Locale = .current) -> [String] {
        let formatter = DateFormatter()
        formatter.locale = locale
        let base = formatter.shortStandaloneWeekdaySymbols ?? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
        guard base.count == 7 else { return base }
        let start = weekStartsOn == 1 ? 1 : 0
        return (0..<7).map { base[(start + $0) % 7] }
    }

    public static func dayAccessibilityLabel(
        year: Int,
        month: Int,
        day: Int,
        isSelected: Bool,
        isRangeStart: Bool,
        isRangeEnd: Bool,
        rangeStartLabel: String,
        rangeEndLabel: String,
        selectedLabel: String = WerewolfStrings.default.selected,
        locale: Locale = .current
    ) -> String {
        var cal = Calendar(identifier: .gregorian)
        cal.locale = locale
        let dateText: String
        if let date = cal.date(from: DateComponents(year: year, month: month, day: day)) {
            let formatter = DateFormatter()
            formatter.calendar = cal
            formatter.locale = locale
            formatter.dateStyle = .full
            formatter.timeStyle = .none
            dateText = formatter.string(from: date)
        } else {
            dateText = formatIsoDate(year: year, month: month, day: day)
        }
        var parts = [dateText]
        if isSelected { parts.append(selectedLabel) }
        if isRangeStart { parts.append(rangeStartLabel) }
        if isRangeEnd { parts.append(rangeEndLabel) }
        return parts.joined(separator: ", ")
    }

    public static func displayText(for value: WerewolfDatePickerValue?, locale: Locale = .current) -> String? {
        guard let value else { return nil }
        switch value {
        case let .single(iso):
            return formatDisplayDate(iso, style: .long, locale: locale)
        case let .range(from, to):
            guard let fromText = formatDisplayDate(from, style: .medium, locale: locale) else { return nil }
            guard let to, to != from, let toText = formatDisplayDate(to, style: .medium, locale: locale) else {
                return fromText
            }
            return "\(fromText) \u{2013} \(toText)"
        }
    }

    private static func formatDisplayDate(_ iso: String, style: DateFormatter.Style, locale: Locale) -> String? {
        guard let parts = parseIsoDate(iso) else { return nil }
        var cal = Calendar(identifier: .gregorian)
        cal.locale = locale
        guard let date = cal.date(from: DateComponents(year: parts.year, month: parts.month, day: parts.day)) else {
            return iso
        }
        let formatter = DateFormatter()
        formatter.calendar = cal
        formatter.locale = locale
        formatter.dateStyle = style
        formatter.timeStyle = .none
        return formatter.string(from: date)
    }
}
