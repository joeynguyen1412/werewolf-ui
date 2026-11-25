// Generated file, must not be edited by hand. Source: components/breadcrumb.spec.json (werewolf-ui 0.1.0-beta.3).
import SwiftUI

public struct WerewolfBreadcrumb: View {
    private let items: [WerewolfBreadcrumbItem]
    private let label: String
    private let maxItems: Int?

    public init(
        items: [WerewolfBreadcrumbItem],
        label: String = "Breadcrumb",
        maxItems: Int? = nil
    ) {
        self.items = items
        self.label = label
        self.maxItems = maxItems
    }

    public var body: some View {
        WerewolfBreadcrumbControl(items: items, label: label, maxItems: maxItems)
    }
}
