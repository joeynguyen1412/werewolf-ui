// Generated file, must not be edited by hand. Source: components/time-picker.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfTimePickerSize {
    case sm
    case md
    case lg
    case xl
}

public enum WerewolfTimePickerMinuteStep {
    case one
    case five
    case fifteen
    case thirty

    fileprivate var stepValue: WerewolfTimeStep {
        switch self {
        case .one: return .one
        case .five: return .five
        case .fifteen: return .fifteen
        case .thirty: return .thirty
        }
    }
}

public struct WerewolfTimePicker: View {
    @Environment(\.werewolfStrings) private var strings
    @Environment(\.isEnabled) private var isEnabled
    @State private var isOpen = false
    @State private var draftDate = Date()

    private let hourLabel: String?
    private let invalid: Bool
    private let minuteLabel: String?
    private let minuteStep: WerewolfTimePickerMinuteStep
    private let onValueChange: ((String) -> Void)?
    private let placeholder: String?
    private let sheetTitle: String
    private let size: WerewolfTimePickerSize
    private let value: String?

    public init(
        sheetTitle: String,
        value: String? = nil,
        onValueChange: ((String) -> Void)? = nil,
        minuteStep: WerewolfTimePickerMinuteStep = .five,
        placeholder: String? = nil,
        size: WerewolfTimePickerSize = .md,
        hourLabel: String? = nil,
        minuteLabel: String? = nil,
        invalid: Bool = false
    ) {
        self.hourLabel = hourLabel
        self.invalid = invalid
        self.minuteLabel = minuteLabel
        self.minuteStep = minuteStep
        self.onValueChange = onValueChange
        self.placeholder = placeholder
        self.sheetTitle = sheetTitle
        self.size = size
        self.value = value
    }

    private var displayValue: String? {
        WerewolfTimeMath.displayText(for: value)
    }

    private var openBinding: Binding<Bool> {
        Binding(
            get: { isOpen && isEnabled },
            set: { next in
                guard isEnabled || !next else { return }
                if next {
                    draftDate = WerewolfTimeMath.initialDraft(value: value, step: minuteStep.stepValue)
                }
                isOpen = next
            }
        )
    }

    public var body: some View {
        let resolvedPlaceholder = placeholder ?? strings.pickTime
        let resolvedHourLabel = hourLabel ?? strings.hours
        let resolvedMinuteLabel = minuteLabel ?? strings.minutes
        WerewolfTimePickerTrigger(valueText: displayValue ?? resolvedPlaceholder, invalid: invalid, placeholder: displayValue == nil, size: size, action: { openBinding.wrappedValue = true })
            .background {
                WerewolfSheet(
                    isPresented: openBinding,
                    title: sheetTitle.isEmpty ? resolvedPlaceholder : sheetTitle,
                    footer: AnyView(
                        WerewolfButton(fullWidth: true, action: {
                            onValueChange?(WerewolfTimeMath.formatted24Hour(from: draftDate, step: minuteStep.stepValue))
                            isOpen = false
                        }) {
                            Text(strings.done)
                        }
                    ),
                    size: .sm
                ) {
                    WerewolfTimeWheel(
                        selection: $draftDate,
                        minuteStep: minuteStep.stepValue,
                        accessibilityLabel: "\(resolvedHourLabel), \(resolvedMinuteLabel)"
                    )
                    .frame(maxWidth: .infinity)
                }
            }
            .werewolfInvalid(invalid)
    }
}

private struct WerewolfTimePickerTrigger: View {
    @FocusState private var isFocused: Bool
    private let invalid: Bool
    private let placeholder: Bool
    private let size: WerewolfTimePickerSize
    private let valueText: String
    private let action: () -> Void

    public init(
        valueText: String,
        invalid: Bool = false,
        placeholder: Bool = false,
        size: WerewolfTimePickerSize = .md,
        action: @escaping () -> Void
    ) {
        self.invalid = invalid
        self.placeholder = placeholder
        self.size = size
        self.valueText = valueText
        self.action = action
    }

    public var body: some View {
        Button(action: action) {
            EmptyView()
        }
        .buttonStyle(WerewolfTimePickerTriggerButtonStyle(invalid: invalid, placeholder: placeholder, size: size, valueText: valueText, isFocused: isFocused))
        .focused($isFocused)
    }
}

private struct WerewolfTimePickerTriggerButtonStyle: ButtonStyle {
    let invalid: Bool
    let placeholder: Bool
    let size: WerewolfTimePickerSize
    let valueText: String
    let isFocused: Bool

    func makeBody(configuration: Configuration) -> some View {
        WerewolfTimePickerTriggerRendering(invalid: invalid, placeholder: placeholder, size: size, valueText: valueText, isFocused: isFocused, isPressed: configuration.isPressed)
    }
}

private struct WerewolfTimePickerTriggerRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.werewolfIcons) private var werewolfIcons
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    let invalid: Bool
    let placeholder: Bool
    let size: WerewolfTimePickerSize
    let valueText: String
    let isFocused: Bool
    let isPressed: Bool

    var body: some View {
        HStack(alignment: .center, spacing: rootGap ?? 0) {
            werewolfIcons.clock
                .resizable()
                .scaledToFit()
                .frame(width: iconWidth ?? 0, height: iconHeight ?? 0)
                .foregroundStyle(iconColor ?? .clear)
                .accessibilityHidden(true)
            Text(valueText)
            Spacer()
        }
        .applying(rootFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
        .applying(rootColor) { $0.foregroundStyle($1) }
        .applying(rootPaddingInline) { $0.padding(.horizontal, $1) }
        .werewolfDynamicVerticalPadding()
        .applying(rootHeight) { $0.frame(minHeight: $1) }
        .applying(rootBoxShadow) { $0.werewolfInsetShadow($1, in: rootShape, edge: rootBorderWidth ?? 0) }
        .background(rootShape.fill(rootBackgroundColor ?? .clear))
        .werewolfBorder(rootBorderColor ?? .clear, width: rootBorderWidth ?? 0, dashed: !isEnabled, in: rootShape)
        .applying(rootBoxShadow) { $0.applyingShadows($1) }
        .werewolfRing(rootRingColor, width: rootRingWidth, in: rootShape)
        .onHover { isHovered = $0 }
        .animation(rootTransitionTimingFunction.flatMap { easing in rootTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
        .werewolfHitArea()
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
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorBackgroundRaised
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
        // werewolf:state=placeholder
        if placeholder {
            return t.colorTextSecondary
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
        return t.spacingSm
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
            return t.spacingMd
        // werewolf:size=md
        case .md:
            return t.spacingMd
        // werewolf:size=lg
        case .lg:
            return t.spacingMd
        // werewolf:size=xl
        case .xl:
            return t.spacingLg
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

    private var iconColor: Color? {
        // werewolf:property=icon.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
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
