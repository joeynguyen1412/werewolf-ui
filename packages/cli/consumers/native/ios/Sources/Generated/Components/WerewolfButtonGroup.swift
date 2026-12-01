// Generated file, must not be edited by hand. Source: components/button-group.spec.json (werewolf-ui 0.1.0-beta.6).
import SwiftUI

public enum WerewolfButtonGroupOrientation {
    case horizontal
    case vertical
}

public struct WerewolfButtonGroup<ChildrenContent: View>: View {
    private let fullWidth: Bool
    private let orientation: WerewolfButtonGroupOrientation
    private let children: ChildrenContent

    public init(
        fullWidth: Bool = false,
        orientation: WerewolfButtonGroupOrientation = .horizontal,
        @ViewBuilder children: () -> ChildrenContent
    ) {
        self.fullWidth = fullWidth
        self.orientation = orientation
        self.children = children()
    }

    public var body: some View {
        WerewolfButtonGroupRendering(fullWidth: fullWidth, orientation: orientation, isPressed: false, children: children)
    }
}

private struct WerewolfButtonGroupRendering<ChildrenContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    let fullWidth: Bool
    let orientation: WerewolfButtonGroupOrientation
    let isPressed: Bool
    let children: ChildrenContent

    var body: some View {
        VStack(alignment: .center) {
            if orientation == .horizontal {
                HStack(alignment: .center, spacing: rowGap ?? 0) {
                    children
                }
            }
            if orientation == .vertical {
                VStack(alignment: .center, spacing: columnGap ?? 0) {
                    children
                }
            }
        }
        .frame(maxWidth: fullWidth ? .infinity : nil)
    }

    private var rowGap: CGFloat? {
        // werewolf:property=row.gap
        return t.spacingSm
    }

    private var columnGap: CGFloat? {
        // werewolf:property=column.gap
        return t.spacingSm
    }
}
