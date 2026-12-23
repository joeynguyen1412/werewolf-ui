// Generated file, must not be edited by hand. Source: components/accordion.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

fileprivate struct WerewolfAccordionSelection {
    let value: String?
    let toggle: (String) -> Void
    let enabled: Bool
}

private struct WerewolfAccordionKey: EnvironmentKey {
    static let defaultValue = WerewolfAccordionSelection(value: nil, toggle: { _ in }, enabled: true)
}

private extension EnvironmentValues {
    var werewolfAccordion: WerewolfAccordionSelection {
        get { self[WerewolfAccordionKey.self] }
        set { self[WerewolfAccordionKey.self] = newValue }
    }
}

public struct WerewolfAccordion<ItemContent: View>: View {
    @Environment(\.isEnabled) private var isEnabled
    @State private var storedValue: String?
    private let value: String?
    private let onValueChange: ((String) -> Void)?
    private let collapsible: Bool
    private let disabled: Bool
    private let item: ItemContent

    public init(
        value: String?,
        onValueChange: @escaping (String) -> Void,
        collapsible: Bool = true,
        disabled: Bool = false,
        @ViewBuilder item: () -> ItemContent
    ) {
        self.value = value
        self.onValueChange = onValueChange
        self._storedValue = State(initialValue: nil)
        self.collapsible = collapsible
        self.disabled = disabled
        self.item = item()
    }

    public init(
        defaultValue: String? = nil,
        collapsible: Bool = true,
        disabled: Bool = false,
        @ViewBuilder item: () -> ItemContent
    ) {
        self.value = nil
        self.onValueChange = nil
        self._storedValue = State(initialValue: defaultValue)
        self.collapsible = collapsible
        self.disabled = disabled
        self.item = item()
    }

    private var resolvedValue: String? {
        if onValueChange != nil { return value }
        return storedValue
    }

    private func toggle(_ picked: String) {
        if picked == resolvedValue {
            guard collapsible else { return }
            if let onValueChange { onValueChange("") }
            else { storedValue = nil }
        } else {
            if let onValueChange { onValueChange(picked) }
            else { storedValue = picked }
        }
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            item
        }
            .frame(maxWidth: .infinity, alignment: .leading)
            .disabled(disabled)
            .environment(\.werewolfAccordion, WerewolfAccordionSelection(value: resolvedValue, toggle: toggle, enabled: !disabled && isEnabled))
            .accessibilityElement(children: .contain)
    }
}

public struct WerewolfAccordionItem<ContentContent: View>: View {
    @Environment(\.werewolfAccordion) private var selection
    @Environment(\.isEnabled) private var isEnabled
    private let value: String
    private let title: String
    private let disabled: Bool
    private let content: ContentContent

    public init(
        value: String,
        title: String,
        disabled: Bool = false,
        @ViewBuilder content: () -> ContentContent
    ) {
        self.value = value
        self.title = title
        self.disabled = disabled
        self.content = content()
    }

    private var open: Bool { selection.value == value }
    private var effectiveDisabled: Bool { disabled || !selection.enabled || !isEnabled }

    public var body: some View {
        WerewolfAccordionItemRendering(open: open, title: title, content: content, onToggle: { selection.toggle(value) })
            .disabled(effectiveDisabled)
    }
}

private struct WerewolfAccordionItemRendering<ContentContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons
    @Environment(\.werewolfStrings) private var strings
    @Environment(\.isEnabled) private var isEnabled
    @FocusState private var isFocused: Bool
    private let motion = WerewolfMotion()

    let open: Bool
    let title: String
    let content: ContentContent
    let onToggle: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Button(action: {
                withAnimation(open ? contentExitAnimation : contentAnimation) {
                    onToggle()
                }
            }) {
                HStack(alignment: .center, spacing: triggerGap ?? 0) {
                    Text(title)
                        .applying(triggerFontSize) { $0.werewolfFont(.sans, size: $1, weight: triggerFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                        .applying(triggerColor) { $0.foregroundStyle($1) }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .fixedSize(horizontal: false, vertical: true)
                    werewolfIcons.chevronDown
                        .resizable()
                        .scaledToFit()
                        .werewolfIconMdFrame()
                        .applying(iconColor) { $0.foregroundStyle($1) }
                        .werewolfHalfTurn(open, animation: iconAnimation)
                        .accessibilityHidden(true)
                }
                .applying(triggerPaddingBlock) { $0.padding(.vertical, $1) }
                .applying(triggerMinHeight) { $0.frame(minHeight: $1) }
                .contentShape(Rectangle())
                .werewolfHitArea()
                .werewolfFocusRing(triggerOutlineColor != nil, in: triggerShape)
            }
            .buttonStyle(.plain)
            .focused($isFocused)
            .accessibilityAddTraits(.isHeader)
            .accessibilityValue(Text(open ? strings.expanded : strings.collapsed))
            if open {
                VStack(alignment: .leading, spacing: 0) {
                    content
                        .applying(contentFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                        .applying(contentColor) { $0.foregroundStyle($1) }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .fixedSize(horizontal: false, vertical: true)
                        .applying(bodyPaddingBottom) { $0.padding(.bottom, $1) }
                }
                    .clipped()
                    .transition(motion.reduced ? .opacity : .opacity.combined(with: .move(edge: .top)))
            }
        }
        .overlay(alignment: .bottom) { Rectangle().fill(itemBorderColor ?? .clear).frame(height: itemBorderBottomWidth ?? 0) }
    }

    private var iconAnimation: Animation? {
        iconTransitionTimingFunction.flatMap { easing in iconTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }
    }

    private var contentAnimation: Animation? {
        contentTransitionTimingFunction.flatMap { easing in contentTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }
    }

    private var contentExitAnimation: Animation? {
        contentTransitionDuration.flatMap { motion.exitAnimation(duration: $0, theme: t) }
    }

    private var itemBorderBottomWidth: CGFloat? {
        // werewolf:property=item.border-bottom-width
        return t.borderWidth
    }

    private var itemBorderColor: Color? {
        // werewolf:property=item.border-color
        return t.colorBorder
    }

    private var triggerBorderRadius: CGFloat? {
        // werewolf:property=trigger.border-radius
        return t.radiusInner
    }

    private var triggerColor: Color? {
        // werewolf:property=trigger.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorTextDisabled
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
        return t.fontSizeSm
    }

    private var triggerFontWeight: Double? {
        // werewolf:property=trigger.font-weight
        return t.fontWeightMedium
    }

    private var triggerGap: CGFloat? {
        // werewolf:property=trigger.gap
        return t.spacingSm
    }

    private var triggerMinHeight: CGFloat? {
        // werewolf:property=trigger.min-height
        return t.sizeElementMd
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

    private var triggerPaddingBlock: CGFloat? {
        // werewolf:property=trigger.padding-block
        return t.spacingMd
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

    private var iconTransitionDuration: TimeInterval? {
        // werewolf:property=icon.transition-duration
        return t.durationMedium
    }

    private var iconTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=icon.transition-timing-function
        return t.easeStandard
    }

    private var contentColor: Color? {
        // werewolf:property=content.color
        return t.colorTextSecondary
    }

    private var contentFontFamily: String? {
        // werewolf:property=content.font-family
        return t.fontFamilySans
    }

    private var contentFontSize: CGFloat? {
        // werewolf:property=content.font-size
        return t.fontSizeSm
    }

    private var contentTransitionDuration: TimeInterval? {
        // werewolf:property=content.transition-duration
        return t.durationMedium
    }

    private var contentTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=content.transition-timing-function
        return t.easeEnter
    }

    private var bodyPaddingBottom: CGFloat? {
        // werewolf:property=body.padding-bottom
        return t.spacingMd
    }

    private var itemShape: some InsettableShape {
        RoundedRectangle(cornerRadius: 0)
    }

    private var triggerShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: triggerBorderRadius ?? 0, theme: t)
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
}
