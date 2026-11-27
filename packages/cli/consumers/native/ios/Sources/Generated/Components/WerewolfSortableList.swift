// Generated file, must not be edited by hand. Source: components/sortable-list.spec.json (werewolf-ui 0.1.0-beta.4).
import SwiftUI

public enum WerewolfSortableListSize: String, CaseIterable, Sendable {
    case sm
    case md
}

public struct WerewolfSortableList: View {
    private let label: String
    private let items: [WerewolfSortableItem]
    private let value: [String]?
    private let defaultValue: [String]?
    private let size: WerewolfSortableListSize
    private let disabled: Bool
    private let onValueChange: (([String]) -> Void)?

    public init(
        label: String,
        items: [WerewolfSortableItem],
        value: [String]? = nil,
        defaultValue: [String]? = nil,
        size: WerewolfSortableListSize = .md,
        disabled: Bool = false,
        onValueChange: (([String]) -> Void)? = nil
    ) {
        self.label = label
        self.items = items
        self.value = value
        self.defaultValue = defaultValue
        self.size = size
        self.disabled = disabled
        self.onValueChange = onValueChange
    }

    public var body: some View {
        WerewolfSortableListControl(items: items, value: value, defaultValue: defaultValue, onValueChange: onValueChange, size: size == .sm ? .sm : .md, disabled: disabled, label: label)
            .werewolfHitArea()
    }
}
