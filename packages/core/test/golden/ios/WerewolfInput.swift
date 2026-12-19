// Generated file, must not be edited by hand. Source: components/input.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfContentType {
    case none
    case name
    case email
    case username
    case password
    case newPassword
    case oneTimeCode
    case phone
    case url
}

public enum WerewolfKeyboard {
    case `default`
    case email
    case number
    case phone
    case url
}

public enum WerewolfReturnKey {
    case `default`
    case next
    case go
    case done
    case search
    case send
}

public enum WerewolfInputSize {
    case sm
    case md
    case lg
    case xl
}

public struct WerewolfInput: View {
    @Environment(\.werewolfStrings) private var strings
    private let clearLabel: String?
    private let clearable: Bool
    private let contentType: WerewolfContentType
    private let invalid: Bool
    private let keyboard: WerewolfKeyboard
    private let leadingIcon: AnyView?
    private let leadingText: AnyView?
    private let loading: Bool
    private let loadingLabel: String?
    private let onClear: () -> Void
    private let onSubmit: () -> Void
    private let onValueChange: (String) -> Void
    private let placeholder: String
    private let readOnly: Bool
    private let returnKey: WerewolfReturnKey
    private let secure: Bool
    private let showPasswordLabel: String?
    private let showPasswordToggle: Bool
    private let size: WerewolfInputSize
    private let trailingIcon: AnyView?
    private let trailingText: AnyView?
    private let value: String

    public struct WerewolfAbsentSlot: View {
        public var body: some View { EmptyView() }
    }

    public init<LeadingIconSlot: View, LeadingTextSlot: View, TrailingIconSlot: View, TrailingTextSlot: View>(
        value: String = "",
        onValueChange: @escaping (String) -> Void = { _ in },
        placeholder: String = "",
        keyboard: WerewolfKeyboard = .default,
        leadingIcon: LeadingIconSlot? = nil as WerewolfAbsentSlot?,
        clearable: Bool = false,
        secure: Bool = false,
        showPasswordToggle: Bool = false,
        clearLabel: String? = nil,
        contentType: WerewolfContentType = .none,
        invalid: Bool = false,
        leadingText: LeadingTextSlot? = nil as WerewolfAbsentSlot?,
        loading: Bool = false,
        loadingLabel: String? = nil,
        onClear: @escaping () -> Void = {},
        onSubmit: @escaping () -> Void = {},
        readOnly: Bool = false,
        returnKey: WerewolfReturnKey = .default,
        showPasswordLabel: String? = nil,
        size: WerewolfInputSize = .md,
        trailingIcon: TrailingIconSlot? = nil as WerewolfAbsentSlot?,
        trailingText: TrailingTextSlot? = nil as WerewolfAbsentSlot?
    ) {
        self.clearLabel = clearLabel
        self.clearable = clearable
        self.contentType = contentType
        self.invalid = invalid
        self.keyboard = keyboard
        self.leadingIcon = leadingIcon.map { AnyView($0) }
        self.leadingText = leadingText.map { AnyView($0) }
        self.loading = loading
        self.loadingLabel = loadingLabel
        self.onClear = onClear
        self.onSubmit = onSubmit
        self.onValueChange = onValueChange
        self.placeholder = placeholder
        self.readOnly = readOnly
        self.returnKey = returnKey
        self.secure = secure
        self.showPasswordLabel = showPasswordLabel
        self.showPasswordToggle = showPasswordToggle
        self.size = size
        self.trailingIcon = trailingIcon.map { AnyView($0) }
        self.trailingText = trailingText.map { AnyView($0) }
        self.value = value
    }

    public var body: some View {
        WerewolfInputRendering(clearLabel: clearLabel ?? strings.clear, clearable: clearable, contentType: contentType, invalid: invalid, keyboard: keyboard, leadingIcon: leadingIcon, leadingText: leadingText, loading: loading, loadingLabel: loadingLabel ?? strings.loading, onClear: onClear, onSubmit: onSubmit, onValueChange: onValueChange, placeholder: placeholder, readOnly: readOnly, returnKey: returnKey, secure: secure, showPasswordLabel: showPasswordLabel ?? strings.showPassword, showPasswordToggle: showPasswordToggle, size: size, trailingIcon: trailingIcon, trailingText: trailingText, value: value, isPressed: false)
        .werewolfInvalid(invalid)
    }
}

private struct WerewolfInputRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.werewolfIcons) private var werewolfIcons
    @Environment(\.werewolfStrings) private var strings
    @State private var passwordShown = false
    @State private var isHovered = false
    @FocusState private var isFocused: Bool
    private let motion = WerewolfMotion()

    let clearLabel: String
    let clearable: Bool
    let contentType: WerewolfContentType
    let invalid: Bool
    let keyboard: WerewolfKeyboard
    let leadingIcon: AnyView?
    let leadingText: AnyView?
    let loading: Bool
    let loadingLabel: String
    let onClear: () -> Void
    let onSubmit: () -> Void
    let onValueChange: (String) -> Void
    let placeholder: String
    let readOnly: Bool
    let returnKey: WerewolfReturnKey
    let secure: Bool
    let showPasswordLabel: String
    let showPasswordToggle: Bool
    let size: WerewolfInputSize
    let trailingIcon: AnyView?
    let trailingText: AnyView?
    let value: String
    let isPressed: Bool

    var body: some View {
        HStack(spacing: 0) {
            leadingSegment
            middleSegment
            trailingSegment
        }
        .applying(groupFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
        .applying(groupColor) { $0.foregroundStyle($1) }
        .applying(groupHeight) { $0.frame(minHeight: $1) }
        .fixedSize(horizontal: false, vertical: true)
        .applying(groupBoxShadow) { $0.werewolfInsetShadow($1, in: groupShape, edge: groupBorderWidth ?? 0) }
        .background(groupShape.fill(groupBackgroundColor ?? .clear))
        .clipShape(groupShape)
        .werewolfBorder(groupBorderColor ?? .clear, width: groupBorderWidth ?? 0, dashed: !isEnabled, in: groupShape)
        .applying(groupBoxShadow) { $0.applyingShadows($1) }
        .werewolfRing(groupRingColor, width: groupRingWidth, in: groupShape)
        .onHover { isHovered = $0 }
        .animation(groupTransitionTimingFunction.flatMap { easing in groupTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
        .frame(maxWidth: .infinity, alignment: .leading)
        .werewolfHitArea()
        .accessibilityValue(loading ? loadingLabel : "")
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

    private var addonBackgroundColor: Color? {
        // werewolf:property=addon.background-color
        // werewolf:state=disabled
        if !isEnabled {
            return nil
        }
        // werewolf:state=default
        return t.colorBackgroundSunken
    }

    private var addonBorderColor: Color? {
        // werewolf:property=addon.border-color
        return t.colorBorder
    }

    private var addonBorderInlineEndWidth: CGFloat? {
        // werewolf:property=addon.border-inline-end-width
        return t.borderWidth
    }

    private var addonBorderInlineStartWidth: CGFloat? {
        // werewolf:property=addon.border-inline-start-width
        return t.borderWidth
    }

    private var addonColor: Color? {
        // werewolf:property=addon.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorTextDisabled
        }
        // werewolf:state=default
        return t.colorTextSecondary
    }

    private var addonFontFamily: String? {
        // werewolf:property=addon.font-family
        return t.fontFamilySans
    }

    private var addonFontSize: CGFloat? {
        // werewolf:property=addon.font-size
        return t.fontSizeInput
    }

    private var addonPaddingInline: CGFloat? {
        // werewolf:property=addon.padding-inline
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingSm
        // werewolf:size=md
        case .md:
            return t.spacingSm
        // werewolf:size=lg
        case .lg:
            return t.spacingMd
        // werewolf:size=xl
        case .xl:
            return t.spacingLg
        }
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

    private var placeholderColor: Color? {
        // werewolf:property=placeholder.color
        return t.colorTextSecondary
    }

    private var groupButtonHeight: CGFloat? {
        // werewolf:property=groupButton.height
        return t.sizeInlineMd
    }

    private var groupButtonMinWidth: CGFloat? {
        // werewolf:property=groupButton.min-width
        return t.sizeInlineMd
    }

    private var groupShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: groupBorderRadius ?? 0, theme: t)
    }

    private var addonShape: some InsettableShape {
        RoundedRectangle(cornerRadius: 0)
    }

    @ViewBuilder
    private var leadingSegment: some View {
        if let leadingText {
            leadingText
                .applying(addonFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                .applying(addonColor) { $0.foregroundStyle($1) }
                .werewolfDynamicVerticalPadding()
                .frame(maxHeight: .infinity)
                .applying(addonPaddingInline) { $0.padding(.horizontal, $1) }
                .background(addonShape.fill(addonBackgroundColor ?? .clear))
                .overlay(addonShape.strokeBorder(addonBorderColor ?? .clear, lineWidth: 0))
                .overlay(alignment: .trailing) { Rectangle().fill(addonBorderColor ?? .clear).frame(width: addonBorderInlineEndWidth ?? 0) }
        }
    }

    @ViewBuilder
    private var middleSegment: some View {
        HStack(alignment: .center, spacing: groupGap ?? 0) {
            if let leadingIcon {
                leadingIcon
                    .applying(groupIconColor) { $0.foregroundStyle($1) }
                    .applying(groupIconWidth) { $0.frame(width: $1) }
                    .applying(groupIconHeight) { $0.frame(height: $1) }
            }
            textField
            if loading {
                WerewolfSpinnerArc(size: groupIconWidth ?? 0)
                    .applying(groupIconColor) { $0.foregroundStyle($1) }
                    .applying(groupIconWidth) { $0.frame(width: $1) }
                    .applying(groupIconHeight) { $0.frame(height: $1) }
                    .accessibilityLabel(loadingLabel)
            }
            if clearable {
                if !value.isEmpty && isEnabled && !readOnly {
                    Button(action: {
                        onValueChange("")
                        onClear()
                        isFocused = true
                    }) {
                        glyph(werewolfIcons.clear)
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(clearLabel)
                    .frame(height: groupButtonHeight ?? 0)
                    .frame(minWidth: groupButtonMinWidth ?? 0)
                    .werewolfHitArea()
                }
            }
            if showPasswordToggle {
                Button(action: { passwordShown.toggle() }) {
                    if passwordShown {
                        glyph(werewolfIcons.eyeOff)
                    }
                    else {
                        glyph(werewolfIcons.eye)
                    }
                }
                .buttonStyle(.plain)
                .accessibilityLabel(showPasswordLabel)
                .accessibilityValue(Text(passwordShown ? strings.pressed : ""))
                .frame(height: groupButtonHeight ?? 0)
                .frame(minWidth: groupButtonMinWidth ?? 0)
                .werewolfHitArea()
            }
            if let trailingIcon {
                trailingIcon
                    .applying(groupIconColor) { $0.foregroundStyle($1) }
                    .applying(groupIconWidth) { $0.frame(width: $1) }
                    .applying(groupIconHeight) { $0.frame(height: $1) }
            }
        }
        .applying(groupPaddingInline) { $0.padding(.horizontal, $1) }
        .werewolfDynamicVerticalPadding()
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    @ViewBuilder
    private var trailingSegment: some View {
        if let trailingText {
            trailingText
                .applying(addonFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                .applying(addonColor) { $0.foregroundStyle($1) }
                .werewolfDynamicVerticalPadding()
                .frame(maxHeight: .infinity)
                .applying(addonPaddingInline) { $0.padding(.horizontal, $1) }
                .background(addonShape.fill(addonBackgroundColor ?? .clear))
                .overlay(addonShape.strokeBorder(addonBorderColor ?? .clear, lineWidth: 0))
                .overlay(alignment: .leading) { Rectangle().fill(addonBorderColor ?? .clear).frame(width: addonBorderInlineStartWidth ?? 0) }
        }
    }

    @ViewBuilder
    private var textField: some View {
        ZStack(alignment: .leading) {
            if value.isEmpty && !placeholder.isEmpty {
                Text(placeholder)
                .allowsHitTesting(false)
                .accessibilityHidden(true)
                .applying(rootFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                .applying(placeholderColor) { $0.foregroundStyle($1) }
            }
            Group {
                if secure && !passwordShown {
                    SecureField("", text: fieldText)
                }
                else {
                    TextField("", text: fieldText)
                }
            }
            .textFieldStyle(.plain)
            .applying(rootFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
            .applying(rootColor) { $0.foregroundStyle($1) }
            .accessibilityLabel(placeholder)
        }
        .focused($isFocused)
        .keyboardType(fieldKeyboard)
        .textContentType(fieldContentType)
        .submitLabel(fieldSubmitLabel)
        .onSubmit { if !readOnly { onSubmit() } }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var fieldText: Binding<String> {
        if readOnly {
            return .constant(value)
        }
        return Binding(get: { value }, set: { onValueChange($0) })
    }

    private var fieldKeyboard: UIKeyboardType {
        switch keyboard {
            case .default: return .default
            case .email: return .emailAddress
            case .number: return .decimalPad
            case .phone: return .phonePad
            case .url: return .URL
        }
    }

    private var fieldContentType: UITextContentType? {
        switch contentType {
            case .none: return nil
            case .name: return .name
            case .email: return .emailAddress
            case .username: return .username
            case .password: return .password
            case .newPassword: return .newPassword
            case .oneTimeCode: return .oneTimeCode
            case .phone: return .telephoneNumber
            case .url: return .URL
        }
    }

    private var fieldSubmitLabel: SubmitLabel {
        switch returnKey {
            case .default: return .return
            case .next: return .next
            case .go: return .go
            case .done: return .done
            case .search: return .search
            case .send: return .send
        }
    }

    @ViewBuilder
    private func glyph(_ image: Image) -> some View {
        image
        .resizable()
        .scaledToFit()
        .frame(width: groupIconWidth ?? 0, height: groupIconHeight ?? 0)
        .foregroundStyle(groupIconColor ?? .clear)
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
