// Generated file, must not be edited by hand. Source: components/tabs.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfTabsSize {
    case sm
    case md
    case lg
    case xl
}

public enum WerewolfTabsVariant {
    case underline
    case segmented
}

fileprivate struct WerewolfTabsSelection {
    let value: String?
    let select: (String) -> Void
    let fullWidth: Bool
    let size: WerewolfTabsSize
    let variant: WerewolfTabsVariant
    let markNamespace: Namespace.ID?
    var markOffsetY: CGFloat
}

private struct WerewolfTabsKey: EnvironmentKey {
    static let defaultValue = WerewolfTabsSelection(value: nil, select: { _ in }, fullWidth: false, size: .md, variant: .underline, markNamespace: nil, markOffsetY: 0)
}

private extension EnvironmentValues {
    var werewolfTabs: WerewolfTabsSelection {
        get { self[WerewolfTabsKey.self] }
        set { self[WerewolfTabsKey.self] = newValue }
    }
}

public struct WerewolfTabs<ListContent: View, ContentContent: View>: View {
    @State private var storedValue: String?
    @Namespace private var markNamespace
    private let value: String?
    private let onValueChange: ((String) -> Void)?
    private let fullWidth: Bool
    private let size: WerewolfTabsSize
    private let variant: WerewolfTabsVariant
    private let list: ListContent
    private let content: ContentContent

    public init(
        value: String?,
        onValueChange: @escaping (String) -> Void,
        fullWidth: Bool = false,
        size: WerewolfTabsSize = .md,
        variant: WerewolfTabsVariant = .underline,
        @ViewBuilder list: () -> ListContent,
        @ViewBuilder content: () -> ContentContent
    ) {
        self.value = value
        self.onValueChange = onValueChange
        self._storedValue = State(initialValue: nil)
        self.fullWidth = fullWidth
        self.size = size
        self.variant = variant
        self.list = list()
        self.content = content()
    }

    public init(
        defaultValue: String? = nil,
        fullWidth: Bool = false,
        size: WerewolfTabsSize = .md,
        variant: WerewolfTabsVariant = .underline,
        @ViewBuilder list: () -> ListContent,
        @ViewBuilder content: () -> ContentContent
    ) {
        self.value = nil
        self.onValueChange = nil
        self._storedValue = State(initialValue: defaultValue)
        self.fullWidth = fullWidth
        self.size = size
        self.variant = variant
        self.list = list()
        self.content = content()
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
        WerewolfTabsRendering(fullWidth: fullWidth, size: size, variant: variant, isPressed: false, list: list, content: content)
            .environment(\.werewolfTabs, WerewolfTabsSelection(value: resolvedValue, select: select, fullWidth: fullWidth, size: size, variant: variant, markNamespace: markNamespace, markOffsetY: 0))
            .accessibilityElement(children: .contain)
    }
}

private struct WerewolfTabsRendering<ListContent: View, ContentContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    let fullWidth: Bool
    let size: WerewolfTabsSize
    let variant: WerewolfTabsVariant
    let isPressed: Bool
    let list: ListContent
    let content: ContentContent

    var body: some View {
        VStack(alignment: .leading, spacing: rootGap ?? 0) {
            HStack(alignment: .center, spacing: listGap ?? 0) {
                list
            }
            .applying(listPadding) { $0.padding($1) }
            .applying(listPaddingBottom) { $0.padding(.bottom, $1) }
            .applying(listHeight) { $0.frame(minHeight: $1) }
            .frame(maxWidth: fullWidth ? .infinity : nil)
            .applying(listInsetShadow) { $0.werewolfInsetShadow($1, in: listShape, edge: listBorderWidth ?? 0) }
            .background(listShape.fill(listBackgroundColor ?? .clear))
            .overlay(listShape.strokeBorder(listBorderColor ?? .clear, lineWidth: listBorderWidth ?? 0))
            .overlay(alignment: .bottom) { Rectangle().fill(listBorderColor ?? .clear).frame(height: listBorderBottomWidth ?? 0) }
            .transformEnvironment(\.werewolfTabs) { $0.markOffsetY = listPaddingBottom ?? 0 }
            content
        }
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        return t.spacingLg
    }

    private var listBackgroundColor: Color? {
        // werewolf:property=list.background-color
        switch variant {
        // werewolf:variant=underline
        case .underline:
            return nil
        // werewolf:variant=segmented
        case .segmented:
            return t.colorBackgroundSunken
        }
    }

    private var listBorderBottomWidth: CGFloat? {
        // werewolf:property=list.border-bottom-width
        switch variant {
        // werewolf:variant=underline
        case .underline:
            return t.borderWidth
        // werewolf:variant=segmented
        case .segmented:
            return nil
        }
    }

    private var listBorderColor: Color? {
        // werewolf:property=list.border-color
        return t.colorBorder
    }

    private var listBorderRadius: CGFloat? {
        // werewolf:property=list.border-radius
        switch variant {
        // werewolf:variant=underline
        case .underline:
            return nil
        // werewolf:variant=segmented
        case .segmented:
            return t.radiusElement
        }
    }

    private var listBorderWidth: CGFloat? {
        // werewolf:property=list.border-width
        switch variant {
        // werewolf:variant=underline
        case .underline:
            return nil
        // werewolf:variant=segmented
        case .segmented:
            return t.borderWidth
        }
    }

    private var listGap: CGFloat? {
        // werewolf:property=list.gap
        switch variant {
        // werewolf:variant=underline
        case .underline:
            return t.spacingXs
        // werewolf:variant=segmented
        case .segmented:
            return t.spacing2xs
        }
    }

    private var listHeight: CGFloat? {
        // werewolf:property=list.height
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

    private var listInsetShadow: [WerewolfShadowLayer]? {
        // werewolf:property=list.inset-shadow
        switch variant {
        // werewolf:variant=underline
        case .underline:
            return nil
        // werewolf:variant=segmented
        case .segmented:
            return t.shadowInset
        }
    }

    private var listPadding: CGFloat? {
        // werewolf:property=list.padding
        switch variant {
        // werewolf:variant=underline
        case .underline:
            return nil
        // werewolf:variant=segmented
        case .segmented:
            return t.spacing2xs
        }
    }

    private var listPaddingBottom: CGFloat? {
        // werewolf:property=list.padding-bottom
        switch variant {
        // werewolf:variant=underline
        case .underline:
            return t.spacingXs
        // werewolf:variant=segmented
        case .segmented:
            return nil
        }
    }

    private var listShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: listBorderRadius ?? 0, theme: t)
    }
}

public struct WerewolfTabsTrigger: View {
    @Environment(\.werewolfTabs) private var selection
    @Environment(\.werewolfStrings) private var strings
    @FocusState private var isFocused: Bool
    private let value: String
    private let icon: AnyView?
    private let label: AnyView?

    public init(
        value: String,
        icon: AnyView? = nil,
        label: AnyView? = nil
    ) {
        self.value = value
        self.icon = icon
        self.label = label
    }

    private var checked: Bool {
        selection.value == value
    }

    public var body: some View {
        Toggle(isOn: Binding(get: { checked }, set: { _ in selection.select(value) })) {
            WerewolfTabsTriggerRendering(fullWidth: selection.fullWidth, selected: checked, size: selection.size, variant: selection.variant, icon: icon, label: label, isFocused: isFocused, onToggle: { selection.select(value) }, markNamespace: selection.markNamespace, markOffsetY: selection.markOffsetY)
        }
        .toggleStyle(WerewolfTabsTriggerToggleStyle())
        .focused($isFocused)
        .accessibilityAddTraits(checked ? .isSelected : [])
        .accessibilityValue(Text(checked ? strings.selected : strings.notSelected))
        .zIndex(checked ? 0 : 1)
    }
}

private struct WerewolfTabsTriggerRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @State private var isPressed = false
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    let fullWidth: Bool
    let selected: Bool
    let size: WerewolfTabsSize
    let variant: WerewolfTabsVariant
    let icon: AnyView?
    let label: AnyView?
    let isFocused: Bool
    let onToggle: () -> Void
    let markNamespace: Namespace.ID?
    let markOffsetY: CGFloat

    var body: some View {
        HStack(alignment: .center, spacing: triggerGap ?? 0) {
            if let icon {
                icon
                    .applying(iconColor) { $0.foregroundStyle($1) }
                    .applying(iconWidth) { $0.font(.system(size: $1)).frame(width: $1) }
                    .applying(iconHeight) { $0.frame(height: $1) }
            }
            if let label {
                label
            }
        }
        .applying(triggerFontSize) { $0.werewolfFont(.sans, size: $1, weight: triggerFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
        .applying(triggerColor) { $0.foregroundStyle($1) }
        .applying(triggerPaddingInline) { $0.padding(.horizontal, $1) }
        .werewolfDynamicVerticalPadding()
        .applying(triggerHeight) { $0.frame(minHeight: $1) }
        .frame(maxWidth: fullWidth ? .infinity : nil)
        .werewolfOverlay(triggerOverlay ?? .clear, in: triggerShape, active: triggerOverlay != nil)
        .werewolfPressScale(triggerScale != nil)
        .werewolfFocusRing(triggerOutlineColor != nil, in: triggerShape)
        .animation(triggerTransitionTimingFunction.flatMap { easing in triggerTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
        .background(alignment: .bottom) {
            ZStack(alignment: .bottom) {
                if selected {
                    markShape
                        .fill(.clear)
                        .werewolfSeatBackground(markShape, color: markBackgroundColor, seated: markBackgroundColor == t.colorBackgroundSeatTop, theme: t)
                        .applying(markBoxShadow) { $0.werewolfInsetShadow($1, in: markShape, edge: 0) }
                        .applying(markHeight) { $0.frame(height: $1) }
                        .applying(markBoxShadow) { $0.applyingShadows($1) }
                        .offset(y: markHeight == nil ? 0 : markOffsetY)
                        .applying(markNamespace) { $0.matchedGeometryEffect(id: "mark", in: $1) }
                }
            }
            .animation(indicatorTransitionTimingFunction.flatMap { easing in indicatorTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: selected)
        }
        .onHover { isHovered = $0 }
        .werewolfHitArea(horizontal: true, vertical: false)
        .werewolfToggleTap(isPressed: $isPressed, perform: onToggle)
    }

    private var stateKey: [Bool] {
        [isPressed, isHovered, isFocused, isEnabled, selected]
    }

    private var markBackgroundColor: Color? {
        // werewolf:property=mark.background-color
        switch variant {
        // werewolf:variant=underline
        case .underline:
            // werewolf:state=selected
            if selected {
                return t.colorAccent
            }
            // werewolf:state=default
            return nil
        // werewolf:variant=segmented
        case .segmented:
            // werewolf:state=selected
            if selected {
                return t.colorBackgroundSeatTop
            }
            // werewolf:state=default
            return nil
        }
    }

    private var markBorderRadius: CGFloat? {
        // werewolf:property=mark.border-radius
        switch variant {
        // werewolf:variant=underline
        case .underline:
            return nil
        // werewolf:variant=segmented
        case .segmented:
            return t.radiusElement - t.spacing2xs
        }
    }

    private var markBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=mark.box-shadow
        switch variant {
        // werewolf:variant=underline
        case .underline:
            return nil
        // werewolf:variant=segmented
        case .segmented:
            // werewolf:state=selected
            if selected {
                return t.shadowSeat
            }
            // werewolf:state=default
            return nil
        }
    }

    private var markHeight: CGFloat? {
        // werewolf:property=mark.height
        switch variant {
        // werewolf:variant=underline
        case .underline:
            return t.spacing2xs
        // werewolf:variant=segmented
        case .segmented:
            return nil
        }
    }

    private var triggerBorderRadius: CGFloat? {
        // werewolf:property=trigger.border-radius
        switch variant {
        // werewolf:variant=underline
        case .underline:
            return t.radiusElement
        // werewolf:variant=segmented
        case .segmented:
            return nil
        }
    }

    private var triggerColor: Color? {
        // werewolf:property=trigger.color
        switch variant {
        // werewolf:variant=underline
        case .underline:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorTextDisabled
            }
            // werewolf:state=selected
            if selected {
                return t.colorTextPrimary
            }
            // werewolf:state=default
            return t.colorTextSecondary
        // werewolf:variant=segmented
        case .segmented:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorTextDisabled
            }
            // werewolf:state=hover
            if isHovered {
                return t.colorTextPrimary
            }
            // werewolf:state=selected
            if selected {
                return t.colorTextPrimary
            }
            // werewolf:state=default
            return t.colorTextSecondary
        }
    }

    private var triggerFontFamily: String? {
        // werewolf:property=trigger.font-family
        return t.fontFamilySans
    }

    private var triggerFontSize: CGFloat? {
        // werewolf:property=trigger.font-size
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.fontSizeSm
        // werewolf:size=md
        case .md:
            return t.fontSizeSm
        // werewolf:size=lg
        case .lg:
            return t.fontSizeSm
        // werewolf:size=xl
        case .xl:
            return t.fontSizeMd
        }
    }

    private var triggerFontWeight: Double? {
        // werewolf:property=trigger.font-weight
        return t.fontWeightMedium
    }

    private var triggerGap: CGFloat? {
        // werewolf:property=trigger.gap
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

    private var triggerHeight: CGFloat? {
        // werewolf:property=trigger.height
        switch size {
        // werewolf:size=sm
        case .sm:
            switch variant {
            // werewolf:variant=underline
            case .underline:
                return t.sizeElementSm - t.spacingXs - t.borderWidth
            // werewolf:variant=segmented
            case .segmented:
                return t.sizeElementSm - t.spacing2xs * 2 - t.borderWidth * 2
            }
        // werewolf:size=md
        case .md:
            switch variant {
            // werewolf:variant=underline
            case .underline:
                return t.sizeElementMd - t.spacingXs - t.borderWidth
            // werewolf:variant=segmented
            case .segmented:
                return t.sizeElementMd - t.spacing2xs * 2 - t.borderWidth * 2
            }
        // werewolf:size=lg
        case .lg:
            switch variant {
            // werewolf:variant=underline
            case .underline:
                return t.sizeElementLg - t.spacingXs - t.borderWidth
            // werewolf:variant=segmented
            case .segmented:
                return t.sizeElementLg - t.spacing2xs * 2 - t.borderWidth * 2
            }
        // werewolf:size=xl
        case .xl:
            switch variant {
            // werewolf:variant=underline
            case .underline:
                return t.sizeElementXl - t.spacingXs - t.borderWidth
            // werewolf:variant=segmented
            case .segmented:
                return t.sizeElementXl - t.spacing2xs * 2 - t.borderWidth * 2
            }
        }
    }

    private var triggerOutlineColor: Color? {
        // werewolf:property=trigger.outline-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var triggerOutlineOffset: CGFloat? {
        // werewolf:property=trigger.outline-offset
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var triggerOutlineWidth: CGFloat? {
        // werewolf:property=trigger.outline-width
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineWidthFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var triggerOverlay: Color? {
        // werewolf:property=trigger.overlay
        switch variant {
        // werewolf:variant=underline
        case .underline:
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
        // werewolf:variant=segmented
        case .segmented:
            return nil
        }
    }

    private var triggerPaddingInline: CGFloat? {
        // werewolf:property=trigger.padding-inline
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

    private var triggerScale: Double? {
        // werewolf:property=trigger.scale
        // werewolf:state=pressed
        if isPressed {
            return t.scalePressed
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

    private var iconColor: Color? {
        // werewolf:property=icon.color
        switch variant {
        // werewolf:variant=underline
        case .underline:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorIconDisabled
            }
            // werewolf:state=selected
            if selected {
                return t.colorIconPrimary
            }
            // werewolf:state=default
            return t.colorIconSecondary
        // werewolf:variant=segmented
        case .segmented:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorIconDisabled
            }
            // werewolf:state=hover
            if isHovered {
                return t.colorIconPrimary
            }
            // werewolf:state=selected
            if selected {
                return t.colorIconPrimary
            }
            // werewolf:state=default
            return t.colorIconSecondary
        }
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

    private var indicatorTransitionDuration: TimeInterval? {
        // werewolf:property=indicator.transition-duration
        return t.durationSeat
    }

    private var indicatorTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=indicator.transition-timing-function
        return t.easeSeat
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        return t.spacingLg
    }

    private var markShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: markBorderRadius ?? 0, theme: t)
    }

    private var triggerShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: triggerBorderRadius ?? 0, theme: t)
    }
}

private struct WerewolfTabsTriggerToggleStyle: ToggleStyle {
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
