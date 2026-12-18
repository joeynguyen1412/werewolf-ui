// Generated file, must not be edited by hand. Source: components/radio-group.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfRadioGroupOrientation {
    case vertical
    case horizontal
}

fileprivate struct WerewolfRadioGroupSelection {
    let value: String?
    let select: (String) -> Void
}

private struct WerewolfRadioGroupKey: EnvironmentKey {
    static let defaultValue = WerewolfRadioGroupSelection(value: nil, select: { _ in })
}

private extension EnvironmentValues {
    var werewolfRadioGroup: WerewolfRadioGroupSelection {
        get { self[WerewolfRadioGroupKey.self] }
        set { self[WerewolfRadioGroupKey.self] = newValue }
    }
}

public struct WerewolfRadioGroup<ItemsContent: View>: View {
    @State private var storedValue: String?
    private let value: String?
    private let onValueChange: ((String) -> Void)?
    private let orientation: WerewolfRadioGroupOrientation
    private let items: ItemsContent

    public init(
        value: String?,
        onValueChange: @escaping (String) -> Void,
        orientation: WerewolfRadioGroupOrientation = .vertical,
        @ViewBuilder items: () -> ItemsContent
    ) {
        self.value = value
        self.onValueChange = onValueChange
        self._storedValue = State(initialValue: nil)
        self.orientation = orientation
        self.items = items()
    }

    public init(
        defaultValue: String? = nil,
        orientation: WerewolfRadioGroupOrientation = .vertical,
        @ViewBuilder items: () -> ItemsContent
    ) {
        self.value = nil
        self.onValueChange = nil
        self._storedValue = State(initialValue: defaultValue)
        self.orientation = orientation
        self.items = items()
    }

    private var resolvedValue: String? {
        if onValueChange != nil { return value }
        return storedValue
    }

    private func select(_ picked: String) {
        if let onValueChange { onValueChange(picked) }
        else { storedValue = picked }
    }

    public var body: some View {
        WerewolfRadioGroupRendering(orientation: orientation, isPressed: false, items: items)
            .environment(\.werewolfRadioGroup, WerewolfRadioGroupSelection(value: resolvedValue, select: select))
            .accessibilityElement(children: .contain)
    }
}

private struct WerewolfRadioGroupRendering<ItemsContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    let orientation: WerewolfRadioGroupOrientation
    let isPressed: Bool
    let items: ItemsContent

    var body: some View {
        VStack(alignment: .leading, spacing: rootGap ?? 0) {
            if orientation == .vertical {
                VStack(alignment: .leading, spacing: rootGap ?? 0) {
                    items
                }
            }
            if orientation == .horizontal {
                HStack(alignment: .top, spacing: rootColumnGap ?? 0) {
                    items
                }
            }
        }
    }

    private var rootColumnGap: CGFloat? {
        // werewolf:property=root.column-gap
        switch orientation {
        // werewolf:orientation=vertical
        case .vertical:
            return nil
        // werewolf:orientation=horizontal
        case .horizontal:
            return t.spacingLg
        }
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        switch orientation {
        // werewolf:orientation=vertical
        case .vertical:
            return t.spacingMd
        // werewolf:orientation=horizontal
        case .horizontal:
            return nil
        }
    }
}

public struct WerewolfRadioGroupItem: View {
    @Environment(\.werewolfRadioGroup) private var selection
    @Environment(\.werewolfStrings) private var strings
    @FocusState private var isFocused: Bool
    private let value: String
    private let description: AnyView?
    private let invalid: Bool
    private let label: AnyView?

    public init(
        value: String,
        invalid: Bool = false
    ) {
        self.value = value
        self.description = nil
        self.invalid = invalid
        self.label = nil
    }

    public init<Label: View>(
        value: String,
        label: Label,
        invalid: Bool = false,
        description: AnyView? = nil
    ) {
        self.value = value
        self.description = description
        self.invalid = invalid
        self.label = AnyView(label)
    }

    public init<Label: View, Description: View>(
        value: String,
        label: Label,
        description: Description,
        invalid: Bool = false
    ) {
        self.value = value
        self.description = AnyView(description)
        self.invalid = invalid
        self.label = AnyView(label)
    }

    private var checked: Bool {
        selection.value == value
    }

    public var body: some View {
        Toggle(isOn: Binding(get: { checked }, set: { _ in selection.select(value) })) {
            WerewolfRadioGroupItemRendering(checked: checked, description: description, invalid: invalid, label: label, isFocused: isFocused, onToggle: { selection.select(value) })
        }
        .toggleStyle(WerewolfRadioGroupItemToggleStyle())
        .focused($isFocused)
        .accessibilityAddTraits(checked ? .isSelected : [])
        .accessibilityValue(Text(checked ? strings.selected : strings.notSelected))
        .werewolfInvalid(invalid)
    }
}

private struct WerewolfRadioGroupItemRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @State private var isPressed = false
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    let checked: Bool
    let description: AnyView?
    let invalid: Bool
    let label: AnyView?
    let isFocused: Bool
    let onToggle: () -> Void

    var body: some View {
        HStack(alignment: .top, spacing: rowGap ?? 0) {
            ZStack(alignment: .center) {
                if checked {
                    Circle()
                        .fill(indicatorBackgroundColor ?? .clear)
                        .applying(indicatorWidth) { $0.frame(width: $1) }
                        .applying(indicatorHeight) { $0.frame(height: $1) }
                        .applying(indicatorBoxShadow) { $0.applyingShadows($1) }
                        .animation(indicatorTransitionTimingFunction.flatMap { easing in indicatorTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
                }
            }
            .applying(itemColor) { $0.foregroundStyle($1) }
            .applying(itemWidth) { $0.frame(width: $1) }
            .applying(itemHeight) { $0.frame(height: $1) }
            .frame(maxWidth: itemWidth == nil ? .infinity : nil)
            .background(itemShape.fill(itemBackgroundColor ?? .clear))
            .overlay(itemShape.strokeBorder(itemBorderColor ?? .clear, lineWidth: itemBorderWidth ?? 0))
            .werewolfOverlay(itemOverlay ?? .clear, in: itemShape, active: itemOverlay != nil)
            .werewolfPressScale(itemScale != nil)
            .werewolfFocusRing(itemOutlineColor != nil, in: itemShape)
            .animation(itemTransitionTimingFunction.flatMap { easing in itemTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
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

    private var itemBackgroundColor: Color? {
        // werewolf:property=item.background-color
        // werewolf:state=checked+disabled
        if checked && !isEnabled {
            return t.colorBackgroundDisabled
        }
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorBackgroundDisabled
        }
        // werewolf:state=default
        return nil
    }

    private var itemBorderColor: Color? {
        // werewolf:property=item.border-color
        // werewolf:state=checked+disabled
        if checked && !isEnabled {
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
        // werewolf:state=default
        return t.colorBorderControl
    }

    private var itemBorderRadius: CGFloat? {
        // werewolf:property=item.border-radius
        return t.radiusFull
    }

    private var itemBorderWidth: CGFloat? {
        // werewolf:property=item.border-width
        return t.borderWidth
    }

    private var itemColor: Color? {
        // werewolf:property=item.color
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

    private var itemHeight: CGFloat? {
        // werewolf:property=item.height
        return t.spacingXl
    }

    private var itemOutlineColor: Color? {
        // werewolf:property=item.outline-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var itemOutlineOffset: CGFloat? {
        // werewolf:property=item.outline-offset
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var itemOutlineWidth: CGFloat? {
        // werewolf:property=item.outline-width
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineWidthFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var itemOverlay: Color? {
        // werewolf:property=item.overlay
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

    private var itemScale: Double? {
        // werewolf:property=item.scale
        // werewolf:state=pressed
        if isPressed {
            return t.scalePressed
        }
        // werewolf:state=default
        return nil
    }

    private var itemTransitionDuration: TimeInterval? {
        // werewolf:property=item.transition-duration
        return t.durationFast
    }

    private var itemTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=item.transition-timing-function
        return t.easeStandard
    }

    private var itemWidth: CGFloat? {
        // werewolf:property=item.width
        return t.spacingXl
    }

    private var indicatorBackgroundColor: Color? {
        // werewolf:property=indicator.background-color
        // werewolf:state=checked+disabled
        if checked && !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=default
        return t.colorAccentHot
    }

    private var indicatorBorderRadius: CGFloat? {
        // werewolf:property=indicator.border-radius
        return t.radiusFull
    }

    private var indicatorBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=indicator.box-shadow
        // werewolf:state=checked+disabled
        if checked && !isEnabled {
            return nil
        }
        // werewolf:state=disabled
        if !isEnabled {
            return nil
        }
        // werewolf:state=default
        return t.shadowGlowAccent
    }

    private var indicatorHeight: CGFloat? {
        // werewolf:property=indicator.height
        return t.spacingSm + t.spacing2xs
    }

    private var indicatorTransitionDuration: TimeInterval? {
        // werewolf:property=indicator.transition-duration
        return t.durationTactile
    }

    private var indicatorTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=indicator.transition-timing-function
        return t.easeTactile
    }

    private var indicatorWidth: CGFloat? {
        // werewolf:property=indicator.width
        return t.spacingSm + t.spacing2xs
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

    private var itemShape: some InsettableShape {
        Capsule()
    }

    private var indicatorShape: some InsettableShape {
        Capsule()
    }
}

private struct WerewolfRadioGroupItemToggleStyle: ToggleStyle {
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
