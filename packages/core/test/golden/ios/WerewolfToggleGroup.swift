// Generated file, must not be edited by hand. Source: components/toggle-group.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfToggleGroupOrientation {
    case horizontal
    case vertical
}

public enum WerewolfToggleGroupSize {
    case sm
    case md
    case lg
    case xl
}

public enum WerewolfToggleGroupVariant {
    case `default`
    case outline
}

fileprivate struct WerewolfToggleGroupSelection {
    let value: String?
    let select: (String) -> Void
    let size: WerewolfToggleGroupSize
    let variant: WerewolfToggleGroupVariant
    let markNamespace: Namespace.ID?
}

private struct WerewolfToggleGroupKey: EnvironmentKey {
    static let defaultValue = WerewolfToggleGroupSelection(value: nil, select: { _ in }, size: .md, variant: .default, markNamespace: nil)
}

private extension EnvironmentValues {
    var werewolfToggleGroup: WerewolfToggleGroupSelection {
        get { self[WerewolfToggleGroupKey.self] }
        set { self[WerewolfToggleGroupKey.self] = newValue }
    }
}

public struct WerewolfToggleGroup<ItemsContent: View>: View {
    @State private var storedValue: String?
    @Namespace private var markNamespace
    private let value: String?
    private let onValueChange: ((String) -> Void)?
    private let orientation: WerewolfToggleGroupOrientation
    private let size: WerewolfToggleGroupSize
    private let variant: WerewolfToggleGroupVariant
    private let items: ItemsContent

    public init(
        value: String?,
        onValueChange: @escaping (String) -> Void,
        orientation: WerewolfToggleGroupOrientation = .horizontal,
        size: WerewolfToggleGroupSize = .md,
        variant: WerewolfToggleGroupVariant = .default,
        @ViewBuilder items: () -> ItemsContent
    ) {
        self.value = value
        self.onValueChange = onValueChange
        self._storedValue = State(initialValue: nil)
        self.orientation = orientation
        self.size = size
        self.variant = variant
        self.items = items()
    }

    public init(
        defaultValue: String? = nil,
        orientation: WerewolfToggleGroupOrientation = .horizontal,
        size: WerewolfToggleGroupSize = .md,
        variant: WerewolfToggleGroupVariant = .default,
        @ViewBuilder items: () -> ItemsContent
    ) {
        self.value = nil
        self.onValueChange = nil
        self._storedValue = State(initialValue: defaultValue)
        self.orientation = orientation
        self.size = size
        self.variant = variant
        self.items = items()
    }

    private var resolvedValue: String? {
        if onValueChange != nil { return value }
        return storedValue
    }

    private func select(_ picked: String) {
        let next = picked == resolvedValue ? "" : picked
        if let onValueChange { onValueChange(next) }
        else { storedValue = next.isEmpty ? nil : next }
    }

    public var body: some View {
        WerewolfToggleGroupRendering(orientation: orientation, size: size, variant: variant, isPressed: false, items: items)
            .environment(\.werewolfToggleGroup, WerewolfToggleGroupSelection(value: resolvedValue, select: select, size: size, variant: variant, markNamespace: markNamespace))
            .accessibilityElement(children: .contain)
    }
}

private struct WerewolfToggleGroupRendering<ItemsContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    let orientation: WerewolfToggleGroupOrientation
    let size: WerewolfToggleGroupSize
    let variant: WerewolfToggleGroupVariant
    let isPressed: Bool
    let items: ItemsContent

    var body: some View {
        VStack(alignment: .leading, spacing: wrapperGap ?? 0) {
            if orientation == .horizontal {
                HStack(alignment: .center, spacing: wrapperGap ?? 0) {
                    items
                }
            }
            if orientation == .vertical {
                VStack(alignment: .leading, spacing: wrapperGap ?? 0) {
                    items
                }
            }
        }
    }

    private var wrapperGap: CGFloat? {
        // werewolf:property=wrapper.gap
        return t.spacingXs
    }
}

public struct WerewolfToggleGroupItem: View {
    @Environment(\.werewolfToggleGroup) private var selection
    @Environment(\.werewolfStrings) private var strings
    @FocusState private var isFocused: Bool
    private let value: String
    private let accessibilityLabel: String
    private let icon: AnyView?
    private let iconOnly: Bool
    private let label: AnyView?
    private let size: WerewolfToggleGroupSize?
    private let variant: WerewolfToggleGroupVariant?

    public init(
        value: String,
        accessibilityLabel: String = "",
        iconOnly: Bool = false,
        size: WerewolfToggleGroupSize? = nil,
        variant: WerewolfToggleGroupVariant? = nil
    ) {
        self.value = value
        self.accessibilityLabel = accessibilityLabel
        self.icon = nil
        self.iconOnly = iconOnly
        self.label = nil
        self.size = size
        self.variant = variant
    }

    public init<Label: View>(
        value: String,
        label: Label,
        accessibilityLabel: String = "",
        iconOnly: Bool = false,
        size: WerewolfToggleGroupSize? = nil,
        variant: WerewolfToggleGroupVariant? = nil,
        icon: AnyView? = nil
    ) {
        self.value = value
        self.accessibilityLabel = accessibilityLabel
        self.icon = icon
        self.iconOnly = iconOnly
        self.label = AnyView(label)
        self.size = size
        self.variant = variant
    }

    public init<Label: View, Icon: View>(
        value: String,
        label: Label,
        icon: Icon,
        accessibilityLabel: String = "",
        iconOnly: Bool = false,
        size: WerewolfToggleGroupSize? = nil,
        variant: WerewolfToggleGroupVariant? = nil
    ) {
        self.value = value
        self.accessibilityLabel = accessibilityLabel
        self.icon = AnyView(icon)
        self.iconOnly = iconOnly
        self.label = AnyView(label)
        self.size = size
        self.variant = variant
    }

    private var checked: Bool {
        selection.value == value
    }

    public var body: some View {
        Toggle(isOn: Binding(get: { checked }, set: { _ in selection.select(value) })) {
            WerewolfToggleGroupItemRendering(accessibilityLabel: accessibilityLabel, icon: icon, iconOnly: iconOnly, label: label, selected: checked, size: size ?? selection.size, variant: variant ?? selection.variant, isFocused: isFocused, onToggle: { selection.select(value) }, markNamespace: selection.markNamespace)
        }
        .toggleStyle(WerewolfToggleGroupItemToggleStyle())
        .focused($isFocused)
        .accessibilityAddTraits(checked ? .isSelected : [])
        .accessibilityValue(Text(checked ? strings.selected : strings.notSelected))
        .zIndex(checked ? 0 : 1)
    }
}

private struct WerewolfToggleGroupItemRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @State private var isPressed = false
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    let accessibilityLabel: String
    let icon: AnyView?
    let iconOnly: Bool
    let label: AnyView?
    let selected: Bool
    let size: WerewolfToggleGroupSize
    let variant: WerewolfToggleGroupVariant
    let isFocused: Bool
    let onToggle: () -> Void
    let markNamespace: Namespace.ID?

    var body: some View {
        HStack(alignment: .center, spacing: rootGap ?? 0) {
            if let icon {
                icon
                    .applying(iconColor) { $0.foregroundStyle($1) }
                    .applying(iconWidth) { $0.font(.system(size: $1)).frame(width: $1) }
                    .applying(iconHeight) { $0.frame(height: $1) }
            }
            if let label {
                label
                    .applying(iconOnly ? iconColor : nil) { $0.foregroundStyle($1) }
                    .applying(iconOnly ? iconWidth : nil) { $0.font(.system(size: $1)).frame(width: $1, height: iconHeight ?? $1) }
            }
        }
        .applying(rootFontSize) { $0.werewolfFont(.sans, size: $1, weight: rootFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
        .applying(rootColor) { $0.foregroundStyle($1) }
        .applying(iconOnly ? nil : rootPaddingInline) { $0.padding(.horizontal, $1) }
        .werewolfDynamicVerticalPadding(!iconOnly)
        .applying(rootHeight) { $0.frame(minHeight: $1) }
        .applying(iconOnly ? rootHeight : nil) { $0.frame(width: $1) }
        .applying(rootBoxShadow) { $0.werewolfInsetShadow($1, in: rootShape, edge: rootBorderWidth ?? 0) }
        .werewolfSeatBackground(rootShape, color: rootBackgroundColor, seated: rootBackgroundColor == t.colorBackgroundSeatTop, theme: t)
        .overlay(rootShape.strokeBorder(rootBorderColor ?? .clear, lineWidth: rootBorderWidth ?? 0))
        .werewolfOverlay(rootOverlay ?? .clear, in: rootShape, active: rootOverlay != nil)
        .applying(rootBoxShadow) { $0.applyingShadows($1) }
        .werewolfPressScale(rootScale != nil)
        .werewolfFocusRing(rootOutlineColor != nil, in: rootShape)
        .animation(rootTransitionTimingFunction.flatMap { easing in rootTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
        .background(alignment: .center) {
            ZStack(alignment: .center) {
                if selected {
                    markShape
                        .fill(.clear)
                        .werewolfSeatBackground(markShape, color: markBackgroundColor, seated: markBackgroundColor == t.colorBackgroundSeatTop, theme: t)
                        .applying(markBoxShadow) { $0.werewolfInsetShadow($1, in: markShape, edge: 0) }
                        .applying(markBoxShadow) { $0.applyingShadows($1) }
                        .applying(markNamespace) { $0.matchedGeometryEffect(id: "mark", in: $1) }
                }
            }
            .animation(indicatorTransitionTimingFunction.flatMap { easing in indicatorTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: selected)
        }
        .onHover { isHovered = $0 }
        .werewolfHitArea()
        .werewolfToggleTap(isPressed: $isPressed, perform: onToggle)
        .applying(accessibilityLabel.isEmpty ? nil : accessibilityLabel) { $0.accessibilityLabel($1) }
    }

    private var stateKey: [Bool] {
        [isPressed, isHovered, isFocused, isEnabled, selected]
    }

    private var markBackgroundColor: Color? {
        // werewolf:property=mark.background-color
        switch variant {
        // werewolf:variant=default
        case .default:
            // werewolf:state=selected+disabled
            if selected && !isEnabled {
                return nil
            }
            // werewolf:state=selected
            if selected {
                return t.colorBackgroundSeatTop
            }
            // werewolf:state=default
            return nil
        // werewolf:variant=outline
        case .outline:
            return nil
        }
    }

    private var markBorderRadius: CGFloat? {
        // werewolf:property=mark.border-radius
        return t.radiusElement
    }

    private var markBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=mark.box-shadow
        switch variant {
        // werewolf:variant=default
        case .default:
            // werewolf:state=selected+disabled
            if selected && !isEnabled {
                return nil
            }
            // werewolf:state=selected
            if selected {
                return t.shadowSeat
            }
            // werewolf:state=default
            return nil
        // werewolf:variant=outline
        case .outline:
            return nil
        }
    }

    private var rootBackgroundColor: Color? {
        // werewolf:property=root.background-color
        switch variant {
        // werewolf:variant=default
        case .default:
            // werewolf:state=selected+disabled
            if selected && !isEnabled {
                return t.colorBackgroundDisabled
            }
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorBackgroundDisabled
            }
            // werewolf:state=default
            return nil
        // werewolf:variant=outline
        case .outline:
            // werewolf:state=selected+disabled
            if selected && !isEnabled {
                return t.colorBackgroundDisabled
            }
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorBackgroundDisabled
            }
            // werewolf:state=selected
            if selected {
                return t.colorBackgroundSeatTop
            }
            // werewolf:state=default
            return t.colorBackgroundSurface
        }
    }

    private var rootBorderColor: Color? {
        // werewolf:property=root.border-color
        switch variant {
        // werewolf:variant=default
        case .default:
            return nil
        // werewolf:variant=outline
        case .outline:
            // werewolf:state=selected+disabled
            if selected && !isEnabled {
                return nil
            }
            // werewolf:state=disabled
            if !isEnabled {
                return nil
            }
            // werewolf:state=selected
            if selected {
                return nil
            }
            // werewolf:state=default
            return t.colorBorder
        }
    }

    private var rootBorderRadius: CGFloat? {
        // werewolf:property=root.border-radius
        return t.radiusElement
    }

    private var rootBorderWidth: CGFloat? {
        // werewolf:property=root.border-width
        return t.borderWidth
    }

    private var rootBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=root.box-shadow
        switch variant {
        // werewolf:variant=default
        case .default:
            return nil
        // werewolf:variant=outline
        case .outline:
            // werewolf:state=selected+disabled
            if selected && !isEnabled {
                return nil
            }
            // werewolf:state=disabled
            if !isEnabled {
                return nil
            }
            // werewolf:state=selected
            if selected {
                return t.shadowSeat
            }
            // werewolf:state=default
            return t.shadowPanel
        }
    }

    private var rootColor: Color? {
        // werewolf:property=root.color
        // werewolf:state=selected+disabled
        if selected && !isEnabled {
            return t.colorTextDisabled
        }
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorTextDisabled
        }
        // werewolf:state=hover
        if isHovered {
            return t.colorTextPrimary
        }
        // werewolf:state=selected
        if selected {
            return t.colorTextPrimary
        }
        // werewolf:state=default
        return t.colorTextSecondary
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }

    private var rootFontSize: CGFloat? {
        // werewolf:property=root.font-size
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.fontSizeSm
        // werewolf:size=md
        case .md:
            return t.fontSizeSm
        // werewolf:size=lg
        case .lg:
            return t.fontSizeSm
        // werewolf:size=xl
        case .xl:
            return t.fontSizeMd
        }
    }

    private var rootFontWeight: Double? {
        // werewolf:property=root.font-weight
        return t.fontWeightMedium
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingXs
        // werewolf:size=md
        case .md:
            return t.spacingSm
        // werewolf:size=lg
        case .lg:
            return t.spacingSm
        // werewolf:size=xl
        case .xl:
            return t.spacingSm
        }
    }

    private var rootHeight: CGFloat? {
        // werewolf:property=root.height
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.sizeElementSm
        // werewolf:size=md
        case .md:
            return t.sizeElementMd
        // werewolf:size=lg
        case .lg:
            return t.sizeElementLg
        // werewolf:size=xl
        case .xl:
            return t.sizeElementXl
        }
    }

    private var rootOutlineColor: Color? {
        // werewolf:property=root.outline-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var rootOutlineOffset: CGFloat? {
        // werewolf:property=root.outline-offset
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var rootOutlineWidth: CGFloat? {
        // werewolf:property=root.outline-width
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineWidthFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var rootOverlay: Color? {
        // werewolf:property=root.overlay
        // werewolf:state=pressed
        if isPressed {
            return t.colorOverlayPressed
        }
        // werewolf:state=hover
        if isHovered {
            return t.colorOverlayHover
        }
        // werewolf:state=default
        return nil
    }

    private var rootPaddingInline: CGFloat? {
        // werewolf:property=root.padding-inline
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingMd
        // werewolf:size=md
        case .md:
            return t.spacingMd
        // werewolf:size=lg
        case .lg:
            return t.spacingLg
        // werewolf:size=xl
        case .xl:
            return t.spacingXl
        }
    }

    private var rootScale: Double? {
        // werewolf:property=root.scale
        // werewolf:state=pressed
        if isPressed {
            return t.scalePressed
        }
        // werewolf:state=default
        return nil
    }

    private var rootTransitionDuration: TimeInterval? {
        // werewolf:property=root.transition-duration
        return t.durationFast
    }

    private var rootTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=root.transition-timing-function
        return t.easeStandard
    }

    private var iconColor: Color? {
        // werewolf:property=icon.color
        // werewolf:state=selected+disabled
        if selected && !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=selected
        if selected {
            return t.colorIconAccent
        }
        // werewolf:state=default
        return t.colorIconSecondary
    }

    private var iconHeight: CGFloat? {
        // werewolf:property=icon.height
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.sizeIconMd
        // werewolf:size=md
        case .md:
            return t.sizeIconMd
        // werewolf:size=lg
        case .lg:
            return t.sizeIconMd
        // werewolf:size=xl
        case .xl:
            return t.sizeIconLg
        }
    }

    private var iconWidth: CGFloat? {
        // werewolf:property=icon.width
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.sizeIconMd
        // werewolf:size=md
        case .md:
            return t.sizeIconMd
        // werewolf:size=lg
        case .lg:
            return t.sizeIconMd
        // werewolf:size=xl
        case .xl:
            return t.sizeIconLg
        }
    }

    private var indicatorBorderRadius: CGFloat? {
        // werewolf:property=indicator.border-radius
        return t.radiusElement
    }

    private var indicatorTransitionDuration: TimeInterval? {
        // werewolf:property=indicator.transition-duration
        return t.durationSeat
    }

    private var indicatorTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=indicator.transition-timing-function
        return t.easeSeat
    }

    private var markShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: markBorderRadius ?? 0, theme: t)
    }

    private var rootShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: rootBorderRadius ?? 0, theme: t)
    }
}

private struct WerewolfToggleGroupItemToggleStyle: ToggleStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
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
