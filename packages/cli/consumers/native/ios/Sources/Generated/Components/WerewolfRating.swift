// Generated file, must not be edited by hand. Source: components/rating.spec.json (werewolf-ui 0.1.0-beta.8).
import SwiftUI

public enum WerewolfRatingSize {
    case sm
    case md
    case lg
}

public struct WerewolfRating: View {
    private let value: Int?
    private let defaultValue: Int
    private let onValueChange: ((Int) -> Void)?
    private let max: Int
    private let size: WerewolfRatingSize
    private let readOnly: Bool
    private let disabled: Bool
    private let label: String

    public init(
        value: Int? = nil,
        defaultValue: Int = 0,
        onValueChange: ((Int) -> Void)? = nil,
        max: Int = 5,
        size: WerewolfRatingSize = .md,
        readOnly: Bool = false,
        disabled: Bool = false,
        label: String = ""
    ) {
        self.value = value
        self.defaultValue = defaultValue
        self.onValueChange = onValueChange
        self.max = max
        self.size = size
        self.readOnly = readOnly
        self.disabled = disabled
        self.label = label
    }

    public var body: some View {
        WerewolfRatingControl(value: value, defaultValue: defaultValue, onValueChange: onValueChange, maxCount: max, size: sizeStep, readOnly: readOnly, disabled: disabled, label: label)
            .werewolfHitArea()
    }

    private var sizeStep: WerewolfRatingStyleSize {
        switch size {
        case .sm: return .sm
        case .md: return .md
        case .lg: return .lg
        }
    }
}
