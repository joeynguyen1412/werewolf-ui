// Generated file, must not be edited by hand. Source: components/checkbox.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public struct WerewolfCheckbox: View {
    @Environment(\.werewolfStrings) private var strings
    @FocusState private var isFocused: Bool
    @State private var storedChecked: Bool
    @State private var storedIndeterminate: Bool
    private let isOn: Binding<Bool>?
    private let checked: Bool
    private let onCheckedChange: ((Bool) -> Void)?
    private let description: AnyView?
    private let indeterminate: Bool
    private let invalid: Bool
    private let label: AnyView?
    private let required: Bool

    public init(
        isOn: Binding<Bool>,
        indeterminate: Bool = false,
        invalid: Bool = false,
        required: Bool = false
    ) {
        self.isOn = isOn
        self.checked = false
        self.onCheckedChange = nil
        self._storedChecked = State(initialValue: false)
        self._storedIndeterminate = State(initialValue: indeterminate)
        self.description = nil
        self.indeterminate = indeterminate
        self.invalid = invalid
        self.label = nil
        self.required = required
    }

    public init<Label: View>(
        isOn: Binding<Bool>,
        label: Label,
        indeterminate: Bool = false,
        invalid: Bool = false,
        required: Bool = false,
        description: AnyView? = nil
    ) {
        self.isOn = isOn
        self.checked = false
        self.onCheckedChange = nil
        self._storedChecked = State(initialValue: false)
        self._storedIndeterminate = State(initialValue: indeterminate)
        self.description = description
        self.indeterminate = indeterminate
        self.invalid = invalid
        self.label = AnyView(label)
        self.required = required
    }

    public init<Label: View, Description: View>(
        isOn: Binding<Bool>,
        label: Label,
        description: Description,
        indeterminate: Bool = false,
        invalid: Bool = false,
        required: Bool = false
    ) {
        self.isOn = isOn
        self.checked = false
        self.onCheckedChange = nil
        self._storedChecked = State(initialValue: false)
        self._storedIndeterminate = State(initialValue: indeterminate)
        self.description = AnyView(description)
        self.indeterminate = indeterminate
        self.invalid = invalid
        self.label = AnyView(label)
        self.required = required
    }

    public init(
        checked: Bool,
        onCheckedChange: @escaping (Bool) -> Void,
        indeterminate: Bool = false,
        invalid: Bool = false,
        required: Bool = false
    ) {
        self.isOn = nil
        self.checked = checked
        self.onCheckedChange = onCheckedChange
        self._storedChecked = State(initialValue: false)
        self._storedIndeterminate = State(initialValue: indeterminate)
        self.description = nil
        self.indeterminate = indeterminate
        self.invalid = invalid
        self.label = nil
        self.required = required
    }

    public init<Label: View>(
        checked: Bool,
        onCheckedChange: @escaping (Bool) -> Void,
        label: Label,
        indeterminate: Bool = false,
        invalid: Bool = false,
        required: Bool = false,
        description: AnyView? = nil
    ) {
        self.isOn = nil
        self.checked = checked
        self.onCheckedChange = onCheckedChange
        self._storedChecked = State(initialValue: false)
        self._storedIndeterminate = State(initialValue: indeterminate)
        self.description = description
        self.indeterminate = indeterminate
        self.invalid = invalid
        self.label = AnyView(label)
        self.required = required
    }

    public init<Label: View, Description: View>(
        checked: Bool,
        onCheckedChange: @escaping (Bool) -> Void,
        label: Label,
        description: Description,
        indeterminate: Bool = false,
        invalid: Bool = false,
        required: Bool = false
    ) {
        self.isOn = nil
        self.checked = checked
        self.onCheckedChange = onCheckedChange
        self._storedChecked = State(initialValue: false)
        self._storedIndeterminate = State(initialValue: indeterminate)
        self.description = AnyView(description)
        self.indeterminate = indeterminate
        self.invalid = invalid
        self.label = AnyView(label)
        self.required = required
    }

    public init(
        defaultChecked: Bool = false,
        indeterminate: Bool = false,
        invalid: Bool = false,
        required: Bool = false
    ) {
        self.isOn = nil
        self.checked = false
        self.onCheckedChange = nil
        self._storedChecked = State(initialValue: defaultChecked)
        self._storedIndeterminate = State(initialValue: indeterminate)
        self.description = nil
        self.indeterminate = indeterminate
        self.invalid = invalid
        self.label = nil
        self.required = required
    }

    public init<Label: View>(
        defaultChecked: Bool,
        label: Label,
        indeterminate: Bool = false,
        invalid: Bool = false,
        required: Bool = false,
        description: AnyView? = nil
    ) {
        self.isOn = nil
        self.checked = false
        self.onCheckedChange = nil
        self._storedChecked = State(initialValue: defaultChecked)
        self._storedIndeterminate = State(initialValue: indeterminate)
        self.description = description
        self.indeterminate = indeterminate
        self.invalid = invalid
        self.label = AnyView(label)
        self.required = required
    }

    public init<Label: View>(
        label: Label,
        defaultChecked: Bool = false,
        indeterminate: Bool = false,
        invalid: Bool = false,
        required: Bool = false,
        description: AnyView? = nil
    ) {
        self.isOn = nil
        self.checked = false
        self.onCheckedChange = nil
        self._storedChecked = State(initialValue: defaultChecked)
        self._storedIndeterminate = State(initialValue: indeterminate)
        self.description = description
        self.indeterminate = indeterminate
        self.invalid = invalid
        self.label = AnyView(label)
        self.required = required
    }

    public init<Label: View, Description: View>(
        defaultChecked: Bool,
        label: Label,
        description: Description,
        indeterminate: Bool = false,
        invalid: Bool = false,
        required: Bool = false
    ) {
        self.isOn = nil
        self.checked = false
        self.onCheckedChange = nil
        self._storedChecked = State(initialValue: defaultChecked)
        self._storedIndeterminate = State(initialValue: indeterminate)
        self.description = AnyView(description)
        self.indeterminate = indeterminate
        self.invalid = invalid
        self.label = AnyView(label)
        self.required = required
    }

    public init<Label: View, Description: View>(
        label: Label,
        description: Description,
        defaultChecked: Bool = false,
        indeterminate: Bool = false,
        invalid: Bool = false,
        required: Bool = false
    ) {
        self.isOn = nil
        self.checked = false
        self.onCheckedChange = nil
        self._storedChecked = State(initialValue: defaultChecked)
        self._storedIndeterminate = State(initialValue: indeterminate)
        self.description = AnyView(description)
        self.indeterminate = indeterminate
        self.invalid = invalid
        self.label = AnyView(label)
        self.required = required
    }

    private var resolvedChecked: Bool {
        if let isOn { return isOn.wrappedValue }
        if onCheckedChange != nil { return checked }
        return storedChecked
    }

    private var resolvedIndeterminate: Bool {
        if isOn != nil || onCheckedChange != nil { return indeterminate }
        return storedIndeterminate
    }

    private var toggleBinding: Binding<Bool> {
        if let isOn { return isOn }
        if let onCheckedChange {
            return Binding(get: { checked }, set: onCheckedChange)
        }
        return Binding(get: { storedChecked }, set: { storedChecked = $0; storedIndeterminate = false })
    }

    public var body: some View {
        Toggle(isOn: toggleBinding) {
            WerewolfCheckboxRendering(checked: resolvedChecked && !resolvedIndeterminate, description: description, indeterminate: resolvedIndeterminate, invalid: invalid, label: label, required: required, isFocused: isFocused, onToggle: { toggleBinding.wrappedValue = resolvedIndeterminate ? true : !toggleBinding.wrappedValue })
        }
        .toggleStyle(WerewolfCheckboxToggleStyle())
        .focused($isFocused)
        .werewolfToggleTrait()
        .accessibilityValue(Text(resolvedIndeterminate ? strings.mixed : resolvedChecked ? strings.checked : strings.unchecked))
        .werewolfInvalid(invalid)
    }
}

private struct WerewolfCheckboxRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.werewolfIcons) private var werewolfIcons
    @State private var isPressed = false
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    let checked: Bool
    let description: AnyView?
    let indeterminate: Bool
    let invalid: Bool
    let label: AnyView?
    let required: Bool
    let isFocused: Bool
    let onToggle: () -> Void

    var body: some View {
        HStack(alignment: .top, spacing: rowGap ?? 0) {
            ZStack(alignment: .center) {
                if checked {
                    werewolfIcons.check
                        .resizable()
                        .scaledToFit()
                        .frame(width: iconWidth ?? 0, height: iconHeight ?? 0)
                        .foregroundStyle(iconColor ?? .clear)
                        .accessibilityHidden(true)
                }
                if indeterminate {
                    werewolfIcons.minus
                        .resizable()
                        .scaledToFit()
                        .frame(width: iconWidth ?? 0, height: iconHeight ?? 0)
                        .foregroundStyle(iconColor ?? .clear)
                        .accessibilityHidden(true)
                }
            }
            .applying(rootWidth) { $0.frame(width: $1) }
            .applying(rootHeight) { $0.frame(height: $1) }
            .frame(maxWidth: rootWidth == nil ? .infinity : nil)
            .applying(rootBoxShadow) { $0.werewolfInsetShadow($1, in: rootShape, edge: rootBorderWidth ?? 0) }
            .applying(rootInsetShadow) { $0.werewolfInsetShadow($1, in: rootShape, edge: rootBorderWidth ?? 0) }
            .background(rootShape.fill(rootBackgroundColor ?? .clear))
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
        [isPressed, isHovered, isFocused, isEnabled, checked]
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
        // werewolf:state=indeterminate+disabled
        if indeterminate && !isEnabled {
            return t.colorBackgroundDisabled
        }
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorBackgroundDisabled
        }
        // werewolf:state=checked+pressed
        if checked && isPressed {
            return t.colorAccent
        }
        // werewolf:state=indeterminate+pressed
        if indeterminate && isPressed {
            return t.colorAccent
        }
        // werewolf:state=checked+hover
        if checked && isHovered {
            return t.colorAccent
        }
        // werewolf:state=indeterminate+hover
        if indeterminate && isHovered {
            return t.colorAccent
        }
        // werewolf:state=checked
        if checked {
            return t.colorAccent
        }
        // werewolf:state=indeterminate
        if indeterminate {
            return t.colorAccent
        }
        // werewolf:state=default
        return t.colorBackgroundSunken
    }

    private var rootBorderColor: Color? {
        // werewolf:property=root.border-color
        // werewolf:state=checked+disabled
        if checked && !isEnabled {
            return nil
        }
        // werewolf:state=indeterminate+disabled
        if indeterminate && !isEnabled {
            return nil
        }
        // werewolf:state=disabled
        if !isEnabled {
            return nil
        }
        // werewolf:state=invalid
        if invalid {
            return t.colorBorderDanger
        }
        // werewolf:state=checked+pressed
        if checked && isPressed {
            return nil
        }
        // werewolf:state=indeterminate+pressed
        if indeterminate && isPressed {
            return nil
        }
        // werewolf:state=checked+hover
        if checked && isHovered {
            return nil
        }
        // werewolf:state=indeterminate+hover
        if indeterminate && isHovered {
            return nil
        }
        // werewolf:state=hover
        if isHovered {
            return t.colorBorderStrong
        }
        // werewolf:state=checked
        if checked {
            return nil
        }
        // werewolf:state=indeterminate
        if indeterminate {
            return nil
        }
        // werewolf:state=default
        return t.colorBorderControl
    }

    private var rootBorderRadius: CGFloat? {
        // werewolf:property=root.border-radius
        return t.radiusInner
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
        // werewolf:state=indeterminate+disabled
        if indeterminate && !isEnabled {
            return nil
        }
        // werewolf:state=checked+pressed
        if checked && isPressed {
            return t.shadowGlowAccent
        }
        // werewolf:state=indeterminate+pressed
        if indeterminate && isPressed {
            return t.shadowGlowAccent
        }
        // werewolf:state=checked+hover
        if checked && isHovered {
            return t.shadowGlowAccent
        }
        // werewolf:state=indeterminate+hover
        if indeterminate && isHovered {
            return t.shadowGlowAccent
        }
        // werewolf:state=checked
        if checked {
            return t.shadowGlowAccent
        }
        // werewolf:state=indeterminate
        if indeterminate {
            return t.shadowGlowAccent
        }
        // werewolf:state=default
        return nil
    }

    private var rootHeight: CGFloat? {
        // werewolf:property=root.height
        return t.spacingLg + t.spacingXs
    }

    private var rootInsetShadow: [WerewolfShadowLayer]? {
        // werewolf:property=root.inset-shadow
        // werewolf:state=checked+disabled
        if checked && !isEnabled {
            return nil
        }
        // werewolf:state=indeterminate+disabled
        if indeterminate && !isEnabled {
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
        // werewolf:state=indeterminate+pressed
        if indeterminate && isPressed {
            return nil
        }
        // werewolf:state=checked+hover
        if checked && isHovered {
            return nil
        }
        // werewolf:state=indeterminate+hover
        if indeterminate && isHovered {
            return nil
        }
        // werewolf:state=checked
        if checked {
            return nil
        }
        // werewolf:state=indeterminate
        if indeterminate {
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
        // werewolf:state=indeterminate+pressed
        if indeterminate && isPressed {
            return t.colorOverlayPressedOnAccent
        }
        // werewolf:state=checked+hover
        if checked && isHovered {
            return t.colorOverlayHoverOnAccent
        }
        // werewolf:state=indeterminate+hover
        if indeterminate && isHovered {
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
        // werewolf:state=indeterminate+pressed
        if indeterminate && isPressed {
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
        return t.spacingLg + t.spacingXs
    }

    private var iconColor: Color? {
        // werewolf:property=icon.color
        // werewolf:state=checked+disabled
        if checked && !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=indeterminate+disabled
        if indeterminate && !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=default
        return t.colorIconOnAccent
    }

    private var iconHeight: CGFloat? {
        // werewolf:property=icon.height
        return t.sizeIconMd
    }

    private var iconWidth: CGFloat? {
        // werewolf:property=icon.width
        return t.sizeIconMd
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
        // werewolf:state=indeterminate+disabled
        if indeterminate && !isEnabled {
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
        WerewolfRoundedRectangle(cornerRadius: rootBorderRadius ?? 0, theme: t)
    }
}

private struct WerewolfCheckboxToggleStyle: ToggleStyle {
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
