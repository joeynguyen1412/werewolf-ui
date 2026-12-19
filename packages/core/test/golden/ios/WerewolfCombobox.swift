// Generated file, must not be edited by hand. Source: components/combobox.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfComboboxSize {
    case sm
    case md
    case lg
    case xl
}

public struct WerewolfComboboxOption: Hashable, Identifiable {
    public let value: String
    public let label: String
    public let disabled: Bool

    public init(value: String, label: String, disabled: Bool = false) {
        self.value = value
        self.label = label
        self.disabled = disabled
    }

    public var id: String { value }
}

public enum WerewolfComboboxSheetSize {
    case sm
    case md
    case lg
}

public struct WerewolfCombobox: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.werewolfTheme) private var t
    @State private var storedOpen: Bool
    @State private var storedQuery = ""

    private let emptyText: String
    private let invalid: Bool
    private let leadingIcon: AnyView?
    private let onOpenChange: ((Bool) -> Void)?
    private let onQueryChange: ((String) -> Void)?
    private let onValueChange: (String) -> Void
    private let open: Bool?
    private let options: [WerewolfComboboxOption]
    private let placeholder: String
    private let query: String?
    private let sheetSize: WerewolfComboboxSheetSize
    private let sheetTitle: String
    private let size: WerewolfComboboxSize
    private let value: String

    public init(
        options: [WerewolfComboboxOption],
        sheetTitle: String,
        emptyText: String,
        value: String = "",
        onValueChange: @escaping (String) -> Void = { _ in },
        query: String? = nil,
        onQueryChange: ((String) -> Void)? = nil,
        placeholder: String = "",
        leadingIcon: AnyView? = nil,
        invalid: Bool = false,
        size: WerewolfComboboxSize = .md,
        sheetSize: WerewolfComboboxSheetSize = .lg,
        open: Bool? = nil,
        defaultOpen: Bool = false,
        onOpenChange: ((Bool) -> Void)? = nil
    ) {
        self.emptyText = emptyText
        self.invalid = invalid
        self.leadingIcon = leadingIcon
        self.onOpenChange = onOpenChange
        self.onQueryChange = onQueryChange
        self.onValueChange = onValueChange
        self.open = open
        self.options = options
        self.placeholder = placeholder
        self.query = query
        self.sheetSize = sheetSize
        self.sheetTitle = sheetTitle
        self.size = size
        self.value = value
        self._storedOpen = State(initialValue: defaultOpen)
    }

    private var picked: WerewolfComboboxOption? {
        options.first { $0.value == value }
    }

    private var activeQuery: String {
        query ?? storedQuery
    }

    private func setQuery(_ next: String) {
        storedQuery = next
        onQueryChange?(next)
    }

    private var filteredOptions: [WerewolfComboboxOption] {
        if onQueryChange != nil || activeQuery.isEmpty { return options }
        return options.filter { $0.label.localizedCaseInsensitiveContains(activeQuery) }
    }

    private var isOpen: Bool {
        (open ?? storedOpen) && isEnabled
    }

    private func setOpen(_ next: Bool) {
        guard isEnabled || !next else { return }
        storedOpen = next
        if !next { storedQuery = "" }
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
        WerewolfComboboxTrigger(valueText: picked?.label ?? placeholder, invalid: invalid, leadingIcon: leadingIcon, placeholder: picked == nil, size: size, action: { setOpen(true) })
            .background {
                WerewolfSheet(isPresented: openBinding, title: sheetTitle, size: sheetSizeValue) {
                    VStack(alignment: .leading, spacing: t.spacingMd) {
                        WerewolfInput(value: activeQuery, onValueChange: { setQuery($0) }, placeholder: placeholder, clearable: true, onClear: { setQuery("") })
                        if filteredOptions.isEmpty {
                            WerewolfEmptyState(title: AnyView(Text(emptyText)))
                                .frame(maxWidth: .infinity)
                        } else {
                            WerewolfList(label: sheetTitle, variant: .grouped) {
                                ForEach(filteredOptions) { option in
                                    WerewolfListItem(
                                        action: {
                                            onValueChange(option.value)
                                            setOpen(false)
                                        },
                                        selected: option.value == value,
                                        trailing: option.value == value ? AnyView(WerewolfComboboxIndicatorRendering(isPressed: false)) : nil
                                    ) {
                                        Text(option.label)
                                    }.disabled(option.disabled)
                                }
                            }
                        }
                    }
                }
            }
            .werewolfInvalid(invalid)
    }
}

private struct WerewolfComboboxTrigger: View {
    @FocusState private var isFocused: Bool
    private let invalid: Bool
    private let leadingIcon: AnyView?
    private let placeholder: Bool
    private let size: WerewolfComboboxSize
    private let valueText: String
    private let action: () -> Void

    public init(
        valueText: String,
        invalid: Bool = false,
        leadingIcon: AnyView? = nil,
        placeholder: Bool = false,
        size: WerewolfComboboxSize = .md,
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
        .buttonStyle(WerewolfComboboxTriggerButtonStyle(invalid: invalid, leadingIcon: leadingIcon, placeholder: placeholder, size: size, valueText: valueText, isFocused: isFocused))
        .focused($isFocused)
    }
}

private struct WerewolfComboboxTriggerButtonStyle: ButtonStyle {
    let invalid: Bool
    let leadingIcon: AnyView?
    let placeholder: Bool
    let size: WerewolfComboboxSize
    let valueText: String
    let isFocused: Bool

    func makeBody(configuration: Configuration) -> some View {
        WerewolfComboboxTriggerRendering(invalid: invalid, leadingIcon: leadingIcon, placeholder: placeholder, size: size, valueText: valueText, isFocused: isFocused, isPressed: configuration.isPressed)
    }
}

private struct WerewolfComboboxTriggerRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.werewolfIcons) private var werewolfIcons
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    let invalid: Bool
    let leadingIcon: AnyView?
    let placeholder: Bool
    let size: WerewolfComboboxSize
    let valueText: String
    let isFocused: Bool
    let isPressed: Bool

    var body: some View {
        HStack(alignment: .center, spacing: groupGap ?? 0) {
            if let leadingIcon {
                leadingIcon
            }
            Text(valueText)
            Spacer()
            werewolfIcons.chevronDown
                .resizable()
                .scaledToFit()
                .frame(width: groupIconWidth ?? 0, height: groupIconHeight ?? 0)
                .foregroundStyle(groupIconColor ?? .clear)
                .accessibilityHidden(true)
        }
        .applying(groupFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
        .applying(groupColor) { $0.foregroundStyle($1) }
        .applying(groupPaddingInline) { $0.padding(.horizontal, $1) }
        .werewolfDynamicVerticalPadding()
        .applying(groupHeight) { $0.frame(minHeight: $1) }
        .applying(groupBoxShadow) { $0.werewolfInsetShadow($1, in: groupShape, edge: groupBorderWidth ?? 0) }
        .background(groupShape.fill(groupBackgroundColor ?? .clear))
        .werewolfBorder(groupBorderColor ?? .clear, width: groupBorderWidth ?? 0, dashed: !isEnabled, in: groupShape)
        .applying(groupBoxShadow) { $0.applyingShadows($1) }
        .werewolfRing(groupRingColor, width: groupRingWidth, in: groupShape)
        .onHover { isHovered = $0 }
        .animation(groupTransitionTimingFunction.flatMap { easing in groupTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
        .werewolfHitArea()
    }

    private var stateKey: [Bool] {
        [isHovered, isFocused, isEnabled]
    }

    private var groupBackgroundColor: Color? {
        // werewolf:property=group.background-color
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

    private var groupBorderColor: Color? {
        // werewolf:property=group.border-color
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

    private var groupBorderRadius: CGFloat? {
        // werewolf:property=group.border-radius
        return t.radiusElement
    }

    private var groupBorderWidth: CGFloat? {
        // werewolf:property=group.border-width
        return t.borderWidth
    }

    private var groupBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=group.box-shadow
        // werewolf:state=focus-visible
        if isFocused {
            return t.shadowGlowAccent
        }
        // werewolf:state=default
        return nil
    }

    private var groupColor: Color? {
        // werewolf:property=group.color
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

    private var groupFontFamily: String? {
        // werewolf:property=group.font-family
        return t.fontFamilySans
    }

    private var groupFontSize: CGFloat? {
        // werewolf:property=group.font-size
        return t.fontSizeInput
    }

    private var groupGap: CGFloat? {
        // werewolf:property=group.gap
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

    private var groupHeight: CGFloat? {
        // werewolf:property=group.height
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

    private var groupPaddingInline: CGFloat? {
        // werewolf:property=group.padding-inline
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

    private var groupRingColor: Color? {
        // werewolf:property=group.ring-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorBorder
        }
        // werewolf:state=default
        return nil
    }

    private var groupRingWidth: CGFloat? {
        // werewolf:property=group.ring-width
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineOffsetFocusRing + t.outlineWidthFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var groupTransitionDuration: TimeInterval? {
        // werewolf:property=group.transition-duration
        return t.durationFast
    }

    private var groupTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=group.transition-timing-function
        return t.easeStandard
    }

    private var groupIconColor: Color? {
        // werewolf:property=groupIcon.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=default
        return t.colorIconSecondary
    }

    private var groupIconHeight: CGFloat? {
        // werewolf:property=groupIcon.height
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

    private var groupIconWidth: CGFloat? {
        // werewolf:property=groupIcon.width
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

    private var groupShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: groupBorderRadius ?? 0, theme: t)
    }
}

private struct WerewolfComboboxIndicatorRendering: View {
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
