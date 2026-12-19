// Generated file, must not be edited by hand. Source: components/toggle.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfToggleSize {
    case sm
    case md
    case lg
    case xl
}

public enum WerewolfToggleVariant {
    case `default`
    case outline
}

public struct WerewolfToggle: View {
    @Environment(\.werewolfStrings) private var strings
    @FocusState private var isFocused: Bool
    @State private var storedChecked: Bool
    private let isOn: Binding<Bool>?
    private let pressed: Bool
    private let onPressedChange: ((Bool) -> Void)?
    private let accessibilityLabel: String
    private let icon: AnyView?
    private let iconOnly: Bool
    private let label: AnyView?
    private let size: WerewolfToggleSize
    private let variant: WerewolfToggleVariant

    public init(
        isOn: Binding<Bool>,
        accessibilityLabel: String = "",
        iconOnly: Bool = false,
        size: WerewolfToggleSize = .md,
        variant: WerewolfToggleVariant = .default
    ) {
        self.isOn = isOn
        self.pressed = false
        self.onPressedChange = nil
        self._storedChecked = State(initialValue: false)
        self.accessibilityLabel = accessibilityLabel
        self.icon = nil
        self.iconOnly = iconOnly
        self.label = nil
        self.size = size
        self.variant = variant
    }

    public init<Label: View>(
        isOn: Binding<Bool>,
        label: Label,
        accessibilityLabel: String = "",
        iconOnly: Bool = false,
        size: WerewolfToggleSize = .md,
        variant: WerewolfToggleVariant = .default,
        icon: AnyView? = nil
    ) {
        self.isOn = isOn
        self.pressed = false
        self.onPressedChange = nil
        self._storedChecked = State(initialValue: false)
        self.accessibilityLabel = accessibilityLabel
        self.icon = icon
        self.iconOnly = iconOnly
        self.label = AnyView(label)
        self.size = size
        self.variant = variant
    }

    public init<Label: View, Icon: View>(
        isOn: Binding<Bool>,
        label: Label,
        icon: Icon,
        accessibilityLabel: String = "",
        iconOnly: Bool = false,
        size: WerewolfToggleSize = .md,
        variant: WerewolfToggleVariant = .default
    ) {
        self.isOn = isOn
        self.pressed = false
        self.onPressedChange = nil
        self._storedChecked = State(initialValue: false)
        self.accessibilityLabel = accessibilityLabel
        self.icon = AnyView(icon)
        self.iconOnly = iconOnly
        self.label = AnyView(label)
        self.size = size
        self.variant = variant
    }

    public init(
        pressed: Bool,
        onPressedChange: @escaping (Bool) -> Void,
        accessibilityLabel: String = "",
        iconOnly: Bool = false,
        size: WerewolfToggleSize = .md,
        variant: WerewolfToggleVariant = .default
    ) {
        self.isOn = nil
        self.pressed = pressed
        self.onPressedChange = onPressedChange
        self._storedChecked = State(initialValue: false)
        self.accessibilityLabel = accessibilityLabel
        self.icon = nil
        self.iconOnly = iconOnly
        self.label = nil
        self.size = size
        self.variant = variant
    }

    public init<Label: View>(
        pressed: Bool,
        onPressedChange: @escaping (Bool) -> Void,
        label: Label,
        accessibilityLabel: String = "",
        iconOnly: Bool = false,
        size: WerewolfToggleSize = .md,
        variant: WerewolfToggleVariant = .default,
        icon: AnyView? = nil
    ) {
        self.isOn = nil
        self.pressed = pressed
        self.onPressedChange = onPressedChange
        self._storedChecked = State(initialValue: false)
        self.accessibilityLabel = accessibilityLabel
        self.icon = icon
        self.iconOnly = iconOnly
        self.label = AnyView(label)
        self.size = size
        self.variant = variant
    }

    public init<Label: View, Icon: View>(
        pressed: Bool,
        onPressedChange: @escaping (Bool) -> Void,
        label: Label,
        icon: Icon,
        accessibilityLabel: String = "",
        iconOnly: Bool = false,
        size: WerewolfToggleSize = .md,
        variant: WerewolfToggleVariant = .default
    ) {
        self.isOn = nil
        self.pressed = pressed
        self.onPressedChange = onPressedChange
        self._storedChecked = State(initialValue: false)
        self.accessibilityLabel = accessibilityLabel
        self.icon = AnyView(icon)
        self.iconOnly = iconOnly
        self.label = AnyView(label)
        self.size = size
        self.variant = variant
    }

    public init(
        defaultPressed: Bool = false,
        accessibilityLabel: String = "",
        iconOnly: Bool = false,
        size: WerewolfToggleSize = .md,
        variant: WerewolfToggleVariant = .default
    ) {
        self.isOn = nil
        self.pressed = false
        self.onPressedChange = nil
        self._storedChecked = State(initialValue: defaultPressed)
        self.accessibilityLabel = accessibilityLabel
        self.icon = nil
        self.iconOnly = iconOnly
        self.label = nil
        self.size = size
        self.variant = variant
    }

    public init<Label: View>(
        defaultPressed: Bool,
        label: Label,
        accessibilityLabel: String = "",
        iconOnly: Bool = false,
        size: WerewolfToggleSize = .md,
        variant: WerewolfToggleVariant = .default,
        icon: AnyView? = nil
    ) {
        self.isOn = nil
        self.pressed = false
        self.onPressedChange = nil
        self._storedChecked = State(initialValue: defaultPressed)
        self.accessibilityLabel = accessibilityLabel
        self.icon = icon
        self.iconOnly = iconOnly
        self.label = AnyView(label)
        self.size = size
        self.variant = variant
    }

    public init<Label: View>(
        label: Label,
        defaultPressed: Bool = false,
        accessibilityLabel: String = "",
        iconOnly: Bool = false,
        size: WerewolfToggleSize = .md,
        variant: WerewolfToggleVariant = .default,
        icon: AnyView? = nil
    ) {
        self.isOn = nil
        self.pressed = false
        self.onPressedChange = nil
        self._storedChecked = State(initialValue: defaultPressed)
        self.accessibilityLabel = accessibilityLabel
        self.icon = icon
        self.iconOnly = iconOnly
        self.label = AnyView(label)
        self.size = size
        self.variant = variant
    }

    public init<Label: View, Icon: View>(
        defaultPressed: Bool,
        label: Label,
        icon: Icon,
        accessibilityLabel: String = "",
        iconOnly: Bool = false,
        size: WerewolfToggleSize = .md,
        variant: WerewolfToggleVariant = .default
    ) {
        self.isOn = nil
        self.pressed = false
        self.onPressedChange = nil
        self._storedChecked = State(initialValue: defaultPressed)
        self.accessibilityLabel = accessibilityLabel
        self.icon = AnyView(icon)
        self.iconOnly = iconOnly
        self.label = AnyView(label)
        self.size = size
        self.variant = variant
    }

    public init<Label: View, Icon: View>(
        label: Label,
        icon: Icon,
        defaultPressed: Bool = false,
        accessibilityLabel: String = "",
        iconOnly: Bool = false,
        size: WerewolfToggleSize = .md,
        variant: WerewolfToggleVariant = .default
    ) {
        self.isOn = nil
        self.pressed = false
        self.onPressedChange = nil
        self._storedChecked = State(initialValue: defaultPressed)
        self.accessibilityLabel = accessibilityLabel
        self.icon = AnyView(icon)
        self.iconOnly = iconOnly
        self.label = AnyView(label)
        self.size = size
        self.variant = variant
    }

    private var resolvedChecked: Bool {
        if let isOn { return isOn.wrappedValue }
        if onPressedChange != nil { return pressed }
        return storedChecked
    }

    private var toggleBinding: Binding<Bool> {
        if let isOn { return isOn }
        if let onPressedChange {
            return Binding(get: { pressed }, set: onPressedChange)
        }
        return $storedChecked
    }

    public var body: some View {
        Toggle(isOn: toggleBinding) {
            WerewolfToggleRendering(accessibilityLabel: accessibilityLabel, icon: icon, iconOnly: iconOnly, label: label, selected: resolvedChecked, size: size, variant: variant, isFocused: isFocused, onToggle: { toggleBinding.wrappedValue.toggle() })
        }
        .toggleStyle(WerewolfToggleToggleStyle())
        .focused($isFocused)
        .werewolfToggleTrait()
        .accessibilityValue(Text(resolvedChecked ? strings.on : strings.off))
    }
}

private struct WerewolfToggleRendering: View {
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
    let size: WerewolfToggleSize
    let variant: WerewolfToggleVariant
    let isFocused: Bool
    let onToggle: () -> Void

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
        .onHover { isHovered = $0 }
        .animation(rootTransitionTimingFunction.flatMap { easing in rootTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
        .werewolfHitArea()
        .werewolfToggleTap(isPressed: $isPressed, perform: onToggle)
        .applying(accessibilityLabel.isEmpty ? nil : accessibilityLabel) { $0.accessibilityLabel($1) }
    }

    private var stateKey: [Bool] {
        [isPressed, isHovered, isFocused, isEnabled, selected]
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
            // werewolf:state=selected
            if selected {
                return t.colorBackgroundSeatTop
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

    private var rootShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: rootBorderRadius ?? 0, theme: t)
    }
}

private struct WerewolfToggleToggleStyle: ToggleStyle {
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

    @ViewBuilder
    func werewolfToggleTrait() -> some View {
        if #available(iOS 17.0, *) {
            self.accessibilityAddTraits(.isToggle)
        } else {
            self
        }
    }
}
