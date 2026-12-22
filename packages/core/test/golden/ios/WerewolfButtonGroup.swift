// Generated file, must not be edited by hand. Source: components/button-group.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfButtonGroupOrientation {
    case horizontal
    case vertical
}

public enum WerewolfButtonGroupSize {
    case sm
    case md
    case lg
    case xl
}

public enum WerewolfButtonGroupVariant {
    case secondary
    case solid
    case soft
    case ghost
    case destructive
    case destructiveSoft
}

public struct WerewolfButtonGroup<ChildrenContent: View>: View {
    private let attached: Bool
    private let fullWidth: Bool
    private let orientation: WerewolfButtonGroupOrientation
    private let size: WerewolfButtonGroupSize
    private let variant: WerewolfButtonGroupVariant
    private let children: ChildrenContent

    public init(
        attached: Bool = true,
        fullWidth: Bool = false,
        orientation: WerewolfButtonGroupOrientation = .horizontal,
        size: WerewolfButtonGroupSize = .lg,
        variant: WerewolfButtonGroupVariant = .secondary,
        @ViewBuilder children: () -> ChildrenContent
    ) {
        self.attached = attached
        self.fullWidth = fullWidth
        self.orientation = orientation
        self.size = size
        self.variant = variant
        self.children = children()
    }

    public var body: some View {
        WerewolfButtonGroupRendering(attached: attached, fullWidth: fullWidth, orientation: orientation, size: size, variant: variant, isPressed: false, children: children)
    }
}

private struct WerewolfButtonGroupRendering<ChildrenContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    let attached: Bool
    let fullWidth: Bool
    let orientation: WerewolfButtonGroupOrientation
    let size: WerewolfButtonGroupSize
    let variant: WerewolfButtonGroupVariant
    let isPressed: Bool
    let children: ChildrenContent

    var body: some View {
        let isVertical = orientation == .vertical
        let rootShape = WerewolfRoundedRectangle(cornerRadius: attached ? (rootBorderRadius ?? t.radiusElement) : 0, theme: t)
        Group {
            if isVertical {
                VStack(alignment: .center, spacing: attached ? 0 : (columnGap ?? 0)) {
                    children
                }
                .fixedSize(horizontal: !fullWidth, vertical: false)
            } else {
                HStack(alignment: .center, spacing: attached ? 0 : (rowGap ?? 0)) {
                    children
                }
                .fixedSize(horizontal: false, vertical: true)
            }
        }
        .frame(maxWidth: fullWidth ? .infinity : nil)
        .werewolfButtonGroupSeams(attached && variant == .secondary, isVertical: isVertical)
        .applying(attached ? rootShape : nil) { $0.clipShape($1) }
        .werewolfSeatHairline(rootShape, active: attached && variant == .secondary, theme: t)
        .applying(attached ? rootBoxShadow : nil) { $0.applyingShadows($1) }
        .werewolfButtonGroupFocusRing(attached, cornerRadius: rootBorderRadius ?? t.radiusElement)
        .environment(\.werewolfButtonGroup, WerewolfButtonGroupContext(attached: attached, isVertical: isVertical, fillsWidth: fullWidth, size: groupSize, variant: groupVariant))
    }

    private var groupSize: WerewolfGroupButtonSize {
        switch size {
        case .sm: return .sm
        case .md: return .md
        case .lg: return .lg
        case .xl: return .xl
        }
    }

    private var groupVariant: WerewolfGroupButtonVariant {
        switch variant {
        case .secondary: return .secondary
        case .solid: return .solid
        case .soft: return .soft
        case .ghost: return .ghost
        case .destructive: return .destructive
        case .destructiveSoft: return .destructiveSoft
        }
    }

    private var rootBorderRadius: CGFloat? {
        // werewolf:property=root.border-radius
        return t.radiusElement
    }

    private var rootBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=root.box-shadow
        switch variant {
        // werewolf:variant=secondary
        case .secondary:
            return t.shadowSeat
        // werewolf:variant=solid
        case .solid:
            return t.shadowLow
        // werewolf:variant=soft
        case .soft:
            return nil
        // werewolf:variant=ghost
        case .ghost:
            return nil
        // werewolf:variant=destructive
        case .destructive:
            return nil
        // werewolf:variant=destructive-soft
        case .destructiveSoft:
            return nil
        }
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

public struct WerewolfButtonGroupSeparator: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfButtonGroup) private var group

    public init() {}

    public var body: some View {
        let isVertical = group?.isVertical ?? false
        Rectangle()
            .fill(separatorBorderColor ?? .clear)
            .frame(width: isVertical ? nil : separatorBorderInlineStartWidth, height: isVertical ? separatorBorderInlineStartWidth : nil)
            .frame(maxWidth: isVertical ? .infinity : nil, maxHeight: isVertical ? nil : .infinity)
            .accessibilityHidden(true)
    }

    private var separatorBorderColor: Color? {
        // werewolf:property=separator.border-color
        return t.colorBorderStrong
    }

    private var separatorBorderInlineStartWidth: CGFloat? {
        // werewolf:property=separator.border-inline-start-width
        return t.borderWidth
    }
}

private extension View {
    @ViewBuilder
    func applying<Value, Result: View>(_ value: Value?, _ transform: (Self, Value) -> Result) -> some View {
        if let value {
            transform(self, value)
        } else {
            self
        }
    }

    func applyingShadows(_ layers: [WerewolfShadowLayer]) -> some View {
        let outer = layers.filter { !$0.inset }
        guard !outer.isEmpty else { return AnyView(self) }
        return outer.reduce(AnyView(self.compositingGroup())) { view, layer in
            AnyView(view.shadow(color: layer.color, radius: layer.blur / 2, x: layer.x, y: layer.y))
        }
    }
}
