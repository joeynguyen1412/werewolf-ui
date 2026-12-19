// Generated file, must not be edited by hand. Source: components/textarea.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfTextareaSize {
    case sm
    case md
    case lg
    case xl
}

public struct WerewolfTextarea: View {
    private let invalid: Bool
    private let onValueChange: (String) -> Void
    private let placeholder: String
    private let readOnly: Bool
    private let rows: Double
    private let size: WerewolfTextareaSize
    private let value: String

    public init(
        value: String = "",
        onValueChange: @escaping (String) -> Void = { _ in },
        placeholder: String = "",
        invalid: Bool = false,
        readOnly: Bool = false,
        rows: Double = 3,
        size: WerewolfTextareaSize = .md
    ) {
        self.invalid = invalid
        self.onValueChange = onValueChange
        self.placeholder = placeholder
        self.readOnly = readOnly
        self.rows = rows
        self.size = size
        self.value = value
    }

    public var body: some View {
        WerewolfTextareaRendering(invalid: invalid, onValueChange: onValueChange, placeholder: placeholder, readOnly: readOnly, rows: rows, size: size, value: value, isPressed: false)
        .werewolfInvalid(invalid)
    }
}

private struct WerewolfTextareaRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @State private var isHovered = false
    @FocusState private var isFocused: Bool
    private let motion = WerewolfMotion()

    let invalid: Bool
    let onValueChange: (String) -> Void
    let placeholder: String
    let readOnly: Bool
    let rows: Double
    let size: WerewolfTextareaSize
    let value: String
    let isPressed: Bool

    var body: some View {
        VStack(alignment: .leading) {
            textField
        }
        .applying(groupFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular, lineHeight: groupLineHeight) }
        .applying(groupColor) { $0.foregroundStyle($1) }
        .applying(groupPaddingInline) { $0.padding(.horizontal, $1) }
        .applying(groupPaddingBlock) { $0.padding(.vertical, $1) }
        .applying(groupBoxShadow) { $0.werewolfInsetShadow($1, in: groupShape, edge: groupBorderWidth ?? 0) }
        .background(groupShape.fill(groupBackgroundColor ?? .clear))
        .werewolfBorder(groupBorderColor ?? .clear, width: groupBorderWidth ?? 0, dashed: !isEnabled, in: groupShape)
        .applying(groupBoxShadow) { $0.applyingShadows($1) }
        .werewolfRing(groupRingColor, width: groupRingWidth, in: groupShape)
        .onHover { isHovered = $0 }
        .animation(groupTransitionTimingFunction.flatMap { easing in groupTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
        .frame(maxWidth: .infinity, alignment: .leading)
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
        return t.radiusContainer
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

    private var groupLineHeight: CGFloat? {
        // werewolf:property=group.line-height
        return t.bodyLeading
    }

    private var groupPaddingBlock: CGFloat? {
        // werewolf:property=group.padding-block
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingXs
        // werewolf:size=md
        case .md:
            return t.spacingXs
        // werewolf:size=lg
        case .lg:
            return t.spacingSm
        // werewolf:size=xl
        case .xl:
            return t.spacingMd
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
        return t.radiusContainer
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

    private var rootLineHeight: CGFloat? {
        // werewolf:property=root.line-height
        return t.bodyLeading
    }

    private var rootMinHeight: CGFloat? {
        // werewolf:property=root.min-height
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

    private var rootPaddingBlock: CGFloat? {
        // werewolf:property=root.padding-block
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingXs
        // werewolf:size=md
        case .md:
            return t.spacingXs
        // werewolf:size=lg
        case .lg:
            return t.spacingSm
        // werewolf:size=xl
        case .xl:
            return t.spacingMd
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

    private var countColor: Color? {
        // werewolf:property=count.color
        return t.colorTextTertiary
    }

    private var countFontFamily: String? {
        // werewolf:property=count.font-family
        return t.fontFamilyMono
    }

    private var countFontSize: CGFloat? {
        // werewolf:property=count.font-size
        return t.fontSizeXs
    }

    private var groupShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: groupBorderRadius ?? 0, theme: t)
    }

    @ViewBuilder
    private var textField: some View {
        ZStack(alignment: .topLeading) {
            if value.isEmpty && !placeholder.isEmpty {
                Text(placeholder)
                .allowsHitTesting(false)
                .accessibilityHidden(true)
                .applying(rootFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular, lineHeight: rootLineHeight) }
                .applying(placeholderColor) { $0.foregroundStyle($1) }
            }
            TextField("", text: fieldText, axis: .vertical)
            .textFieldStyle(.plain)
            .lineLimit(Int(rows), reservesSpace: true)
            .applying(rootFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular, lineHeight: rootLineHeight) }
            .applying(rootColor) { $0.foregroundStyle($1) }
            .accessibilityLabel(placeholder)
        }
        .focused($isFocused)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var fieldText: Binding<String> {
        if readOnly {
            return .constant(value)
        }
        return Binding(get: { value }, set: { onValueChange($0) })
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
