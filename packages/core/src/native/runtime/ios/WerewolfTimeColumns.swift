// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI
import UIKit

public enum WerewolfTimeStep: Int, Sendable {
    case one = 1
    case five = 5
    case fifteen = 15
    case thirty = 30
}

public enum WerewolfTimeMath {
    public static func parse(_ value: String?) -> (hour: Int, minute: Int)? {
        guard let value, value.count == 5 else { return nil }
        let parts = value.split(separator: ":", omittingEmptySubsequences: false)
        guard parts.count == 2, parts[0].count == 2, parts[1].count == 2,
              let hour = Int(parts[0]), let minute = Int(parts[1]),
              (0...23).contains(hour), (0...59).contains(minute)
        else {
            return nil
        }
        return (hour, minute)
    }

    public static func format(hour: Int, minute: Int) -> String {
        let clampedHour = min(max(hour, 0), 23)
        let clampedMinute = min(max(minute, 0), 59)
        return String(format: "%02d:%02d", clampedHour, clampedMinute)
    }

    public static func snapMinute(_ minute: Int, step: Int) -> Int {
        let safeStep = max(step, 1)
        let clamped = min(max(minute, 0), 59)
        var best = 0
        var bestDistance = Int.max
        var candidate = 0
        while candidate < 60 {
            let distance = abs(candidate - clamped)
            if distance < bestDistance {
                bestDistance = distance
                best = candidate
            }
            candidate += safeStep
        }
        return best
    }

    public static func date(hour: Int, minute: Int, calendar: Calendar = .current) -> Date {
        var components = calendar.dateComponents([.year, .month, .day], from: Date())
        components.hour = min(max(hour, 0), 23)
        components.minute = min(max(minute, 0), 59)
        components.second = 0
        return calendar.date(from: components) ?? Date()
    }

    public static func initialDraft(value: String?, step: WerewolfTimeStep, calendar: Calendar = .current) -> Date {
        if let parsed = parse(value) {
            return date(hour: parsed.hour, minute: snapMinute(parsed.minute, step: step.rawValue), calendar: calendar)
        }
        let now = calendar.dateComponents([.hour, .minute], from: Date())
        let hour = now.hour ?? 9
        let minute = snapMinute(now.minute ?? 0, step: step.rawValue)
        return date(hour: hour, minute: minute, calendar: calendar)
    }

    public static func formatted24Hour(from date: Date, step: WerewolfTimeStep, calendar: Calendar = .current) -> String {
        let components = calendar.dateComponents([.hour, .minute], from: date)
        let hour = components.hour ?? 0
        let minute = snapMinute(components.minute ?? 0, step: step.rawValue)
        return format(hour: hour, minute: minute)
    }

    public static func displayText(for value: String?, locale: Locale = .current, calendar: Calendar = .current) -> String? {
        guard let parsed = parse(value) else { return nil }
        let target = date(hour: parsed.hour, minute: parsed.minute, calendar: calendar)
        let formatter = DateFormatter()
        formatter.locale = locale
        formatter.calendar = calendar
        formatter.dateStyle = .none
        formatter.timeStyle = .short
        return formatter.string(from: target)
    }
}

public struct WerewolfTimeWheel: UIViewRepresentable {
    @Binding private var selection: Date
    private let minuteStep: WerewolfTimeStep
    private let accessibilityLabel: String

    public init(selection: Binding<Date>, minuteStep: WerewolfTimeStep, accessibilityLabel: String) {
        self._selection = selection
        self.minuteStep = minuteStep
        self.accessibilityLabel = accessibilityLabel
    }

    public func makeCoordinator() -> Coordinator {
        Coordinator(selection: $selection)
    }

    public func makeUIView(context: Context) -> UIDatePicker {
        let picker = UIDatePicker()
        picker.datePickerMode = .time
        picker.preferredDatePickerStyle = .wheels
        picker.minuteInterval = minuteStep.rawValue
        picker.date = selection
        picker.accessibilityLabel = accessibilityLabel
        picker.setContentHuggingPriority(.defaultLow, for: .horizontal)
        picker.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
        picker.addTarget(context.coordinator, action: #selector(Coordinator.changed(_:)), for: .valueChanged)
        return picker
    }

    public func updateUIView(_ uiView: UIDatePicker, context: Context) {
        if uiView.minuteInterval != minuteStep.rawValue {
            uiView.minuteInterval = minuteStep.rawValue
        }
        if abs(uiView.date.timeIntervalSince(selection)) > 0.5 {
            uiView.setDate(selection, animated: false)
        }
        uiView.accessibilityLabel = accessibilityLabel
    }

    public final class Coordinator: NSObject {
        private var selection: Binding<Date>

        init(selection: Binding<Date>) {
            self.selection = selection
        }

        @objc func changed(_ sender: UIDatePicker) {
            selection.wrappedValue = sender.date
        }
    }
}
