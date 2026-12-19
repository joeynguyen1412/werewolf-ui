// Generated file, must not be edited by hand. Source: components/switch.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfSwitchSize {
    case md
    case lg
    case xl
}

public struct WerewolfSwitch: View {
    @Environment(\.werewolfStrings) private var strings
    @FocusState private var isFocused: Bool
    @State private var storedChecked: Bool
    private let isOn: Binding<Bool>?
    private let checked: Bool
    private let onCheckedChange: ((Bool) -> Void)?
    private let description: AnyView?
    private let invalid: Bool
    private let label: AnyView?
    private let required: Bool
    private let requiredText: AnyView?
    private let size: WerewolfSwitchSize

    public init(
        isOn: Binding<Bool>,
        invalid: Bool = false,
        required: Bool = false,
        requiredText: AnyView? = nil,
        size: WerewolfSwitchSize = .lg
    ) {
        self.isOn = isOn
        self.checked = false
        self.onCheckedChange = nil
        self._storedChecked = State(initialValue: false)
        self.description = nil
        self.invalid = invalid
        self.label = nil
        self.required = required
        self.requiredText = requiredText
        self.size = size
    }

    public init<Label: View>(
        isOn: Binding<Bool>,
        label: Label,
        invalid: Bool = false,
        required: Bool = false,
        requiredText: AnyView? = nil,
        size: WerewolfSwitchSize = .lg,
        description: AnyView? = nil
    ) {
        self.isOn = isOn
        self.checked = false
        self.onCheckedChange = nil
        self._storedChecked = State(initialValue: false)
        self.description = description
        self.invalid = invalid
        self.label = AnyView(label)
        self.required = required
        self.requiredText = requiredText
        self.size = size
    }

    public init<Label: View, Description: View>(
        isOn: Binding<Bool>,
        label: Label,
        description: Description,
        invalid: Bool = false,
        required: Bool = false,
        requiredText: AnyView? = nil,
        size: WerewolfSwitchSize = .lg
    ) {
        self.isOn = isOn
        self.checked = false
        self.onCheckedChange = nil
        self._storedChecked = State(initialValue: false)
        self.description = AnyView(description)
        self.invalid = invalid
        self.label = AnyView(label)
        self.required = required
        self.requiredText = requiredText
        self.size = size
    }

    public init(
        checked: Bool,
        onCheckedChange: @escaping (Bool) -> Void,
        invalid: Bool = false,
        required: Bool = false,
        requiredText: AnyView? = nil,
        size: WerewolfSwitchSize = .lg
    ) {
        self.isOn = nil
        self.checked = checked
        self.onCheckedChange = onCheckedChange
        self._storedChecked = State(initialValue: false)
        self.description = nil
        self.invalid = invalid
        self.label = nil
        self.required = required
        self.requiredText = requiredText
        self.size = size
    }

    public init<Label: View>(
        checked: Bool,
        onCheckedChange: @escaping (Bool) -> Void,
        label: Label,
        invalid: Bool = false,
        required: Bool = false,
        requiredText: AnyView? = nil,
        size: WerewolfSwitchSize = .lg,
        description: AnyView? = nil
    ) {
        self.isOn = nil
        self.checked = checked
        self.onCheckedChange = onCheckedChange
        self._storedChecked = State(initialValue: false)
        self.description = description
        self.invalid = invalid
        self.label = AnyView(label)
        self.required = required
        self.requiredText = requiredText
        self.size = size
    }

    public init<Label: View, Description: View>(
        checked: Bool,
        onCheckedChange: @escaping (Bool) -> Void,
        label: Label,
        description: Description,
        invalid: Bool = false,
        required: Bool = false,
        requiredText: AnyView? = nil,
        size: WerewolfSwitchSize = .lg
    ) {
        self.isOn = nil
        self.checked = checked
        self.onCheckedChange = onCheckedChange
        self._storedChecked = State(initialValue: false)
        self.description = AnyView(description)
        self.invalid = invalid
        self.label = AnyView(label)
        self.required = required
        self.requiredText = requiredText
        self.size = size
    }

    public init(
        defaultChecked: Bool = false,
        invalid: Bool = false,
        required: Bool = false,
        requiredText: AnyView? = nil,
        size: WerewolfSwitchSize = .lg
    ) {
        self.isOn = nil
        self.checked = false
        self.onCheckedChange = nil
        self._storedChecked = State(initialValue: defaultChecked)
        self.description = nil
        self.invalid = invalid
        self.label = nil
        self.required = required
        self.requiredText = requiredText
        self.size = size
    }

    public init<Label: View>(
        defaultChecked: Bool,
        label: Label,
        invalid: Bool = false,
        required: Bool = false,
        requiredText: AnyView? = nil,
        size: WerewolfSwitchSize = .lg,
        description: AnyView? = nil
    ) {
        self.isOn = nil
        self.checked = false
        self.onCheckedChange = nil
        self._storedChecked = State(initialValue: defaultChecked)
        self.description = description
        self.invalid = invalid
        self.label = AnyView(label)
        self.required = required
        self.requiredText = requiredText
        self.size = size
    }

    public init<Label: View>(
        label: Label,
        defaultChecked: Bool = false,
        invalid: Bool = false,
        required: Bool = false,
        requiredText: AnyView? = nil,
        size: WerewolfSwitchSize = .lg,
        description: AnyView? = nil
    ) {
        self.isOn = nil
        self.checked = false
        self.onCheckedChange = nil
        self._storedChecked = State(initialValue: defaultChecked)
        self.description = description
        self.invalid = invalid
        self.label = AnyView(label)
        self.required = required
        self.requiredText = requiredText
        self.size = size
    }

    public init<Label: View, Description: View>(
        defaultChecked: Bool,
        label: Label,
        description: Description,
        invalid: Bool = false,
        required: Bool = false,
        requiredText: AnyView? = nil,
        size: WerewolfSwitchSize = .lg
    ) {
        self.isOn = nil
        self.checked = false
        self.onCheckedChange = nil
        self._storedChecked = State(initialValue: defaultChecked)
        self.description = AnyView(description)
        self.invalid = invalid
        self.label = AnyView(label)
        self.required = required
        self.requiredText = requiredText
        self.size = size
    }

    public init<Label: View, Description: View>(
        label: Label,
        description: Description,
        defaultChecked: Bool = false,
        invalid: Bool = false,
        required: Bool = false,
        requiredText: AnyView? = nil,
        size: WerewolfSwitchSize = .lg
    ) {
        self.isOn = nil
        self.checked = false
        self.onCheckedChange = nil
        self._storedChecked = State(initialValue: defaultChecked)
        self.description = AnyView(description)
        self.invalid = invalid
        self.label = AnyView(label)
        self.required = required
        self.requiredText = requiredText
        self.size = size
    }

    private var resolvedChecked: Bool {
        if let isOn { return isOn.wrappedValue }
        if onCheckedChange != nil { return checked }
        return storedChecked
    }

    private var toggleBinding: Binding<Bool> {
        if let isOn { return isOn }
        if let onCheckedChange {
            return Binding(get: { checked }, set: onCheckedChange)
        }
        return $storedChecked
    }

    public var body: some View {
        Toggle(isOn: toggleBinding) {
            WerewolfSwitchRendering(checked: resolvedChecked, description: description, invalid: invalid, label: label, required: required, requiredText: requiredText, size: size, isFocused: isFocused, onToggle: { toggleBinding.wrappedValue.toggle() })
        }
        .toggleStyle(WerewolfSwitchToggleStyle())
        .focused($isFocused)
        .werewolfToggleTrait()
        .accessibilityValue(Text(resolvedChecked ? strings.on : strings.off))
        .werewolfInvalid(invalid)
    }
}

private struct WerewolfSwitchRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.layoutDirection) private var layoutDirection
    @State private var isPressed = false
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    let checked: Bool
    let description: AnyView?
    let invalid: Bool
    let label: AnyView?
    let required: Bool
    let requiredText: AnyView?
    let size: WerewolfSwitchSize
    let isFocused: Bool
    let onToggle: () -> Void

    var body: some View {
        HStack(alignment: .top, spacing: rowGap ?? 0) {
            ZStack(alignment: .leading) {
                Circle()
                    .fill(thumbColor ?? .clear)
                    .applying(thumbWidth) { $0.frame(width: $1) }
                    .applying(thumbHeight) { $0.frame(height: $1) }
                    .applying(thumbBoxShadow) { $0.applyingShadows($1) }
                    .applying(thumbOffsetInlineStart) { $0.offset(x: layoutDirection == .rightToLeft ? -$1 : $1) }
            }
            .applying(rootColor) { $0.foregroundStyle($1) }
            .applying(rootWidth) { $0.frame(width: $1, alignment: .leading) }
            .applying(rootHeight) { $0.frame(height: $1) }
            .applying(rootBoxShadow) { $0.werewolfInsetShadow($1, in: rootShape, edge: rootBorderWidth ?? 0) }
            .applying(rootInsetShadow) { $0.werewolfInsetShadow($1, in: rootShape, edge: rootBorderWidth ?? 0) }
            .werewolfTrackBackground(rootShape, color: rootBackgroundColor ?? .clear, heat: checked && isEnabled, theme: t)
            .overlay(rootShape.strokeBorder(rootBorderColor ?? .clear, lineWidth: rootBorderWidth ?? 0))
            .werewolfOverlay(rootOverlay ?? .clear, in: rootShape, active: rootOverlay != nil)
            .applying(rootBoxShadow) { $0.applyingShadows($1) }
            .werewolfPressScale(rootScale != nil)
            .werewolfFocusRing(rootOutlineColor != nil, in: rootShape)
            .animation(rootTransitionTimingFunction.flatMap { easing in rootTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
            if let label {
                VStack(alignment: .leading, spacing: textGap ?? 0) {
                    label
                        .applying(labelFontSize) { $0.werewolfFont(.sans, size: $1, weight: labelFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                        .applying(labelColor) { $0.foregroundStyle($1) }
                    if let description {
                        description
                            .applying(descriptionFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                            .applying(descriptionColor) { $0.foregroundStyle($1) }
                    }
                    Spacer(minLength: 0)
                }
            }
        }
        .onHover { isHovered = $0 }
        .werewolfHitArea()
        .werewolfToggleTap(isPressed: $isPressed, perform: onToggle)
    }

    private var stateKey: [Bool] {
        [isPressed, isHovered, isFocused, isEnabled, checked, invalid]
    }

    private var rowGap: CGFloat? {
        // werewolf:property=row.gap
        return t.spacingSm
    }

    private var rootBackgroundColor: Color? {
        // werewolf:property=root.background-color
        // werewolf:state=checked+disabled
        if checked && !isEnabled {
            return t.colorBackgroundDisabled
        }
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorBackgroundDisabled
        }
        // werewolf:state=checked+pressed
        if checked && isPressed {
            return t.colorAccentDeep
        }
        // werewolf:state=checked+hover
        if checked && isHovered {
            return t.colorAccentDeep
        }
        // werewolf:state=checked
        if checked {
            return t.colorAccentDeep
        }
        // werewolf:state=default
        return t.colorBackgroundTrack
    }

    private var rootBorderColor: Color? {
        // werewolf:property=root.border-color
        // werewolf:state=invalid
        if invalid {
            return t.colorBorderDanger
        }
        // werewolf:state=default
        return nil
    }

    private var rootBorderRadius: CGFloat? {
        // werewolf:property=root.border-radius
        return t.radiusFull
    }

    private var rootBorderWidth: CGFloat? {
        // werewolf:property=root.border-width
        return t.borderWidth
    }

    private var rootBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=root.box-shadow
        // werewolf:state=checked+disabled
        if checked && !isEnabled {
            return nil
        }
        // werewolf:state=checked+pressed
        if checked && isPressed {
            return t.shadowGlowAccent
        }
        // werewolf:state=checked+hover
        if checked && isHovered {
            return t.shadowGlowAccent
        }
        // werewolf:state=checked
        if checked {
            return t.shadowGlowAccent
        }
        // werewolf:state=default
        return nil
    }

    private var rootColor: Color? {
        // werewolf:property=root.color
        // werewolf:state=checked+disabled
        if checked && !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=default
        return nil
    }

    private var rootHeight: CGFloat? {
        // werewolf:property=root.height
        switch size {
        // werewolf:size=md
        case .md:
            return t.sizeElementMd / 2 + 2 * t.borderWidth
        // werewolf:size=lg
        case .lg:
            return t.sizeElementLg / 2 + 2 * t.borderWidth
        // werewolf:size=xl
        case .xl:
            return t.sizeElementXl / 2 + 2 * t.borderWidth
        }
    }

    private var rootInsetShadow: [WerewolfShadowLayer]? {
        // werewolf:property=root.inset-shadow
        // werewolf:state=checked+disabled
        if checked && !isEnabled {
            return nil
        }
        // werewolf:state=disabled
        if !isEnabled {
            return nil
        }
        // werewolf:state=checked+pressed
        if checked && isPressed {
            return nil
        }
        // werewolf:state=checked+hover
        if checked && isHovered {
            return nil
        }
        // werewolf:state=checked
        if checked {
            return nil
        }
        // werewolf:state=default
        return t.shadowInset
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
        // werewolf:state=checked+pressed
        if checked && isPressed {
            return t.colorOverlayPressedOnAccent
        }
        // werewolf:state=checked+hover
        if checked && isHovered {
            return t.colorOverlayHoverOnAccent
        }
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

    private var rootScale: Double? {
        // werewolf:property=root.scale
        // werewolf:state=checked+pressed
        if checked && isPressed {
            return t.scalePressed
        }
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

    private var rootWidth: CGFloat? {
        // werewolf:property=root.width
        switch size {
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

    private var thumbBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=thumb.box-shadow
        // werewolf:state=checked+disabled
        if checked && !isEnabled {
            return nil
        }
        // werewolf:state=disabled
        if !isEnabled {
            return nil
        }
        // werewolf:state=checked+pressed
        if checked && isPressed {
            return t.shadowMed
        }
        // werewolf:state=checked+hover
        if checked && isHovered {
            return t.shadowMed
        }
        // werewolf:state=checked
        if checked {
            return t.shadowMed
        }
        // werewolf:state=default
        return t.shadowLow
    }

    private var thumbColor: Color? {
        // werewolf:property=thumb.color
        // werewolf:state=checked+disabled
        if checked && !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=checked+pressed
        if checked && isPressed {
            return t.colorBackgroundKnob
        }
        // werewolf:state=checked+hover
        if checked && isHovered {
            return t.colorBackgroundKnob
        }
        // werewolf:state=checked
        if checked {
            return t.colorBackgroundKnob
        }
        // werewolf:state=default
        return t.colorTextTertiary
    }

    private var thumbHeight: CGFloat? {
        // werewolf:property=thumb.height
        switch size {
        // werewolf:size=md
        case .md:
            return t.sizeElementMd / 2 - t.spacingXs
        // werewolf:size=lg
        case .lg:
            return t.sizeElementLg / 2 - t.spacingXs
        // werewolf:size=xl
        case .xl:
            return t.sizeElementXl / 2 - t.spacingXs
        }
    }

    private var thumbOffsetInlineStart: CGFloat? {
        // werewolf:property=thumb.offset-inline-start
        switch size {
        // werewolf:size=md
        case .md:
            // werewolf:state=checked+disabled
            if checked && !isEnabled {
                return t.sizeElementMd / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked+pressed
            if checked && isPressed {
                return t.sizeElementMd / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked+hover
            if checked && isHovered {
                return t.sizeElementMd / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked
            if checked {
                return t.sizeElementMd / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=default
            return t.borderWidth + t.spacingXs / 2
        // werewolf:size=lg
        case .lg:
            // werewolf:state=checked+disabled
            if checked && !isEnabled {
                return t.sizeElementLg / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked+pressed
            if checked && isPressed {
                return t.sizeElementLg / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked+hover
            if checked && isHovered {
                return t.sizeElementLg / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked
            if checked {
                return t.sizeElementLg / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=default
            return t.borderWidth + t.spacingXs / 2
        // werewolf:size=xl
        case .xl:
            // werewolf:state=checked+disabled
            if checked && !isEnabled {
                return t.sizeElementXl / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked+pressed
            if checked && isPressed {
                return t.sizeElementXl / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked+hover
            if checked && isHovered {
                return t.sizeElementXl / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked
            if checked {
                return t.sizeElementXl / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=default
            return t.borderWidth + t.spacingXs / 2
        }
    }

    private var thumbWidth: CGFloat? {
        // werewolf:property=thumb.width
        switch size {
        // werewolf:size=md
        case .md:
            return t.sizeElementMd / 2 - t.spacingXs
        // werewolf:size=lg
        case .lg:
            return t.sizeElementLg / 2 - t.spacingXs
        // werewolf:size=xl
        case .xl:
            return t.sizeElementXl / 2 - t.spacingXs
        }
    }

    private var textGap: CGFloat? {
        // werewolf:property=text.gap
        return t.spacingXs
    }

    private var labelColor: Color? {
        // werewolf:property=label.color
        // werewolf:state=checked+disabled
        if checked && !isEnabled {
            return t.colorTextDisabled
        }
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorTextDisabled
        }
        // werewolf:state=default
        return t.colorTextPrimary
    }

    private var labelFontFamily: String? {
        // werewolf:property=label.font-family
        return t.fontFamilySans
    }

    private var labelFontSize: CGFloat? {
        // werewolf:property=label.font-size
        return t.fontSizeSm
    }

    private var labelFontWeight: Double? {
        // werewolf:property=label.font-weight
        return t.fontWeightMedium
    }

    private var descriptionColor: Color? {
        // werewolf:property=description.color
        return t.colorTextSecondary
    }

    private var descriptionFontFamily: String? {
        // werewolf:property=description.font-family
        return t.fontFamilySans
    }

    private var descriptionFontSize: CGFloat? {
        // werewolf:property=description.font-size
        return t.fontSizeSm
    }

    private var rootShape: some InsettableShape {
        Capsule()
    }
}

private struct WerewolfSwitchToggleStyle: ToggleStyle {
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
