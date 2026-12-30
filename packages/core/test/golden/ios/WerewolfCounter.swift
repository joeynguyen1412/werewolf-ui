// Generated file, must not be edited by hand. Source: components/counter.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfCounterSize {
    case sm
    case md
    case lg
    case xl
}

public struct WerewolfCounter: View {
    @Environment(\.werewolfStrings) private var strings
    @State private var storedValue: Double
    private let isControlled: Bool
    private let value: Double
    private let onValueChange: ((Double) -> Void)?
    private let min: Double
    private let max: Double?
    private let step: Double
    private let decrementLabel: String?
    private let incrementLabel: String?
    private let invalid: Bool
    private let readOnly: Bool
    private let size: WerewolfCounterSize

    public init(
        value: Double,
        onValueChange: @escaping (Double) -> Void,
        min: Double = 0,
        max: Double? = nil,
        step: Double = 1,
        decrementLabel: String? = nil,
        incrementLabel: String? = nil,
        invalid: Bool = false,
        readOnly: Bool = false,
        size: WerewolfCounterSize = .md
    ) {
        self.isControlled = true
        self.value = value
        self.onValueChange = onValueChange
        self._storedValue = State(initialValue: value)
        self.min = min
        self.max = max
        self.step = step
        self.decrementLabel = decrementLabel
        self.incrementLabel = incrementLabel
        self.invalid = invalid
        self.readOnly = readOnly
        self.size = size
    }

    public init(
        defaultValue: Double = 0,
        onValueChange: ((Double) -> Void)? = nil,
        min: Double = 0,
        max: Double? = nil,
        step: Double = 1,
        decrementLabel: String? = nil,
        incrementLabel: String? = nil,
        invalid: Bool = false,
        readOnly: Bool = false,
        size: WerewolfCounterSize = .md
    ) {
        self.isControlled = false
        self.value = 0
        self.onValueChange = onValueChange
        self._storedValue = State(initialValue: Swift.max(min, max.map { Swift.min(defaultValue, $0) } ?? defaultValue))
        self.min = min
        self.max = max
        self.step = step
        self.decrementLabel = decrementLabel
        self.incrementLabel = incrementLabel
        self.invalid = invalid
        self.readOnly = readOnly
        self.size = size
    }

    private var resolvedValue: Double {
        isControlled ? value : storedValue
    }

    private func commit(_ direction: Double) {
        let moved = min + ((resolvedValue + direction * step - min) / step).rounded() * step
        let capped = max.map { Swift.min(moved, $0) } ?? moved
        let next = Swift.max(capped, min)
        guard next != resolvedValue else { return }
        if !isControlled { storedValue = next }
        onValueChange?(next)
    }

    public var body: some View {
        WerewolfCounterRendering(decrementLabel: decrementLabel ?? strings.decrease, incrementLabel: incrementLabel ?? strings.increase, invalid: invalid, readOnly: readOnly, size: size, current: resolvedValue, atMin: resolvedValue <= min, atMax: max.map { resolvedValue >= $0 } ?? false, onStep: { commit($0) })
        .werewolfInvalid(invalid)
    }
}

private struct WerewolfCounterRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.werewolfIcons) private var werewolfIcons
    @State private var isHovered = false
    @FocusState private var isFocused: Bool
    private let motion = WerewolfMotion()

    let decrementLabel: String
    let incrementLabel: String
    let invalid: Bool
    let readOnly: Bool
    let size: WerewolfCounterSize
    let current: Double
    let atMin: Bool
    let atMax: Bool
    let onStep: (Double) -> Void

    var body: some View {
        HStack(alignment: .center, spacing: rootGap ?? 0) {
            if !readOnly {
                WerewolfCounterDecrement(size: size, action: { onStep(-1) })
                    .disabled(atMin)
                    .accessibilityLabel(decrementLabel)
            }
            Text(formattedValue)
                .applying(inputFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                .applying(inputColor) { $0.foregroundStyle($1) }
                .applying(inputMinWidth) { $0.frame(minWidth: $1) }
                .monospacedDigit()
                .accessibilityAdjustableAction { stepFromAccessibility($0) }
            if !readOnly {
                WerewolfCounterIncrement(size: size, action: { onStep(1) })
                    .disabled(atMax)
                    .accessibilityLabel(incrementLabel)
            }
        }
        .applying(rootFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
        .applying(rootColor) { $0.foregroundStyle($1) }
        .applying(rootPadding) { $0.padding($1) }
        .applying(rootHeight) { $0.frame(minHeight: $1) }
        .werewolfInsetShadow(rootBoxShadow ?? [], in: rootShape, edge: rootBorderWidth ?? 0)
        .background(rootShape.fill(rootBackgroundColor ?? .clear))
        .clipShape(rootShape)
        .werewolfBorder(rootBorderColor ?? .clear, width: rootBorderWidth ?? 0, dashed: !isEnabled, in: rootShape)
        .applyingShadows(rootBoxShadow)
        .werewolfRing(rootRingColor, width: rootRingWidth, in: rootShape)
        .onHover { isHovered = $0 }
        .keyboardFocus($isFocused)
        .animation(rootTransitionTimingFunction.flatMap { easing in rootTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
        .accessibilityElement(children: .contain)
    }

    private var stateKey: [Bool] {
        [isHovered, isFocused, isEnabled]
    }

    private var rootBackgroundColor: Color? {
        // werewolf:property=root.background-color
        // werewolf:state=disabled
        if !isEnabled {
            return nil
        }
        // werewolf:state=read-only
        if readOnly {
            return t.colorBackgroundSurface
        }
        // werewolf:state=default
        return t.colorBackgroundWell
    }

    private var rootBorderColor: Color? {
        // werewolf:property=root.border-color
        // werewolf:state=invalid
        if invalid {
            return t.colorBorderDanger
        }
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorFocusRing
        }
        // werewolf:state=hover
        if isHovered {
            return t.colorBorderControl
        }
        // werewolf:state=default
        return t.colorBorderStrong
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
        // werewolf:state=focus-visible
        if isFocused {
            return t.shadowGlowAccent
        }
        // werewolf:state=default
        return nil
    }

    private var rootColor: Color? {
        // werewolf:property=root.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorTextDisabled
        }
        // werewolf:state=default
        return t.colorTextPrimary
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }

    private var rootFontSize: CGFloat? {
        // werewolf:property=root.font-size
        return t.fontSizeInput
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        return t.spacing2xs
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

    private var rootPadding: CGFloat? {
        // werewolf:property=root.padding
        return t.spacing2xs + t.borderWidth
    }

    private var rootRingColor: Color? {
        // werewolf:property=root.ring-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorBorder
        }
        // werewolf:state=default
        return nil
    }

    private var rootRingWidth: CGFloat? {
        // werewolf:property=root.ring-width
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineOffsetFocusRing + t.outlineWidthFocusRing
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

    private var inputColor: Color? {
        // werewolf:property=input.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorTextDisabled
        }
        // werewolf:state=read-only
        if readOnly {
            return t.colorTextSecondary
        }
        // werewolf:state=default
        return t.colorTextPrimary
    }

    private var inputFontFamily: String? {
        // werewolf:property=input.font-family
        return t.fontFamilySans
    }

    private var inputFontSize: CGFloat? {
        // werewolf:property=input.font-size
        return t.fontSizeInput
    }

    private var inputMinWidth: CGFloat? {
        // werewolf:property=input.min-width
        return t.spacing3xl
    }

    private var formattedValue: String {
        current.rounded() == current && abs(current) < 1e15 ? String(Int(current)) : String(current)
    }

    private func stepFromAccessibility(_ direction: AccessibilityAdjustmentDirection) {
        guard !readOnly else { return }
        switch direction {
        case .increment: if !atMax { onStep(1) }
        case .decrement: if !atMin { onStep(-1) }
        @unknown default: break
        }
    }

    private var rootShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: rootBorderRadius ?? 0, theme: t)
    }
}

private struct WerewolfCounterDecrement: View {
    @FocusState private var isFocused: Bool
    private let size: WerewolfCounterSize
    private let action: () -> Void

    public init(
        size: WerewolfCounterSize = .md,
        action: @escaping () -> Void
    ) {
        self.size = size
        self.action = action
    }

    public var body: some View {
        Button(action: action) {
            EmptyView()
        }
        .buttonStyle(WerewolfCounterDecrementButtonStyle(size: size, isFocused: isFocused))
        .focused($isFocused)
    }
}

private struct WerewolfCounterDecrementButtonStyle: ButtonStyle {
    let size: WerewolfCounterSize
    let isFocused: Bool

    func makeBody(configuration: Configuration) -> some View {
        WerewolfCounterDecrementRendering(size: size, isFocused: isFocused, isPressed: configuration.isPressed)
    }
}

private struct WerewolfCounterDecrementRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.werewolfIcons) private var werewolfIcons
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    let size: WerewolfCounterSize
    let isFocused: Bool
    let isPressed: Bool

    var body: some View {
        HStack(alignment: .center) {
            werewolfIcons.minus
                .resizable()
                .scaledToFit()
                .frame(width: decrementIconWidth ?? 0, height: decrementIconHeight ?? 0)
                .foregroundStyle(decrementIconColor ?? .clear)
                .accessibilityHidden(true)
        }
        .applying(decrementColor) { $0.foregroundStyle($1) }
        .applying(decrementWidth) { $0.frame(width: $1) }
        .applying(decrementHeight) { $0.frame(height: $1) }
        .background(decrementShape.fill(decrementBackgroundColor ?? .clear))
        .werewolfOverlay(decrementOverlay ?? .clear, in: decrementShape, active: decrementOverlay != nil)
        .werewolfPressScale(decrementScale != nil)
        .werewolfFocusRing(decrementOutlineColor != nil, in: decrementShape)
        .onHover { isHovered = $0 }
        .animation(decrementTransitionTimingFunction.flatMap { easing in decrementTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
        .werewolfHitArea()
    }

    private var stateKey: [Bool] {
        [isPressed, isHovered, isFocused, isEnabled]
    }

    private var decrementBackgroundColor: Color? {
        // werewolf:property=decrement.background-color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorBackgroundDisabled
        }
        // werewolf:state=default
        return t.colorAccentMuted
    }

    private var decrementBorderRadius: CGFloat? {
        // werewolf:property=decrement.border-radius
        return t.radiusElement - t.spacing2xs - t.borderWidth
    }

    private var decrementColor: Color? {
        // werewolf:property=decrement.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=default
        return t.colorTextOnMuted
    }

    private var decrementHeight: CGFloat? {
        // werewolf:property=decrement.height
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.sizeElementSm - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=md
        case .md:
            return t.sizeElementMd - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=lg
        case .lg:
            return t.sizeElementLg - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=xl
        case .xl:
            return t.sizeElementXl - t.spacing2xs * 2 - t.borderWidth * 2
        }
    }

    private var decrementOutlineColor: Color? {
        // werewolf:property=decrement.outline-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var decrementOutlineOffset: CGFloat? {
        // werewolf:property=decrement.outline-offset
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var decrementOutlineWidth: CGFloat? {
        // werewolf:property=decrement.outline-width
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineWidthFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var decrementOverlay: Color? {
        // werewolf:property=decrement.overlay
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

    private var decrementScale: Double? {
        // werewolf:property=decrement.scale
        // werewolf:state=pressed
        if isPressed {
            return t.scalePressed
        }
        // werewolf:state=default
        return nil
    }

    private var decrementTransitionDuration: TimeInterval? {
        // werewolf:property=decrement.transition-duration
        return t.durationFast
    }

    private var decrementTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=decrement.transition-timing-function
        return t.easeStandard
    }

    private var decrementWidth: CGFloat? {
        // werewolf:property=decrement.width
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.sizeElementSm - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=md
        case .md:
            return t.sizeElementMd - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=lg
        case .lg:
            return t.sizeElementLg - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=xl
        case .xl:
            return t.sizeElementXl - t.spacing2xs * 2 - t.borderWidth * 2
        }
    }

    private var decrementIconColor: Color? {
        // werewolf:property=decrementIcon.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=default
        return t.colorTextOnMuted
    }

    private var decrementIconHeight: CGFloat? {
        // werewolf:property=decrementIcon.height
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

    private var decrementIconWidth: CGFloat? {
        // werewolf:property=decrementIcon.width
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

    private var decrementShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: decrementBorderRadius ?? 0, theme: t)
    }
}

private struct WerewolfCounterIncrement: View {
    @FocusState private var isFocused: Bool
    private let size: WerewolfCounterSize
    private let action: () -> Void

    public init(
        size: WerewolfCounterSize = .md,
        action: @escaping () -> Void
    ) {
        self.size = size
        self.action = action
    }

    public var body: some View {
        Button(action: action) {
            EmptyView()
        }
        .buttonStyle(WerewolfCounterIncrementButtonStyle(size: size, isFocused: isFocused))
        .focused($isFocused)
    }
}

private struct WerewolfCounterIncrementButtonStyle: ButtonStyle {
    let size: WerewolfCounterSize
    let isFocused: Bool

    func makeBody(configuration: Configuration) -> some View {
        WerewolfCounterIncrementRendering(size: size, isFocused: isFocused, isPressed: configuration.isPressed)
    }
}

private struct WerewolfCounterIncrementRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.werewolfIcons) private var werewolfIcons
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    let size: WerewolfCounterSize
    let isFocused: Bool
    let isPressed: Bool

    var body: some View {
        HStack(alignment: .center) {
            werewolfIcons.plus
                .resizable()
                .scaledToFit()
                .frame(width: incrementIconWidth ?? 0, height: incrementIconHeight ?? 0)
                .foregroundStyle(incrementIconColor ?? .clear)
                .accessibilityHidden(true)
        }
        .applying(incrementColor) { $0.foregroundStyle($1) }
        .applying(incrementWidth) { $0.frame(width: $1) }
        .applying(incrementHeight) { $0.frame(height: $1) }
        .background(incrementShape.fill(incrementBackgroundColor ?? .clear))
        .werewolfOverlay(incrementOverlay ?? .clear, in: incrementShape, active: incrementOverlay != nil)
        .werewolfPressScale(incrementScale != nil)
        .werewolfFocusRing(incrementOutlineColor != nil, in: incrementShape)
        .onHover { isHovered = $0 }
        .animation(incrementTransitionTimingFunction.flatMap { easing in incrementTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
        .werewolfHitArea()
    }

    private var stateKey: [Bool] {
        [isPressed, isHovered, isFocused, isEnabled]
    }

    private var incrementBackgroundColor: Color? {
        // werewolf:property=increment.background-color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorBackgroundDisabled
        }
        // werewolf:state=default
        return t.colorAccentMuted
    }

    private var incrementBorderRadius: CGFloat? {
        // werewolf:property=increment.border-radius
        return t.radiusElement - t.spacing2xs - t.borderWidth
    }

    private var incrementColor: Color? {
        // werewolf:property=increment.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=default
        return t.colorTextOnMuted
    }

    private var incrementHeight: CGFloat? {
        // werewolf:property=increment.height
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.sizeElementSm - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=md
        case .md:
            return t.sizeElementMd - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=lg
        case .lg:
            return t.sizeElementLg - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=xl
        case .xl:
            return t.sizeElementXl - t.spacing2xs * 2 - t.borderWidth * 2
        }
    }

    private var incrementOutlineColor: Color? {
        // werewolf:property=increment.outline-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var incrementOutlineOffset: CGFloat? {
        // werewolf:property=increment.outline-offset
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var incrementOutlineWidth: CGFloat? {
        // werewolf:property=increment.outline-width
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineWidthFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var incrementOverlay: Color? {
        // werewolf:property=increment.overlay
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

    private var incrementScale: Double? {
        // werewolf:property=increment.scale
        // werewolf:state=pressed
        if isPressed {
            return t.scalePressed
        }
        // werewolf:state=default
        return nil
    }

    private var incrementTransitionDuration: TimeInterval? {
        // werewolf:property=increment.transition-duration
        return t.durationFast
    }

    private var incrementTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=increment.transition-timing-function
        return t.easeStandard
    }

    private var incrementWidth: CGFloat? {
        // werewolf:property=increment.width
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.sizeElementSm - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=md
        case .md:
            return t.sizeElementMd - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=lg
        case .lg:
            return t.sizeElementLg - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=xl
        case .xl:
            return t.sizeElementXl - t.spacing2xs * 2 - t.borderWidth * 2
        }
    }

    private var incrementIconColor: Color? {
        // werewolf:property=incrementIcon.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=default
        return t.colorTextOnMuted
    }

    private var incrementIconHeight: CGFloat? {
        // werewolf:property=incrementIcon.height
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

    private var incrementIconWidth: CGFloat? {
        // werewolf:property=incrementIcon.width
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

    private var incrementShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: incrementBorderRadius ?? 0, theme: t)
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

    func applyingShadows(_ layers: [WerewolfShadowLayer]?) -> some View {
        werewolfOuterShadows(layers)
    }

    @ViewBuilder
    func keyboardFocus(_ focused: FocusState<Bool>.Binding) -> some View {
        if #available(iOS 17.0, *) {
            self.focusable().focused(focused)
        } else {
            self
        }
    }
}
