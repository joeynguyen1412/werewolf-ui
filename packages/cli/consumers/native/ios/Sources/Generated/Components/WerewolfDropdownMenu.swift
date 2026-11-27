// Generated file, must not be edited by hand. Source: components/dropdown-menu.spec.json (werewolf-ui 0.1.0-beta.4).
import SwiftUI

public struct WerewolfDropdownMenu<TriggerContent: View>: View {
    private let sections: [WerewolfMenuSection]
    private let isPresented: Binding<Bool>?
    private let side: WerewolfOverlaySide
    private let align: WerewolfOverlayAlign
    private let trigger: TriggerContent

    public init(
        sections: [WerewolfMenuSection],
        isPresented: Binding<Bool>? = nil,
        side: WerewolfOverlaySide = .bottom,
        align: WerewolfOverlayAlign = .start,
        @ViewBuilder trigger: () -> TriggerContent
    ) {
        self.sections = sections
        self.isPresented = isPresented
        self.side = side
        self.align = align
        self.trigger = trigger()
    }

    public var body: some View {
        WerewolfMenuTrigger(
            sections: sections,
            isPresented: isPresented,
            side: side,
            align: align
        ) {
            trigger
        }
    }
}
