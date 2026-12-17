// Generated file, must not be edited by hand. Source: components/context-menu.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public struct WerewolfContextMenu<ContentContent: View>: View {
    private let sections: [WerewolfMenuSection]
    private let disabled: Bool
    private let onOpenChange: ((Bool) -> Void)?
    private let content: ContentContent

    public init(sections: [WerewolfMenuSection], disabled: Bool = false, onOpenChange: ((Bool) -> Void)? = nil, @ViewBuilder content: () -> ContentContent) {
        self.sections = sections
        self.disabled = disabled
        self.onOpenChange = onOpenChange
        self.content = content()
    }

    public var body: some View {
        content
            .werewolfContextMenu(sections: sections, disabled: disabled, onOpenChange: onOpenChange)
    }
}
