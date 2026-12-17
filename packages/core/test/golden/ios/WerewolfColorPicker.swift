// Generated file, must not be edited by hand. Source: components/color-picker.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfColorPickerVariant {
    case input
    case swatch
    case inline
}

public enum WerewolfColorPickerSize {
    case sm
    case md
    case lg
    case xl
}

public struct WerewolfColorPicker: View {
    @Environment(\.werewolfStrings) private var strings

    private let label: String
    private let value: String?
    private let defaultValue: String
    private let onValueChange: ((String) -> Void)?
    private let onValueCommit: ((String) -> Void)?
    private let open: Bool?
    private let defaultOpen: Bool
    private let onOpenChange: ((Bool) -> Void)?
    private let variant: WerewolfColorPickerVariant
    private let size: WerewolfColorPickerSize
    private let triggerLabel: String?
    private let swatches: [String]
    private let showHexField: Bool
    private let areaLabel: String?
    private let hueLabel: String?
    private let hexLabel: String?
    private let hexPlaceholder: String?
    private let hexError: String?
    private let title: String?
    private let disabled: Bool
    private let invalid: Bool

    public init(
        label: String = "",
        value: String? = nil,
        defaultValue: String = "",
        onValueChange: ((String) -> Void)? = nil,
        onValueCommit: ((String) -> Void)? = nil,
        open: Bool? = nil,
        defaultOpen: Bool = false,
        onOpenChange: ((Bool) -> Void)? = nil,
        variant: WerewolfColorPickerVariant = .input,
        size: WerewolfColorPickerSize = .md,
        triggerLabel: String? = nil,
        swatches: [String] = [],
        showHexField: Bool = true,
        areaLabel: String? = nil,
        hueLabel: String? = nil,
        hexLabel: String? = nil,
        hexPlaceholder: String? = nil,
        hexError: String? = nil,
        title: String? = nil,
        disabled: Bool = false,
        invalid: Bool = false
    ) {
        self.label = label
        self.value = value
        self.defaultValue = defaultValue
        self.onValueChange = onValueChange
        self.onValueCommit = onValueCommit
        self.open = open
        self.defaultOpen = defaultOpen
        self.onOpenChange = onOpenChange
        self.variant = variant
        self.size = size
        self.triggerLabel = triggerLabel
        self.swatches = swatches
        self.showHexField = showHexField
        self.areaLabel = areaLabel
        self.hueLabel = hueLabel
        self.hexLabel = hexLabel
        self.hexPlaceholder = hexPlaceholder
        self.hexError = hexError
        self.title = title
        self.disabled = disabled
        self.invalid = invalid
    }

    public var body: some View {
        WerewolfColorPickerControl(
            label: label,
            value: value,
            defaultValue: defaultValue,
            onValueChange: onValueChange,
            onValueCommit: onValueCommit,
            open: open,
            defaultOpen: defaultOpen,
            onOpenChange: onOpenChange,
            mode: mode,
            size: sizeStep,
            triggerLabel: triggerLabel,
            swatches: swatches,
            showHexField: showHexField,
            areaLabel: areaLabel ?? strings.colorArea,
            hueLabel: hueLabel ?? strings.colorHue,
            hexLabel: hexLabel ?? strings.colorHex,
            hexPlaceholder: hexPlaceholder,
            hexError: hexError,
            title: title,
            disabled: disabled,
            invalid: invalid
        )
        .werewolfHitArea()
        .werewolfInvalid(invalid)
    }

    private var mode: WerewolfColorPickerMode {
        switch variant {
        // werewolf:variant=input
        case .input: return .input
        // werewolf:variant=swatch
        case .swatch: return .swatch
        // werewolf:variant=inline
        case .inline: return .inline
        }
    }

    private var sizeStep: WerewolfColorPickerSizeStep {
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
