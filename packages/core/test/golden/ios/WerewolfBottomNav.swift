// Generated file, must not be edited by hand. Source: components/bottom-nav.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

fileprivate struct WerewolfBottomNavSelection {
    let value: String?
    let select: (String) -> Void
    let showLabels: Bool
    let countLabel: (String, Int) -> String
    let dotLabel: (String) -> String
}

private struct WerewolfBottomNavKey: EnvironmentKey {
    static let defaultValue = WerewolfBottomNavSelection(value: nil, select: { _ in }, showLabels: true, countLabel: { label, _ in label }, dotLabel: { label in label })
}

private extension EnvironmentValues {
    var werewolfBottomNav: WerewolfBottomNavSelection {
        get { self[WerewolfBottomNavKey.self] }
        set { self[WerewolfBottomNavKey.self] = newValue }
    }
}

public struct WerewolfBottomNav<ChildrenContent: View>: View {
    @Environment(\.werewolfStrings) private var strings

    private let label: String?
    private let selectedValue: String?
    private let onSelect: (String) -> Void
    private let showLabels: Bool
    private let countLabel: ((String, Int) -> String)?
    private let dotLabel: ((String) -> String)?
    private let children: ChildrenContent

    public init(
        label: String? = nil,
        selectedValue: String?,
        onSelect: @escaping (String) -> Void,
        showLabels: Bool = true,
        countLabel: ((String, Int) -> String)? = nil,
        dotLabel: ((String) -> String)? = nil,
        @ViewBuilder children: () -> ChildrenContent
    ) {
        self.label = label
        self.selectedValue = selectedValue
        self.onSelect = onSelect
        self.showLabels = showLabels
        self.countLabel = countLabel
        self.dotLabel = dotLabel
        self.children = children()
    }

    public var body: some View {
        let resolvedCountLabel = countLabel ?? { itemLabel, count in strings.format(strings.bottomNavCount, ["label": itemLabel, "count": "\(count)"]) }
        let resolvedDotLabel = dotLabel ?? { itemLabel in strings.format(strings.bottomNavDot, ["label": itemLabel]) }
        WerewolfBottomNavRendering(label: label ?? strings.bottomNav, selectedValue: selectedValue, children: children)
            .environment(\.werewolfBottomNav, WerewolfBottomNavSelection(value: selectedValue, select: onSelect, showLabels: showLabels, countLabel: resolvedCountLabel, dotLabel: resolvedDotLabel))
    }
}

private struct WerewolfBottomNavRendering<ChildrenContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    private let motion = WerewolfMotion()

    let label: String
    let selectedValue: String?
    let children: ChildrenContent

    var body: some View {
        HStack(alignment: .center, spacing: listGap ?? 0) {
            children
        }
        .applying(listPaddingInline) { $0.padding(.horizontal, $1) }
        .applying(listPaddingBlock) { $0.padding(.vertical, $1) }
        .werewolfSelectionIndicator(selected: selectedValue, fill: indicatorOverlay ?? .clear, in: indicatorShape, animation: indicatorAnimation, overhang: max(0, (listPaddingInline ?? 0) - (listPaddingBlock ?? 0)), inset: listPaddingBlock ?? 0)
        .werewolfRequireBarItems()
        .werewolfGlass(in: listShape, fill: listBackgroundColor ?? .clear)
        .werewolfBarWidth()
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
        .werewolfMeasuredBottomInset(margin: listMarginBottom ?? 0)
        .applying(listMarginBottom) { $0.padding(.bottom, $1) }
    }

    private var indicatorAnimation: Animation? {
        indicatorTransitionTimingFunction.flatMap { easing in indicatorTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }
    }

    private var listBackgroundColor: Color? {
        // werewolf:property=list.background-color
        return t.colorBackgroundMaterialChrome
    }

    private var listBorderRadius: CGFloat? {
        // werewolf:property=list.border-radius
        return t.radiusFull
    }

    private var listGap: CGFloat? {
        // werewolf:property=list.gap
        return t.spacingXs
    }

    private var listMarginBottom: CGFloat? {
        // werewolf:property=list.margin-bottom
        return t.spacingSm
    }

    private var listPaddingBlock: CGFloat? {
        // werewolf:property=list.padding-block
        return t.spacingXs
    }

    private var listPaddingInline: CGFloat? {
        // werewolf:property=list.padding-inline
        return t.spacingMd
    }

    private var indicatorBorderRadius: CGFloat? {
        // werewolf:property=indicator.border-radius
        return t.radiusFull
    }

    private var indicatorOverlay: Color? {
        // werewolf:property=indicator.overlay
        return t.colorOverlayPressed
    }

    private var indicatorTransitionDuration: TimeInterval? {
        // werewolf:property=indicator.transition-duration
        return t.durationSeat
    }

    private var indicatorTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=indicator.transition-timing-function
        return t.easeSeat
    }

    private var listShape: some InsettableShape {
        Capsule()
    }

    private var indicatorShape: some InsettableShape {
        Capsule()
    }
}

public struct WerewolfBottomNavItem: View {
    @Environment(\.werewolfBottomNav) private var navigation
    @State private var isHovered = false
    @FocusState private var isFocused: Bool
    private let destination: String
    private let icon: AnyView
    private let activeIcon: AnyView
    private let label: String
    private let count: Int
    private let dot: Bool

    public init(
        destination: String,
        icon: AnyView,
        activeIcon: AnyView,
        label: String,
        count: Int = 0,
        dot: Bool = false
    ) {
        self.destination = destination
        self.icon = icon
        self.activeIcon = activeIcon
        self.label = label
        self.count = count
        self.dot = dot
    }

    private var selected: Bool { navigation.value == destination }

    private var accessibleName: String {
        count > 0 ? navigation.countLabel(label, count) : dot ? navigation.dotLabel(label) : label
    }

    public var body: some View {
        Button(action: { navigation.select(destination) }) {
            EmptyView()
        }
        .buttonStyle(WerewolfBottomNavItemButtonStyle(destination: destination, selected: selected, isHovered: isHovered, isFocused: isFocused, icon: icon, activeIcon: activeIcon, label: label, count: count, dot: dot, showLabels: navigation.showLabels))
        .onHover { isHovered = $0 }
        .focused($isFocused)
        .accessibilityLabel(accessibleName)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}

private struct WerewolfBottomNavItemRendering: View {
    @Environment(\.werewolfTheme) private var t
    private let motion = WerewolfMotion()

    let destination: String
    let selected: Bool
    let isPressed: Bool
    let isHovered: Bool
    let isFocused: Bool
    let icon: AnyView
    let activeIcon: AnyView
    let label: String
    let count: Int
    let dot: Bool
    let showLabels: Bool

    var body: some View {
        VStack(alignment: .center, spacing: itemGap ?? 0) {
            ZStack(alignment: .topTrailing) {
                (selected ? activeIcon : icon)
                    .applying(iconColor) { $0.foregroundStyle($1) }
                    .werewolfIconFrame()
                    .accessibilityHidden(true)
                if count == 0 && dot {
                    Circle()
                        .fill(dotBackgroundColor ?? .clear)
                        .frame(width: dotWidth ?? 0, height: dotHeight ?? 0)
                        .offset(x: t.spacing2xs, y: -t.spacing2xs)
                        .accessibilityHidden(true)
                }
            }
            .overlay(alignment: .topLeading) {
                if count > 0 {
                    Text(String(count))
                        .applying(labelFontSize) { $0.werewolfFont(.sans, size: $1, weight: labelFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                        .applying(badgeColor) { $0.foregroundStyle($1) }
                        .applying(badgePaddingInline) { $0.padding(.horizontal, $1) }
                        .frame(minWidth: badgeMinWidth ?? 0, minHeight: badgeMinHeight ?? 0)
                        .background(badgeShape.fill(badgeBackgroundColor ?? .clear))
                        .fixedSize()
                        .offset(x: t.spacingXs * 3, y: -t.spacingXs * 2)
                        .accessibilityHidden(true)
                }
            }
            if showLabels {
                Text(label)
                    .lineLimit(1)
                    .applying(labelFontSize) { $0.werewolfFont(.sans, size: $1, weight: labelFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                    .applying(labelColor) { $0.foregroundStyle($1) }
                    .accessibilityHidden(true)
            }
        }
        .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
        .applying(itemPaddingInline) { $0.padding(.horizontal, $1) }
        .applying(itemPaddingBlock) { $0.padding(.vertical, $1) }
        .frame(maxWidth: .infinity)
        .applying(itemMinHeight) { $0.frame(minHeight: $1) }
        .werewolfPressScale(itemScale != nil)
        .werewolfFocusRing(itemOutlineColor != nil, in: itemShape)
        .animation(itemTransitionTimingFunction.flatMap { easing in itemTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
        .werewolfIndicatorBounds(destination)
    }

    private var stateKey: [Bool] {
        [isPressed, isHovered, isFocused, selected]
    }

    private var itemBorderRadius: CGFloat? {
        // werewolf:property=item.border-radius
        return t.radiusFull
    }

    private var itemGap: CGFloat? {
        // werewolf:property=item.gap
        return t.spacing2xs
    }

    private var itemMinHeight: CGFloat? {
        // werewolf:property=item.min-height
        return t.sizeElementXl
    }

    private var itemOutlineColor: Color? {
        // werewolf:property=item.outline-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var itemOutlineOffset: CGFloat? {
        // werewolf:property=item.outline-offset
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var itemOutlineWidth: CGFloat? {
        // werewolf:property=item.outline-width
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineWidthFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var itemOverlay: Color? {
        // werewolf:property=item.overlay
        // werewolf:state=selected+hover
        if selected && isHovered {
            return t.colorOverlayPressed
        }
        // werewolf:state=selected
        if selected {
            return t.colorOverlayPressed
        }
        // werewolf:state=default
        return nil
    }

    private var itemPaddingBlock: CGFloat? {
        // werewolf:property=item.padding-block
        return t.spacingXs
    }

    private var itemPaddingInline: CGFloat? {
        // werewolf:property=item.padding-inline
        return t.spacingXs
    }

    private var itemScale: Double? {
        // werewolf:property=item.scale
        // werewolf:state=pressed
        if isPressed {
            return t.scalePressed
        }
        // werewolf:state=default
        return nil
    }

    private var itemTransitionDuration: TimeInterval? {
        // werewolf:property=item.transition-duration
        return t.durationFast
    }

    private var itemTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=item.transition-timing-function
        return t.easeStandard
    }

    private var iconColor: Color? {
        // werewolf:property=icon.color
        // werewolf:state=selected+hover
        if selected && isHovered {
            return t.colorIconPrimary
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

    private var badgeBackgroundColor: Color? {
        // werewolf:property=badge.background-color
        return t.colorDanger
    }

    private var badgeBorderRadius: CGFloat? {
        // werewolf:property=badge.border-radius
        return t.radiusFull
    }

    private var badgeColor: Color? {
        // werewolf:property=badge.color
        return t.colorTextOnDanger
    }

    private var badgeMinHeight: CGFloat? {
        // werewolf:property=badge.min-height
        return t.sizeInlineXs
    }

    private var badgeMinWidth: CGFloat? {
        // werewolf:property=badge.min-width
        return t.sizeInlineXs
    }

    private var badgePaddingInline: CGFloat? {
        // werewolf:property=badge.padding-inline
        return t.spacingXs
    }

    private var dotBackgroundColor: Color? {
        // werewolf:property=dot.background-color
        return t.colorDanger
    }

    private var dotBorderRadius: CGFloat? {
        // werewolf:property=dot.border-radius
        return t.radiusFull
    }

    private var dotHeight: CGFloat? {
        // werewolf:property=dot.height
        return t.spacing2xs * 3
    }

    private var dotWidth: CGFloat? {
        // werewolf:property=dot.width
        return t.spacing2xs * 3
    }

    private var labelColor: Color? {
        // werewolf:property=label.color
        // werewolf:state=selected+hover
        if selected && isHovered {
            return t.colorTextPrimary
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

    private var labelFontFamily: String? {
        // werewolf:property=label.font-family
        return t.fontFamilySans
    }

    private var labelFontSize: CGFloat? {
        // werewolf:property=label.font-size
        return t.fontSizeXs
    }

    private var labelFontWeight: Double? {
        // werewolf:property=label.font-weight
        return t.fontWeightMedium
    }

    private var itemShape: some InsettableShape {
        Capsule()
    }

    private var badgeShape: some InsettableShape {
        Capsule()
    }

    private var dotShape: some InsettableShape {
        Capsule()
    }
}

private struct WerewolfBottomNavItemButtonStyle: ButtonStyle {
    let destination: String
    let selected: Bool
    let isHovered: Bool
    let isFocused: Bool
    let icon: AnyView
    let activeIcon: AnyView
    let label: String
    let count: Int
    let dot: Bool
    let showLabels: Bool

    func makeBody(configuration: Configuration) -> some View {
        WerewolfBottomNavItemRendering(destination: destination, selected: selected, isPressed: configuration.isPressed, isHovered: isHovered, isFocused: isFocused, icon: icon, activeIcon: activeIcon, label: label, count: count, dot: dot, showLabels: showLabels)
            .werewolfHitArea()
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
