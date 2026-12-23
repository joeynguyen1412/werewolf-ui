// Generated file, must not be edited by hand. Source: components/list.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfListVariant {
    case grouped
    case cards
}

fileprivate struct WerewolfListInherited {
    let variant: WerewolfListVariant
}

private struct WerewolfListInheritedKey: EnvironmentKey {
    static let defaultValue = WerewolfListInherited(variant: .grouped)
}

private extension EnvironmentValues {
    var werewolfListInherited: WerewolfListInherited {
        get { self[WerewolfListInheritedKey.self] }
        set { self[WerewolfListInheritedKey.self] = newValue }
    }
}

public struct WerewolfList<ContentContent: View>: View {
    private let label: String
    private let selectionMode: Bool
    private let variant: WerewolfListVariant
    private let content: ContentContent

    public init(
        label: String,
        variant: WerewolfListVariant = .grouped,
        selectionMode: Bool = false,
        @ViewBuilder content: () -> ContentContent
    ) {
        self.label = label
        self.selectionMode = selectionMode
        self.variant = variant
        self.content = content()
    }

    public var body: some View {
        WerewolfListRendering(variant: variant, isPressed: false, content: content)
            .environment(\.werewolfListInherited, WerewolfListInherited(variant: variant))
            .werewolfListScope(cards: variant == .cards, selectionMode: selectionMode)
            .accessibilityElement(children: .contain)
            .accessibilityLabel(label)
    }
}

private struct WerewolfListRendering<ContentContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfInLayer) private var inLayer

    let variant: WerewolfListVariant
    let isPressed: Bool
    let content: ContentContent

    var body: some View {
        VStack(alignment: .leading, spacing: rootGap ?? 0) {
            content
        }
        .padding(.top, -(separatorBorderTopWidth ?? 0))
        .werewolfFont(.sans, weight: .regular)
        .werewolfInsetShadow(rootBoxShadow ?? [], in: rootShape, edge: rootBorderWidth ?? 0)
        .background(rootShape.fill(rootBackgroundColor ?? .clear))
        .werewolfClipped(rootShape, when: rootBorderRadius != nil)
        .overlay(rootShape.strokeBorder(inLayer ? t.colorBorder : .clear, lineWidth: rootBorderWidth ?? 0))
        .applyingShadows(rootBoxShadow)
        .frame(maxWidth: .infinity)
    }

    private var rootBackgroundColor: Color? {
        // werewolf:property=root.background-color
        switch variant {
        // werewolf:variant=grouped
        case .grouped:
            return t.colorBackgroundSurface
        // werewolf:variant=cards
        case .cards:
            return nil
        }
    }

    private var rootBorderRadius: CGFloat? {
        // werewolf:property=root.border-radius
        switch variant {
        // werewolf:variant=grouped
        case .grouped:
            return t.radiusContainer
        // werewolf:variant=cards
        case .cards:
            return nil
        }
    }

    private var rootBorderWidth: CGFloat? {
        // werewolf:property=root.border-width
        switch variant {
        // werewolf:variant=grouped
        case .grouped:
            return t.borderWidth
        // werewolf:variant=cards
        case .cards:
            return nil
        }
    }

    private var rootBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=root.box-shadow
        switch variant {
        // werewolf:variant=grouped
        case .grouped:
            return t.shadowPanel
        // werewolf:variant=cards
        case .cards:
            return nil
        }
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        switch variant {
        // werewolf:variant=grouped
        case .grouped:
            return nil
        // werewolf:variant=cards
        case .cards:
            return t.spacingSm
        }
    }

    private var separatorBorderTopWidth: CGFloat? {
        // werewolf:property=separator.border-top-width
        switch variant {
        // werewolf:variant=grouped
        case .grouped:
            return t.borderWidth
        // werewolf:variant=cards
        case .cards:
            return nil
        }
    }

    private var rootShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: rootBorderRadius ?? 0, theme: t)
    }
}

private struct WerewolfListItemRow<TitleContent: View>: View {
    @Environment(\.werewolfList) private var list
    @Environment(\.werewolfListInherited) private var inherited
    @Environment(\.werewolfRowPress) private var rowPress
    @Environment(\.werewolfTheme) private var t
    @FocusState private var isFocused: Bool

    let action: (() -> Void)?
    let onSelectedChange: ((Bool) -> Void)?
    let chevron: Bool
    let leading: AnyView?
    let selected: Bool
    let supporting: AnyView?
    let trailing: AnyView?
    let title: TitleContent

    private var markedLeading: AnyView? {
        guard list.selectionMode else { return leading }
        return AnyView(HStack(spacing: t.spacingMd) {
            WerewolfCheckbox(checked: selected, onCheckedChange: { _ in })
                .allowsHitTesting(false)
                .accessibilityHidden(true)
            if let leading { leading }
        })
    }

    @ViewBuilder
    var body: some View {
        if list.selectionMode {
            Button(action: { rowPress { onSelectedChange?(!selected) } }) {
                title
            }
            .buttonStyle(WerewolfListItemButtonStyle(chevron: false, leading: markedLeading, selected: selected, supporting: supporting, trailing: trailing, variant: inherited.variant, isFocused: isFocused))
            .focused($isFocused)
            .accessibilityElement(children: .combine)
            .accessibilityAddTraits(selected ? .isSelected : [])
        } else if let action {
            Button(action: { rowPress(action) }) {
                title
            }
            .buttonStyle(WerewolfListItemButtonStyle(chevron: chevron, leading: markedLeading, selected: selected, supporting: supporting, trailing: trailing, variant: inherited.variant, isFocused: isFocused))
            .focused($isFocused)
            .accessibilityElement(children: .combine)
            .accessibilityAddTraits(selected ? .isSelected : [])
        } else {
            WerewolfListItemRendering(chevron: chevron, leading: markedLeading, selected: selected, supporting: supporting, trailing: trailing, variant: inherited.variant, isFocused: false, isInteractive: false, isPressed: false, title: title)
                .accessibilityElement(children: .combine)
                .accessibilityAddTraits(selected ? .isSelected : [])
        }
    }
}

public struct WerewolfListItem<TitleContent: View>: View {
    @Environment(\.werewolfList) private var list
    private let action: (() -> Void)?
    private let onSelectedChange: ((Bool) -> Void)?
    private let chevron: Bool
    private let leading: AnyView?
    private let selected: Bool
    private let supporting: AnyView?
    private let trailing: AnyView?
    private let leadingActions: [WerewolfListAction]
    private let trailingActions: [WerewolfListAction]
    private let title: TitleContent

    public init(
        action: (() -> Void)? = nil,
        chevron: Bool = false,
        leading: AnyView? = nil,
        leadingActions: [WerewolfListAction] = [],
        onSelectedChange: ((Bool) -> Void)? = nil,
        selected: Bool = false,
        supporting: AnyView? = nil,
        trailing: AnyView? = nil,
        trailingActions: [WerewolfListAction] = [],
        @ViewBuilder title: () -> TitleContent
    ) {
        self.action = action
        self.onSelectedChange = onSelectedChange
        self.chevron = chevron
        self.leading = leading
        self.selected = selected
        self.supporting = supporting
        self.trailing = trailing
        self.leadingActions = leadingActions
        self.trailingActions = trailingActions
        self.title = title()
    }

    public var body: some View {
        WerewolfListItemRow(action: action, onSelectedChange: onSelectedChange, chevron: chevron, leading: leading, selected: selected, supporting: supporting, trailing: trailing, title: title)
            .werewolfSwipeActions(leading: list.selectionMode ? [] : leadingActions, trailing: list.selectionMode ? [] : trailingActions)
    }
}

private struct WerewolfListItemButtonStyle: ButtonStyle {
    let chevron: Bool
    let leading: AnyView?
    let selected: Bool
    let supporting: AnyView?
    let trailing: AnyView?
    let variant: WerewolfListVariant
    let isFocused: Bool

    func makeBody(configuration: Configuration) -> some View {
        WerewolfListItemRendering(chevron: chevron, leading: leading, selected: selected, supporting: supporting, trailing: trailing, variant: variant, isFocused: isFocused, isInteractive: true, isPressed: configuration.isPressed, title: configuration.label)
            .werewolfHitArea()
    }
}

private struct WerewolfListItemRendering<TitleContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.werewolfInLayer) private var inLayer
    @Environment(\.werewolfRowClipped) private var rowClipped
    @Environment(\.werewolfLargeText) private var largeText
    @Environment(\.werewolfIcons) private var werewolfIcons
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    let chevron: Bool
    let leading: AnyView?
    let selected: Bool
    let supporting: AnyView?
    let trailing: AnyView?
    let variant: WerewolfListVariant
    let isFocused: Bool
    let isInteractive: Bool
    let isPressed: Bool
    let title: TitleContent

    var body: some View {
        VStack(alignment: .center, spacing: 0) {
            if variant == .grouped {
                Rectangle()
                    .fill(separatorBorderColor ?? .clear)
                    .frame(height: separatorBorderTopWidth)
                    .accessibilityHidden(true)
            }
            HStack(alignment: .center, spacing: listItemGap ?? 0) {
                if let leading {
                    leading
                        .applying(leadingColor) { $0.foregroundStyle($1) }
                }
                HStack(alignment: .center, spacing: 0) {
                    VStack(alignment: .leading, spacing: 0) {
                        title
                            .applying(titleFontSize) { $0.werewolfFont(.sans, size: $1, weight: titleFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                            .applying(titleColor) { $0.foregroundStyle($1) }
                            .lineLimit(largeText ? nil : 1)
                        if let supporting {
                            supporting
                                .applying(supportingFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                                .applying(supportingColor) { $0.foregroundStyle($1) }
                                .lineLimit(largeText ? nil : 1)
                        }
                    }
                    Spacer(minLength: 0)
                }
                .fixedSize(horizontal: false, vertical: true)
                if let trailing {
                    trailing
                        .applying(trailingFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                        .applying(trailingColor) { $0.foregroundStyle($1) }
                }
                if chevron {
                    werewolfIcons.chevronEnd
                        .resizable()
                        .scaledToFit()
                        .frame(width: chevronWidth ?? 0, height: chevronHeight ?? 0)
                        .foregroundStyle(chevronColor ?? .clear)
                        .accessibilityHidden(true)
                }
            }
            .applying(listItemPaddingInline) { $0.padding(.horizontal, $1) }
            .applying(listItemPaddingBlock) { $0.padding(.vertical, $1) }
            .applying(listItemMinHeight) { $0.frame(minHeight: $1) }
            .werewolfInsetShadow(listItemBoxShadow ?? [], in: listItemShape, edge: listItemBorderWidth ?? 0)
            .werewolfSeatBackground(listItemShape, color: listItemBackgroundColor, seated: listItemBackgroundColor == t.colorBackgroundPickedTop, theme: t, picked: true)
            .overlay(listItemShape.strokeBorder(inLayer ? t.colorBorder : .clear, lineWidth: listItemBorderWidth ?? 0))
            .werewolfOverlay(listItemOverlay ?? .clear, in: listItemShape, active: listItemOverlay != nil)
            .applyingShadows(listItemBoxShadow)
            .werewolfFocusRing(listItemOutlineColor != nil, in: listItemFocusShape, inside: variant == .grouped || rowClipped, inset: t.borderWidth)
            .animation(listItemTransitionTimingFunction.flatMap { easing in listItemTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
        }
        .onHover { isHovered = isInteractive && isEnabled ? $0 : false }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var stateKey: [Bool] {
        [isPressed, isHovered, isFocused, isEnabled, selected]
    }

    private var separatorBorderColor: Color? {
        // werewolf:property=separator.border-color
        switch variant {
        // werewolf:variant=grouped
        case .grouped:
            return t.colorBorder
        // werewolf:variant=cards
        case .cards:
            return nil
        }
    }

    private var separatorBorderTopWidth: CGFloat? {
        // werewolf:property=separator.border-top-width
        switch variant {
        // werewolf:variant=grouped
        case .grouped:
            return t.borderWidth
        // werewolf:variant=cards
        case .cards:
            return nil
        }
    }

    private var listItemBackgroundColor: Color? {
        // werewolf:property=listItem.background-color
        switch variant {
        // werewolf:variant=grouped
        case .grouped:
            // werewolf:state=selected
            if selected {
                return t.colorBackgroundPickedTop
            }
            // werewolf:state=default
            return nil
        // werewolf:variant=cards
        case .cards:
            // werewolf:state=selected
            if selected {
                return t.colorBackgroundPickedTop
            }
            // werewolf:state=default
            return t.colorBackgroundSurface
        }
    }

    private var listItemBorderRadius: CGFloat? {
        // werewolf:property=listItem.border-radius
        switch variant {
        // werewolf:variant=grouped
        case .grouped:
            return nil
        // werewolf:variant=cards
        case .cards:
            return t.radiusContainer
        }
    }

    private var listItemBorderWidth: CGFloat? {
        // werewolf:property=listItem.border-width
        switch variant {
        // werewolf:variant=grouped
        case .grouped:
            return nil
        // werewolf:variant=cards
        case .cards:
            return t.borderWidth
        }
    }

    private var listItemBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=listItem.box-shadow
        switch variant {
        // werewolf:variant=grouped
        case .grouped:
            // werewolf:state=selected
            if selected {
                return t.shadowPicked
            }
            // werewolf:state=default
            return nil
        // werewolf:variant=cards
        case .cards:
            // werewolf:state=selected
            if selected {
                return t.shadowPicked
            }
            // werewolf:state=default
            return t.shadowPanel
        }
    }

    private var listItemGap: CGFloat? {
        // werewolf:property=listItem.gap
        return t.spacingMd
    }

    private var listItemMinHeight: CGFloat? {
        // werewolf:property=listItem.min-height
        return t.sizeTargetMin
    }

    private var listItemOutlineColor: Color? {
        // werewolf:property=listItem.outline-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var listItemOutlineOffset: CGFloat? {
        // werewolf:property=listItem.outline-offset
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var listItemOutlineWidth: CGFloat? {
        // werewolf:property=listItem.outline-width
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineWidthFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var listItemOverlay: Color? {
        // werewolf:property=listItem.overlay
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

    private var listItemPaddingBlock: CGFloat? {
        // werewolf:property=listItem.padding-block
        return t.spacingSm
    }

    private var listItemPaddingInline: CGFloat? {
        // werewolf:property=listItem.padding-inline
        return t.spacingLg
    }

    private var listItemTransitionDuration: TimeInterval? {
        // werewolf:property=listItem.transition-duration
        return t.durationFast
    }

    private var listItemTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=listItem.transition-timing-function
        return t.easeStandard
    }

    private var leadingColor: Color? {
        // werewolf:property=leading.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=default
        return t.colorIconSecondary
    }

    private var titleColor: Color? {
        // werewolf:property=title.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorTextDisabled
        }
        // werewolf:state=default
        return t.colorTextPrimary
    }

    private var titleFontFamily: String? {
        // werewolf:property=title.font-family
        return t.fontFamilySans
    }

    private var titleFontSize: CGFloat? {
        // werewolf:property=title.font-size
        return t.fontSizeSm
    }

    private var titleFontWeight: Double? {
        // werewolf:property=title.font-weight
        return t.fontWeightMedium
    }

    private var supportingColor: Color? {
        // werewolf:property=supporting.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorTextDisabled
        }
        // werewolf:state=default
        return t.colorTextSecondary
    }

    private var supportingFontFamily: String? {
        // werewolf:property=supporting.font-family
        return t.fontFamilySans
    }

    private var supportingFontSize: CGFloat? {
        // werewolf:property=supporting.font-size
        return t.fontSizeXs
    }

    private var trailingColor: Color? {
        // werewolf:property=trailing.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorTextDisabled
        }
        // werewolf:state=default
        return t.colorTextSecondary
    }

    private var trailingFontFamily: String? {
        // werewolf:property=trailing.font-family
        return t.fontFamilySans
    }

    private var trailingFontSize: CGFloat? {
        // werewolf:property=trailing.font-size
        return t.fontSizeSm
    }

    private var trailingGap: CGFloat? {
        // werewolf:property=trailing.gap
        return t.spacingSm
    }

    private var chevronColor: Color? {
        // werewolf:property=chevron.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=default
        return t.colorIconSecondary
    }

    private var chevronHeight: CGFloat? {
        // werewolf:property=chevron.height
        return t.sizeIconMd
    }

    private var chevronWidth: CGFloat? {
        // werewolf:property=chevron.width
        return t.sizeIconMd
    }

    private var listItemShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: listItemBorderRadius ?? 0, theme: t)
    }

    private var listItemFocusShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: t.radiusContainer, theme: t)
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
}
