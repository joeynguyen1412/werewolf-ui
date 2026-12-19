// Generated file, must not be edited by hand. Source: components/select.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfSelectSize {
    case sm
    case md
    case lg
    case xl
}

public struct WerewolfSelectOption: Hashable, Identifiable {
    public let value: String
    public let label: String

    public init(value: String, label: String) {
        self.value = value
        self.label = label
    }

    public var id: String { value }
}

public enum WerewolfSelectSheetSize {
    case sm
    case md
    case lg
}

public struct WerewolfSelect: View {
    @Environment(\.isEnabled) private var isEnabled
    @State private var storedOpen: Bool

    private let invalid: Bool
    private let leadingIcon: AnyView?
    private let onOpenChange: ((Bool) -> Void)?
    private let onValueChange: (String) -> Void
    private let open: Bool?
    private let options: [WerewolfSelectOption]
    private let placeholder: String
    private let sheetSize: WerewolfSelectSheetSize
    private let sheetTitle: String
    private let size: WerewolfSelectSize
    private let value: String

    public init(
        options: [WerewolfSelectOption],
        sheetTitle: String,
        value: String = "",
        onValueChange: @escaping (String) -> Void = { _ in },
        placeholder: String = "",
        leadingIcon: AnyView? = nil,
        invalid: Bool = false,
        size: WerewolfSelectSize = .md,
        sheetSize: WerewolfSelectSheetSize = .sm,
        open: Bool? = nil,
        defaultOpen: Bool = false,
        onOpenChange: ((Bool) -> Void)? = nil
    ) {
        self.invalid = invalid
        self.leadingIcon = leadingIcon
        self.onOpenChange = onOpenChange
        self.onValueChange = onValueChange
        self.open = open
        self.options = options
        self.placeholder = placeholder
        self.sheetSize = sheetSize
        self.sheetTitle = sheetTitle
        self.size = size
        self.value = value
        self._storedOpen = State(initialValue: defaultOpen)
    }

    private var picked: WerewolfSelectOption? {
        options.first { $0.value == value }
    }

    private var isOpen: Bool {
        (open ?? storedOpen) && isEnabled
    }

    private func setOpen(_ next: Bool) {
        guard isEnabled || !next else { return }
        storedOpen = next
        onOpenChange?(next)
    }

    private var openBinding: Binding<Bool> {
        Binding(get: { isOpen }, set: { setOpen($0) })
    }

    private var sheetSizeValue: WerewolfSheetSize {
        switch sheetSize {
        case .sm: return .sm
        case .md: return .md
        case .lg: return .lg
        }
    }

    public var body: some View {
        WerewolfSelectTrigger(valueText: picked?.label ?? placeholder, invalid: invalid, leadingIcon: leadingIcon, placeholder: picked == nil, size: size, action: { setOpen(true) })
            .background {
                WerewolfSheet(isPresented: openBinding, title: sheetTitle, size: sheetSizeValue) {
                    WerewolfList(label: sheetTitle, variant: .grouped) {
                        ForEach(options) { option in
                            WerewolfListItem(
                                action: {
                                    onValueChange(option.value)
                                    setOpen(false)
                                },
                                selected: option.value == value,
                                trailing: option.value == value ? AnyView(WerewolfSelectIndicatorRendering(isPressed: false)) : nil
                            ) {
                                Text(option.label)
                            }
                        }
                    }
                }
            }
            .werewolfInvalid(invalid)
    }
}

private struct WerewolfSelectTrigger: View {
    @FocusState private var isFocused: Bool
    private let invalid: Bool
    private let leadingIcon: AnyView?
    private let placeholder: Bool
    private let size: WerewolfSelectSize
    private let valueText: String
    private let action: () -> Void

    public init(
        valueText: String,
        invalid: Bool = false,
        leadingIcon: AnyView? = nil,
        placeholder: Bool = false,
        size: WerewolfSelectSize = .md,
        action: @escaping () -> Void
    ) {
        self.invalid = invalid
        self.leadingIcon = leadingIcon
        self.placeholder = placeholder
        self.size = size
        self.valueText = valueText
        self.action = action
    }

    public var body: some View {
        Button(action: action) {
            EmptyView()
        }
        .buttonStyle(WerewolfSelectTriggerButtonStyle(invalid: invalid, leadingIcon: leadingIcon, placeholder: placeholder, size: size, valueText: valueText, isFocused: isFocused))
        .focused($isFocused)
    }
}

private struct WerewolfSelectTriggerButtonStyle: ButtonStyle {
    let invalid: Bool
    let leadingIcon: AnyView?
    let placeholder: Bool
    let size: WerewolfSelectSize
    let valueText: String
    let isFocused: Bool

    func makeBody(configuration: Configuration) -> some View {
        WerewolfSelectTriggerRendering(invalid: invalid, leadingIcon: leadingIcon, placeholder: placeholder, size: size, valueText: valueText, isFocused: isFocused, isPressed: configuration.isPressed)
    }
}

private struct WerewolfSelectTriggerRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.werewolfIcons) private var werewolfIcons
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    let invalid: Bool
    let leadingIcon: AnyView?
    let placeholder: Bool
    let size: WerewolfSelectSize
    let valueText: String
    let isFocused: Bool
    let isPressed: Bool

    var body: some View {
        HStack(alignment: .center, spacing: triggerGap ?? 0) {
            if let leadingIcon {
                leadingIcon
                    .applying(leadingIconColor) { $0.foregroundStyle($1) }
                    .applying(leadingIconWidth) { $0.frame(width: $1) }
                    .applying(leadingIconHeight) { $0.frame(height: $1) }
            }
            Text(valueText)
            Spacer()
            werewolfIcons.chevronDown
                .resizable()
                .scaledToFit()
                .frame(width: iconWidth ?? 0, height: iconHeight ?? 0)
                .foregroundStyle(iconColor ?? .clear)
                .accessibilityHidden(true)
        }
        .applying(triggerFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
        .applying(triggerColor) { $0.foregroundStyle($1) }
        .applying(triggerPaddingInline) { $0.padding(.horizontal, $1) }
        .werewolfDynamicVerticalPadding()
        .applying(triggerHeight) { $0.frame(minHeight: $1) }
        .applying(triggerBoxShadow) { $0.werewolfInsetShadow($1, in: triggerShape, edge: triggerBorderWidth ?? 0) }
        .background(triggerShape.fill(triggerBackgroundColor ?? .clear))
        .werewolfBorder(triggerBorderColor ?? .clear, width: triggerBorderWidth ?? 0, dashed: !isEnabled, in: triggerShape)
        .applying(triggerBoxShadow) { $0.applyingShadows($1) }
        .werewolfRing(triggerRingColor, width: triggerRingWidth, in: triggerShape)
        .onHover { isHovered = $0 }
        .animation(triggerTransitionTimingFunction.flatMap { easing in triggerTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
        .werewolfHitArea()
    }

    private var stateKey: [Bool] {
        [isHovered, isFocused, isEnabled]
    }

    private var triggerBackgroundColor: Color? {
        // werewolf:property=trigger.background-color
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

    private var triggerBorderColor: Color? {
        // werewolf:property=trigger.border-color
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

    private var triggerBorderRadius: CGFloat? {
        // werewolf:property=trigger.border-radius
        return t.radiusElement
    }

    private var triggerBorderWidth: CGFloat? {
        // werewolf:property=trigger.border-width
        return t.borderWidth
    }

    private var triggerBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=trigger.box-shadow
        // werewolf:state=focus-visible
        if isFocused {
            return t.shadowGlowAccent
        }
        // werewolf:state=default
        return nil
    }

    private var triggerColor: Color? {
        // werewolf:property=trigger.color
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

    private var triggerFontFamily: String? {
        // werewolf:property=trigger.font-family
        return t.fontFamilySans
    }

    private var triggerFontSize: CGFloat? {
        // werewolf:property=trigger.font-size
        return t.fontSizeInput
    }

    private var triggerGap: CGFloat? {
        // werewolf:property=trigger.gap
        return t.spacingSm
    }

    private var triggerHeight: CGFloat? {
        // werewolf:property=trigger.height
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

    private var triggerPaddingInline: CGFloat? {
        // werewolf:property=trigger.padding-inline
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

    private var triggerRingColor: Color? {
        // werewolf:property=trigger.ring-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorBorder
        }
        // werewolf:state=default
        return nil
    }

    private var triggerRingWidth: CGFloat? {
        // werewolf:property=trigger.ring-width
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineOffsetFocusRing + t.outlineWidthFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var triggerTransitionDuration: TimeInterval? {
        // werewolf:property=trigger.transition-duration
        return t.durationFast
    }

    private var triggerTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=trigger.transition-timing-function
        return t.easeStandard
    }

    private var leadingIconColor: Color? {
        // werewolf:property=leadingIcon.color
        return t.colorIconSecondary
    }

    private var leadingIconHeight: CGFloat? {
        // werewolf:property=leadingIcon.height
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

    private var leadingIconWidth: CGFloat? {
        // werewolf:property=leadingIcon.width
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

    private var triggerShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: triggerBorderRadius ?? 0, theme: t)
    }
}

private struct WerewolfSelectIndicatorRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons

    let isPressed: Bool

    var body: some View {
        ZStack(alignment: .center) {
            werewolfIcons.check
                .resizable()
                .scaledToFit()
                .frame(width: indicatorWidth ?? 0, height: indicatorHeight ?? 0)
                .foregroundStyle(indicatorColor ?? .clear)
                .accessibilityHidden(true)
        }
    }

    private var indicatorColor: Color? {
        // werewolf:property=indicator.color
        return t.colorIconPrimary
    }

    private var indicatorHeight: CGFloat? {
        // werewolf:property=indicator.height
        return t.sizeIconMd
    }

    private var indicatorWidth: CGFloat? {
        // werewolf:property=indicator.width
        return t.sizeIconMd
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
