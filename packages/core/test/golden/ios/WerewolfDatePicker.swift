// Generated file, must not be edited by hand. Source: components/date-picker.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfDatePickerSize {
    case sm
    case md
    case lg
    case xl
}

public struct WerewolfDatePicker: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfStrings) private var strings
    @Environment(\.isEnabled) private var isEnabled
    @State private var isOpen = false
    @State private var draftValue: WerewolfDatePickerValue?

    private let invalid: Bool
    private let maxDate: String?
    private let minDate: String?
    private let mode: WerewolfCalendarMode
    private let onValueChange: ((WerewolfDatePickerValue?) -> Void)?
    private let placeholder: String?
    private let rangeEndLabel: String?
    private let rangeStartLabel: String?
    private let sheetTitle: String
    private let size: WerewolfDatePickerSize
    private let value: WerewolfDatePickerValue?
    private let weekStartsOn: Int?

    public init(
        sheetTitle: String,
        mode: WerewolfCalendarMode = .single,
        value: WerewolfDatePickerValue? = nil,
        onValueChange: ((WerewolfDatePickerValue?) -> Void)? = nil,
        minDate: String? = nil,
        maxDate: String? = nil,
        weekStartsOn: Int? = nil,
        placeholder: String? = nil,
        size: WerewolfDatePickerSize = .md,
        rangeStartLabel: String? = nil,
        rangeEndLabel: String? = nil,
        invalid: Bool = false
    ) {
        self.invalid = invalid
        self.maxDate = maxDate
        self.minDate = minDate
        self.mode = mode
        self.onValueChange = onValueChange
        self.placeholder = placeholder
        self.rangeEndLabel = rangeEndLabel
        self.rangeStartLabel = rangeStartLabel
        self.sheetTitle = sheetTitle
        self.size = size
        self.value = value
        self.weekStartsOn = weekStartsOn
    }

    private var displayValue: String? {
        WerewolfCalendarMath.displayText(for: value)
    }

    private var isCompleteRange: Bool {
        if case let .range(_, to) = draftValue { return to != nil }
        return false
    }

    private var openBinding: Binding<Bool> {
        Binding(
            get: { isOpen && isEnabled },
            set: { next in
                guard isEnabled || !next else { return }
                if next {
                    draftValue = value
                }
                isOpen = next
            }
        )
    }

    public var body: some View {
        let resolvedPlaceholder = placeholder ?? strings.pickDate
        WerewolfDatePickerTrigger(valueText: displayValue ?? resolvedPlaceholder, invalid: invalid, placeholder: displayValue == nil, size: size, action: { openBinding.wrappedValue = true })
            .background {
                WerewolfSheet(
                    isPresented: openBinding,
                    title: sheetTitle.isEmpty ? resolvedPlaceholder : sheetTitle,
                    footer: mode == .range ? AnyView(
                        HStack(spacing: t.spacingSm) {
                            WerewolfButton(fullWidth: true, variant: .secondary, action: {
                                draftValue = nil
                                onValueChange?(nil)
                                isOpen = false
                            }) {
                                Text(strings.clear)
                            }
                            WerewolfButton(fullWidth: true, action: {
                                if isCompleteRange {
                                    onValueChange?(draftValue)
                                    isOpen = false
                                }
                            }) {
                                Text(strings.done)
                            }
                            .disabled(!isCompleteRange)
                        }
                    ) : nil,
                    size: .lg
                ) {
                    WerewolfCalendar(
                        mode: mode,
                        value: mode == .range ? draftValue : value,
                        onValueChange: { next in
                            if mode == .range {
                                draftValue = next
                            } else {
                                onValueChange?(next)
                                if next != nil { isOpen = false }
                            }
                        },
                        minDate: minDate,
                        maxDate: maxDate,
                        weekStartsOn: weekStartsOn,
                        rangeStartLabel: rangeStartLabel,
                        rangeEndLabel: rangeEndLabel
                    )
                    .frame(maxWidth: .infinity)
                }
            }
            .werewolfInvalid(invalid)
    }
}

private struct WerewolfDatePickerTrigger: View {
    @FocusState private var isFocused: Bool
    private let invalid: Bool
    private let placeholder: Bool
    private let size: WerewolfDatePickerSize
    private let valueText: String
    private let action: () -> Void

    public init(
        valueText: String,
        invalid: Bool = false,
        placeholder: Bool = false,
        size: WerewolfDatePickerSize = .md,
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
        .buttonStyle(WerewolfDatePickerTriggerButtonStyle(invalid: invalid, placeholder: placeholder, size: size, valueText: valueText, isFocused: isFocused))
        .focused($isFocused)
    }
}

private struct WerewolfDatePickerTriggerButtonStyle: ButtonStyle {
    let invalid: Bool
    let placeholder: Bool
    let size: WerewolfDatePickerSize
    let valueText: String
    let isFocused: Bool

    func makeBody(configuration: Configuration) -> some View {
        WerewolfDatePickerTriggerRendering(invalid: invalid, placeholder: placeholder, size: size, valueText: valueText, isFocused: isFocused, isPressed: configuration.isPressed)
    }
}

private struct WerewolfDatePickerTriggerRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.werewolfIcons) private var werewolfIcons
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    let invalid: Bool
    let placeholder: Bool
    let size: WerewolfDatePickerSize
    let valueText: String
    let isFocused: Bool
    let isPressed: Bool

    var body: some View {
        HStack(alignment: .center, spacing: rootGap ?? 0) {
            werewolfIcons.calendar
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
