// Generated file, must not be edited by hand. Source: components/tokenizer.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfTokenizerSize {
    case sm
    case md
    case lg
    case xl
}

public struct WerewolfTokenizer: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons
    private let label: String
    private let value: [String]?
    private let defaultValue: [String]
    private let onValueChange: (([String]) -> Void)?
    private let placeholder: String
    private let size: WerewolfTokenizerSize
    private let max: Int?
    private let disabled: Bool
    private let invalid: Bool

    public init(
        label: String = "",
        value: [String]? = nil,
        defaultValue: [String] = [],
        onValueChange: (([String]) -> Void)? = nil,
        placeholder: String = "",
        size: WerewolfTokenizerSize = .md,
        max: Int? = nil,
        disabled: Bool = false,
        invalid: Bool = false
    ) {
        self.label = label
        self.value = value
        self.defaultValue = defaultValue
        self.onValueChange = onValueChange
        self.placeholder = placeholder
        self.size = size
        self.max = max
        self.disabled = disabled
        self.invalid = invalid
    }

    public var body: some View {
        WerewolfTokenizerControl(
            label: label,
            value: value,
            defaultValue: defaultValue,
            onValueChange: onValueChange,
            placeholder: placeholder,
            size: sizeStep,
            maxCount: max,
            disabled: disabled,
            invalid: invalid
        ) { token, onRemove, isDisabled in
            WerewolfToken(color: .gray) {
                WerewolfTokenizerChipContent(label: token, canRemove: !isDisabled, onRemove: onRemove)
            }
        }
        .werewolfHitArea()
        .werewolfInvalid(invalid)
    }

    private var sizeStep: WerewolfTokenizerSizeStep {
        switch size {
        // werewolf:size=sm
        case .sm: return .sm
        // werewolf:size=md
        case .md: return .md
        // werewolf:size=lg
        case .lg: return .lg
        // werewolf:size=xl
        case .xl: return .xl
        }
    }
}
