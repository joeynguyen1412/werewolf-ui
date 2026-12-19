// Generated file, must not be edited by hand. Source: components/number-input.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfNumberInputSize {
    case sm
    case md
    case lg
    case xl
}

public struct WerewolfNumberInput: View {
    @Environment(\.werewolfStrings) private var strings
    @State private var storedValue: Double?
    private let isControlled: Bool
    private let value: Double?
    private let onValueChange: ((Double?) -> Void)?
    private let min: Double?
    private let max: Double?
    private let step: Double
    private let clampOnBlur: Bool
    private let decrementLabel: String?
    private let incrementLabel: String?
    private let invalid: Bool
    private let placeholder: String
    private let readOnly: Bool
    private let showStepButtons: Bool
    private let size: WerewolfNumberInputSize

    public init(
        value: Double?,
        onValueChange: @escaping (Double?) -> Void,
        min: Double? = nil,
        max: Double? = nil,
        step: Double = 1,
        clampOnBlur: Bool = true,
        decrementLabel: String? = nil,
        incrementLabel: String? = nil,
        invalid: Bool = false,
        placeholder: String = "",
        readOnly: Bool = false,
        showStepButtons: Bool = true,
        size: WerewolfNumberInputSize = .md
    ) {
        self.isControlled = true
        self.value = value
        self.onValueChange = onValueChange
        self._storedValue = State(initialValue: value)
        self.min = min
        self.max = max
        self.step = step
        self.clampOnBlur = clampOnBlur
        self.decrementLabel = decrementLabel
        self.incrementLabel = incrementLabel
        self.invalid = invalid
        self.placeholder = placeholder
        self.readOnly = readOnly
        self.showStepButtons = showStepButtons
        self.size = size
    }

    public init(
        defaultValue: Double? = nil,
        onValueChange: ((Double?) -> Void)? = nil,
        min: Double? = nil,
        max: Double? = nil,
        step: Double = 1,
        clampOnBlur: Bool = true,
        decrementLabel: String? = nil,
        incrementLabel: String? = nil,
        invalid: Bool = false,
        placeholder: String = "",
        readOnly: Bool = false,
        showStepButtons: Bool = true,
        size: WerewolfNumberInputSize = .md
    ) {
        self.isControlled = false
        self.value = nil
        self.onValueChange = onValueChange
        let seededValue: Double? = defaultValue.map { raw in
            let low = min.map { Swift.max($0, raw) } ?? raw
            return max.map { Swift.min($0, low) } ?? low
        }
        self._storedValue = State(initialValue: seededValue)
        self.min = min
        self.max = max
        self.step = step
        self.clampOnBlur = clampOnBlur
        self.decrementLabel = decrementLabel
        self.incrementLabel = incrementLabel
        self.invalid = invalid
        self.placeholder = placeholder
        self.readOnly = readOnly
        self.showStepButtons = showStepButtons
        self.size = size
    }

    private var resolvedValue: Double? {
        isControlled ? value : storedValue
    }

    private func commit(_ direction: Double) {
        let origin = min ?? 0
        let base = resolvedValue ?? origin
        let moved = origin + ((base + direction * step - origin) / step).rounded() * step
        let capped = max.map { Swift.min(moved, $0) } ?? moved
        let next = min.map { Swift.max(capped, $0) } ?? capped
        guard next != resolvedValue else { return }
        if !isControlled { storedValue = next }
        onValueChange?(next)
    }

    private func commitValue(_ next: Double?) {
        guard next != resolvedValue else { return }
        if !isControlled { storedValue = next }
        onValueChange?(next)
    }

    public var body: some View {
        WerewolfNumberInputRendering(clampOnBlur: clampOnBlur, decrementLabel: decrementLabel ?? strings.decrease, incrementLabel: incrementLabel ?? strings.increase, invalid: invalid, max: max, min: min, placeholder: placeholder, readOnly: readOnly, showStepButtons: showStepButtons, size: size, step: step, current: resolvedValue, atMin: resolvedValue.flatMap { current in min.map { current <= $0 } } ?? false, atMax: resolvedValue.flatMap { current in max.map { current >= $0 } } ?? false, onStep: { commit($0) }, onCommitValue: { commitValue($0) })
        .werewolfInvalid(invalid)
    }
}

private struct WerewolfNumberInputRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.werewolfIcons) private var werewolfIcons
    @State private var draftText = ""
    @State private var parseInvalid = false
    @State private var rangeInvalid = false
    @State private var isHovered = false
    @FocusState private var isFocused: Bool
    private let motion = WerewolfMotion()

    let clampOnBlur: Bool
    let decrementLabel: String
    let incrementLabel: String
    let invalid: Bool
    let max: Double?
    let min: Double?
    let placeholder: String
    let readOnly: Bool
    let showStepButtons: Bool
    let size: WerewolfNumberInputSize
    let step: Double
    let current: Double?
    let atMin: Bool
    let atMax: Bool
    let onStep: (Double) -> Void
    let onCommitValue: (Double?) -> Void

    var body: some View {
        HStack(alignment: .center, spacing: rootGap ?? 0) {
            textField
            if showStepButtons && !readOnly {
                Rectangle()
                    .fill(stepDividerBorderColor ?? .clear)
                    .frame(width: stepDividerBorderInlineStartWidth)
                    .frame(maxHeight: .infinity)
            }
            if showStepButtons && !readOnly {
                VStack(alignment: .center) {
                    WerewolfNumberInputIncrement(size: size, action: { onStep(1) })
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .disabled(atMax)
                        .accessibilityLabel(incrementLabel)
                    Rectangle()
                        .fill(stepRuleBorderColor ?? .clear)
                        .frame(height: stepRuleBorderTopWidth)
                    WerewolfNumberInputDecrement(size: size, action: { onStep(-1) })
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .disabled(atMin)
                        .accessibilityLabel(decrementLabel)
                }
                .applying(stepButtonsWidth) { $0.frame(width: $1) }
            }
        }
        .applying(rootColor) { $0.foregroundStyle($1) }
        .applying(rootPaddingInline) { $0.padding(.horizontal, $1) }
        .applying(rootHeight) { $0.frame(minHeight: $1) }
        .fixedSize(horizontal: false, vertical: true)
        .applying(rootBoxShadow) { $0.werewolfInsetShadow($1, in: rootShape, edge: rootBorderWidth ?? 0) }
        .background(rootShape.fill(rootBackgroundColor ?? .clear))
        .clipShape(rootShape)
        .werewolfBorder(rootBorderColor ?? .clear, width: rootBorderWidth ?? 0, dashed: !isEnabled, in: rootShape)
        .applying(rootBoxShadow) { $0.applyingShadows($1) }
        .werewolfRing(rootRingColor, width: rootRingWidth, in: rootShape)
        .onHover { isHovered = $0 }
        .animation(rootTransitionTimingFunction.flatMap { easing in rootTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
        .frame(maxWidth: .infinity, alignment: .leading)
        .werewolfHitArea()
        .accessibilityElement(children: .contain)
        .accessibilityValue(Text(formattedValue))
        .accessibilityAdjustableAction { stepFromAccessibility($0) }
    }

    private var stateKey: [Bool] {
        [isHovered, isFocused, isEnabled, effectiveInvalid]
    }

    private var rootBackgroundColor: Color? {
        // werewolf:property=root.background-color
        // werewolf:state=disabled
        if !isEnabled {
            return nil
        }
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorBackgroundRaised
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
        if effectiveInvalid {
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
        return nil
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        return t.spacingXs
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

    private var rootPaddingInline: CGFloat? {
        // werewolf:property=root.padding-inline
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingXs
        // werewolf:size=md
        case .md:
            return t.spacingXs
        // werewolf:size=lg
        case .lg:
            return t.spacingXs
        // werewolf:size=xl
        case .xl:
            return t.spacingSm
        }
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

    private var inputPaddingInline: CGFloat? {
        // werewolf:property=input.padding-inline
        return t.spacingSm
    }

    private var placeholderColor: Color? {
        // werewolf:property=placeholder.color
        return t.colorTextSecondary
    }

    private var stepDividerBorderColor: Color? {
        // werewolf:property=stepDivider.border-color
        return t.colorBorderStrong
    }

    private var stepDividerBorderInlineStartWidth: CGFloat? {
        // werewolf:property=stepDivider.border-inline-start-width
        return t.borderWidth
    }

    private var stepButtonsWidth: CGFloat? {
        // werewolf:property=stepButtons.width
        return t.sizeElementMd
    }

    private var stepRuleBorderColor: Color? {
        // werewolf:property=stepRule.border-color
        return t.colorBorderStrong
    }

    private var stepRuleBorderTopWidth: CGFloat? {
        // werewolf:property=stepRule.border-top-width
        return t.borderWidth
    }

    private var formattedValue: String {
        guard let current else { return "" }
        return current.rounded() == current && abs(current) < 1e15 ? String(Int(current)) : String(current)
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

    @ViewBuilder
    private var textField: some View {
        ZStack(alignment: .leading) {
            if draftText.isEmpty && !placeholder.isEmpty {
                Text(placeholder)
                .allowsHitTesting(false)
                .accessibilityHidden(true)
                .applying(inputFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                .applying(placeholderColor) { $0.foregroundStyle($1) }
            }
            TextField("", text: fieldText)
            .textFieldStyle(.plain)
            .onSubmit { if !readOnly { commitDraft() } }
            .applying(inputFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
            .applying(inputColor) { $0.foregroundStyle($1) }
            .accessibilityLabel(placeholder)
        }
        .focused($isFocused)
        .keyboardType((min ?? -1) < 0 ? .numbersAndPunctuation : .decimalPad)
        .werewolfDynamicVerticalPadding()
        .frame(maxWidth: .infinity, alignment: .leading)
        .onAppear { draftText = formatNumber(current) }
        .onChange(of: current) { next in if !isFocused || WerewolfNumberText.parse(draftText) != next { draftText = formatNumber(next); parseInvalid = false; rangeInvalid = false } }
        .onChange(of: isFocused) { focused in if !focused && !readOnly { commitDraft() } }
    }

    private var effectiveInvalid: Bool {
        invalid || parseInvalid || rangeInvalid
    }

    private var fieldText: Binding<String> {
        if readOnly {
            return .constant(formatNumber(current))
        }
        return Binding(
            get: { draftText },
            set: { next in
                draftText = next
                if next.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                    parseInvalid = false
                    rangeInvalid = false
                    onCommitValue(nil)
                }
            }
        )
    }

    private func formatNumber(_ number: Double?) -> String {
        guard let number else { return "" }
        if number.truncatingRemainder(dividingBy: 1) == 0 && number >= Double(Int.min) && number <= Double(Int.max) {
            return String(Int(number))
        }
        return String(number)
    }

    private func commitDraft() {
        let trimmed = draftText.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.isEmpty {
            parseInvalid = false
            rangeInvalid = false
            onCommitValue(nil)
            return
        }
        guard let parsed = WerewolfNumberText.parse(trimmed) else {
            parseInvalid = true
            rangeInvalid = false
            return
        }
        let outOfRange = (min.map { parsed < $0 } ?? false) || (max.map { parsed > $0 } ?? false)
        if !clampOnBlur && outOfRange {
            parseInvalid = false
            rangeInvalid = true
            return
        }
        parseInvalid = false
        rangeInvalid = false
        let origin = min ?? 0
        let clampedLow = min.map { Swift.max($0, parsed) } ?? parsed
        let clamped = max.map { Swift.min($0, clampedLow) } ?? clampedLow
        let rounded = origin + ((clamped - origin) / step).rounded() * step
        let finalLow = min.map { Swift.max($0, rounded) } ?? rounded
        let finalValue = max.map { Swift.min($0, finalLow) } ?? finalLow
        draftText = formatNumber(finalValue)
        onCommitValue(finalValue)
    }
}

private struct WerewolfNumberInputDecrement: View {
    @FocusState private var isFocused: Bool
    private let size: WerewolfNumberInputSize
    private let action: () -> Void

    public init(
        size: WerewolfNumberInputSize = .md,
        action: @escaping () -> Void
    ) {
        self.size = size
        self.action = action
    }

    public var body: some View {
        Button(action: action) {
            EmptyView()
        }
        .buttonStyle(WerewolfNumberInputDecrementButtonStyle(size: size, isFocused: isFocused))
        .focused($isFocused)
    }
}

private struct WerewolfNumberInputDecrementButtonStyle: ButtonStyle {
    let size: WerewolfNumberInputSize
    let isFocused: Bool

    func makeBody(configuration: Configuration) -> some View {
        WerewolfNumberInputDecrementRendering(size: size, isFocused: isFocused, isPressed: configuration.isPressed)
    }
}

private struct WerewolfNumberInputDecrementRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.werewolfIcons) private var werewolfIcons
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    let size: WerewolfNumberInputSize
    let isFocused: Bool
    let isPressed: Bool

    var body: some View {
        HStack(alignment: .center) {
            werewolfIcons.chevronDown
                .resizable()
                .scaledToFit()
                .frame(width: decrementIconWidth ?? 0, height: decrementIconHeight ?? 0)
                .foregroundStyle(decrementIconColor ?? .clear)
                .accessibilityHidden(true)
        }
        .applying(decrementColor) { $0.foregroundStyle($1) }
        .werewolfOverlay(decrementOverlay ?? .clear, in: decrementShape, active: decrementOverlay != nil)
        .werewolfFocusRing(decrementOutlineColor != nil, in: decrementShape)
        .onHover { isHovered = $0 }
        .animation(decrementTransitionTimingFunction.flatMap { easing in decrementTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
    }

    private var stateKey: [Bool] {
        [isPressed, isHovered, isFocused, isEnabled]
    }

    private var decrementBorderRadius: CGFloat? {
        // werewolf:property=decrement.border-radius
        return t.radiusNone
    }

    private var decrementColor: Color? {
        // werewolf:property=decrement.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=default
        return t.colorIconPrimary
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

    private var decrementTransitionDuration: TimeInterval? {
        // werewolf:property=decrement.transition-duration
        return t.durationFast
    }

    private var decrementTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=decrement.transition-timing-function
        return t.easeStandard
    }

    private var decrementIconColor: Color? {
        // werewolf:property=decrementIcon.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=default
        return t.colorIconPrimary
    }

    private var decrementIconHeight: CGFloat? {
        // werewolf:property=decrementIcon.height
        return t.sizeIconSm
    }

    private var decrementIconWidth: CGFloat? {
        // werewolf:property=decrementIcon.width
        return t.sizeIconSm
    }

    private var decrementShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: decrementBorderRadius ?? 0, theme: t)
    }
}

private struct WerewolfNumberInputIncrement: View {
    @FocusState private var isFocused: Bool
    private let size: WerewolfNumberInputSize
    private let action: () -> Void

    public init(
        size: WerewolfNumberInputSize = .md,
        action: @escaping () -> Void
    ) {
        self.size = size
        self.action = action
    }

    public var body: some View {
        Button(action: action) {
            EmptyView()
        }
        .buttonStyle(WerewolfNumberInputIncrementButtonStyle(size: size, isFocused: isFocused))
        .focused($isFocused)
    }
}

private struct WerewolfNumberInputIncrementButtonStyle: ButtonStyle {
    let size: WerewolfNumberInputSize
    let isFocused: Bool

    func makeBody(configuration: Configuration) -> some View {
        WerewolfNumberInputIncrementRendering(size: size, isFocused: isFocused, isPressed: configuration.isPressed)
    }
}

private struct WerewolfNumberInputIncrementRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.werewolfIcons) private var werewolfIcons
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    let size: WerewolfNumberInputSize
    let isFocused: Bool
    let isPressed: Bool

    var body: some View {
        HStack(alignment: .center) {
            werewolfIcons.chevronUp
                .resizable()
                .scaledToFit()
                .frame(width: incrementIconWidth ?? 0, height: incrementIconHeight ?? 0)
                .foregroundStyle(incrementIconColor ?? .clear)
                .accessibilityHidden(true)
        }
        .applying(incrementColor) { $0.foregroundStyle($1) }
        .werewolfOverlay(incrementOverlay ?? .clear, in: incrementShape, active: incrementOverlay != nil)
        .werewolfFocusRing(incrementOutlineColor != nil, in: incrementShape)
        .onHover { isHovered = $0 }
        .animation(incrementTransitionTimingFunction.flatMap { easing in incrementTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
    }

    private var stateKey: [Bool] {
        [isPressed, isHovered, isFocused, isEnabled]
    }

    private var incrementBorderRadius: CGFloat? {
        // werewolf:property=increment.border-radius
        return t.radiusNone
    }

    private var incrementColor: Color? {
        // werewolf:property=increment.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=default
        return t.colorIconPrimary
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

    private var incrementTransitionDuration: TimeInterval? {
        // werewolf:property=increment.transition-duration
        return t.durationFast
    }

    private var incrementTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=increment.transition-timing-function
        return t.easeStandard
    }

    private var incrementIconColor: Color? {
        // werewolf:property=incrementIcon.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=default
        return t.colorIconPrimary
    }

    private var incrementIconHeight: CGFloat? {
        // werewolf:property=incrementIcon.height
        return t.sizeIconSm
    }

    private var incrementIconWidth: CGFloat? {
        // werewolf:property=incrementIcon.width
        return t.sizeIconSm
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

    func applyingShadows(_ layers: [WerewolfShadowLayer]) -> some View {
        let outer = layers.filter { !$0.inset }
        guard !outer.isEmpty else { return AnyView(self) }
        return outer.reduce(AnyView(self.compositingGroup())) { view, layer in
            AnyView(view.shadow(color: layer.color, radius: layer.blur / 2, x: layer.x, y: layer.y))
        }
    }
}
