// Generated file, must not be edited by hand. Source: components/button.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfButtonShape {
    case `default`
    case circle
}

public enum WerewolfButtonSize {
    case sm
    case md
    case lg
    case xl

    fileprivate static func fromGroup(_ value: WerewolfGroupButtonSize) -> Self {
        switch value {
        case .sm: return .sm
        case .md: return .md
        case .lg: return .lg
        case .xl: return .xl
        }
    }
}

public enum WerewolfButtonVariant {
    case solid
    case secondary
    case soft
    case ghost
    case link
    case destructive
    case destructiveSoft
    case glass

    fileprivate static func fromGroup(_ value: WerewolfGroupButtonVariant) -> Self {
        switch value {
        case .secondary: return .secondary
        case .solid: return .solid
        case .soft: return .soft
        case .ghost: return .ghost
        case .destructive: return .destructive
        case .destructiveSoft: return .destructiveSoft
        }
    }
}

public struct WerewolfButton<LabelContent: View>: View {
    @Environment(\.werewolfButtonGroup) private var buttonGroup
    @FocusState private var isFocused: Bool
    private let accessibilityLabel: String
    private let fullWidth: Bool
    private let iconOnly: Bool
    private let leadingIcon: AnyView?
    private let loading: Bool
    private let loadingText: String
    private let shape: WerewolfButtonShape
    private let size: WerewolfButtonSize?
    private let trailingIcon: AnyView?
    private let variant: WerewolfButtonVariant?
    private let action: () -> Void
    private let label: LabelContent

    public init(
        iconOnly: Bool,
        accessibilityLabel: String,
        fullWidth: Bool = false,
        leadingIcon: AnyView? = nil,
        loading: Bool = false,
        loadingText: String = "",
        shape: WerewolfButtonShape = .default,
        size: WerewolfButtonSize? = nil,
        trailingIcon: AnyView? = nil,
        variant: WerewolfButtonVariant? = nil,
        action: @escaping () -> Void,
        @ViewBuilder label: () -> LabelContent
    ) {
        self.accessibilityLabel = accessibilityLabel
        self.fullWidth = fullWidth
        self.iconOnly = iconOnly
        self.leadingIcon = leadingIcon
        self.loading = loading
        self.loadingText = loadingText
        self.shape = shape
        self.size = size
        self.trailingIcon = trailingIcon
        self.variant = variant
        self.action = action
        self.label = label()
    }

    public init(
        fullWidth: Bool = false,
        leadingIcon: AnyView? = nil,
        loading: Bool = false,
        loadingText: String = "",
        size: WerewolfButtonSize? = nil,
        trailingIcon: AnyView? = nil,
        variant: WerewolfButtonVariant? = nil,
        action: @escaping () -> Void,
        @ViewBuilder label: () -> LabelContent
    ) {
        self.accessibilityLabel = ""
        self.fullWidth = fullWidth
        self.iconOnly = false
        self.leadingIcon = leadingIcon
        self.loading = loading
        self.loadingText = loadingText
        self.shape = .default
        self.size = size
        self.trailingIcon = trailingIcon
        self.variant = variant
        self.action = action
        self.label = label()
    }

    public var body: some View {
        Button(action: loading ? {} : action) {
            label
        }
        .buttonStyle(WerewolfButtonButtonStyle(accessibilityLabel: accessibilityLabel, fullWidth: fullWidth, iconOnly: iconOnly, leadingIcon: leadingIcon, loading: loading, loadingText: loadingText, shape: shape, size: size ?? buttonGroup.map { WerewolfButtonSize.fromGroup($0.size) } ?? .md, trailingIcon: trailingIcon, variant: variant ?? buttonGroup.map { WerewolfButtonVariant.fromGroup($0.variant) } ?? .solid, isFocused: isFocused))
        .focused($isFocused)
    }
}

private struct WerewolfButtonButtonStyle: ButtonStyle {
    let accessibilityLabel: String
    let fullWidth: Bool
    let iconOnly: Bool
    let leadingIcon: AnyView?
    let loading: Bool
    let loadingText: String
    let shape: WerewolfButtonShape
    let size: WerewolfButtonSize
    let trailingIcon: AnyView?
    let variant: WerewolfButtonVariant
    let isFocused: Bool

    func makeBody(configuration: Configuration) -> some View {
        WerewolfButtonRendering(accessibilityLabel: accessibilityLabel, fullWidth: fullWidth, iconOnly: iconOnly, leadingIcon: leadingIcon, loading: loading, loadingText: loadingText, shape: shape, size: size, trailingIcon: trailingIcon, variant: variant, isFocused: isFocused, isPressed: configuration.isPressed, label: configuration.label)
    }
}

private struct WerewolfButtonRendering<LabelContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfButtonGroup) private var buttonGroup
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.werewolfStrings) private var strings
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    let accessibilityLabel: String
    let fullWidth: Bool
    let iconOnly: Bool
    let leadingIcon: AnyView?
    let loading: Bool
    let loadingText: String
    let shape: WerewolfButtonShape
    let size: WerewolfButtonSize
    let trailingIcon: AnyView?
    let variant: WerewolfButtonVariant
    let isFocused: Bool
    let isPressed: Bool
    let label: LabelContent

    var body: some View {
        buttonSurface
            .applying((buttonGroup?.attached == true || rootBackgroundColor == t.colorBackgroundMaterialChrome) ? nil : rootBoxShadow) { $0.applyingShadows($1) }
            .werewolfPressScale(rootScale != nil)
            .werewolfFocusRing(rootOutlineColor != nil && buttonGroup?.attached != true, in: rootShape)
            .onHover { isHovered = $0 }
            .animation(rootTransitionTimingFunction.flatMap { easing in rootTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
            .applying(buttonGroup?.attached == true ? buttonGroup : nil) { $0.werewolfHitArea(horizontal: $1.isVertical, vertical: !$1.isVertical) }
            .applying(buttonGroup?.attached == true ? nil : true) { view, _ in view.werewolfHitArea() }
            .applying(accessibilityLabel.isEmpty ? nil : accessibilityLabel) { $0.accessibilityLabel($1) }
            .accessibilityValue(loading ? strings.busy : "")
    }

    @ViewBuilder
    private var buttonSurface: some View {
        buttonSizedContent
            .applying(rootBoxShadow) { $0.werewolfInsetShadow($1, in: rootShape, edge: rootBorderWidth ?? 0) }
            .applying(rootBackgroundColor == t.colorBackgroundMaterialChrome ? rootBackgroundColor : nil) { $0.werewolfGlass(in: rootShape, fill: $1, control: true) }
            .werewolfSeatBackground(rootShape, color: rootBackgroundColor == t.colorBackgroundMaterialChrome ? nil : rootBackgroundColor, seated: rootBackgroundColor == t.colorBackgroundSeatTop, theme: t, hairline: buttonGroup?.attached != true)
            .overlay(rootShape.strokeBorder(rootBackgroundColor == t.colorBackgroundMaterialChrome ? .clear : (rootBorderColor ?? .clear), lineWidth: rootBackgroundColor == t.colorBackgroundMaterialChrome ? 0 : (rootBorderWidth ?? 0)))
            .werewolfOverlay(rootOverlay ?? .clear, in: rootShape, active: rootOverlay != nil)
            .werewolfButtonGroupItemBounds(buttonGroup?.attached == true)
            .werewolfButtonGroupFocusBounds(buttonGroup?.attached == true && rootOutlineColor != nil)
    }

    @ViewBuilder
    private var buttonSizedContent: some View {
        buttonContentRow
            .applying(rootFontSize) { $0.werewolfFont(.sans, size: $1, weight: rootFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
            .applying(rootColor) { $0.foregroundStyle($1) }
            .applying(iconOnly || variant == .link ? nil : rootPaddingInline) { $0.padding(.horizontal, $1) }
            .werewolfDynamicVerticalPadding(!iconOnly && variant != .link)
            .applying(variant == .link && !iconOnly ? nil : rootHeight) { $0.frame(minHeight: $1) }
            .applying(iconOnly && variant != .link ? rootHeight : nil) { $0.frame(width: $1) }
            .frame(maxWidth: (fullWidth || (buttonGroup?.fillsWidth ?? false) || (buttonGroup?.isVertical ?? false)) ? .infinity : nil)
            .frame(maxHeight: (buttonGroup?.attached == true && !(buttonGroup?.isVertical ?? false)) ? .infinity : nil)
            .overlay(overlayLoadingSpinner)
    }

    @ViewBuilder
    private var buttonContentRow: some View {
        HStack(alignment: .center, spacing: rootGap ?? 0) {
            if loading && !(iconOnly || (leadingIcon == nil && loadingText.isEmpty)) {
                WerewolfSpinnerArc(size: iconWidth ?? 0)
                    .applying(iconColor) { $0.foregroundStyle($1) }
                    .applying(iconWidth) { $0.font(.system(size: $1)).frame(width: $1) }
                    .applying(iconHeight) { $0.frame(height: $1) }
            }
            if let leadingIcon, !loading {
                leadingIcon
                    .applying(iconColor) { $0.foregroundStyle($1) }
                    .applying(iconWidth) { $0.font(.system(size: $1)).frame(width: $1) }
                    .applying(iconHeight) { $0.frame(height: $1) }
            }
            ZStack {
                label
                    .underline(variant == .link)
                    .applying(iconOnly ? iconColor : nil) { $0.foregroundStyle($1) }
                    .applying(iconOnly ? iconWidth : nil) { $0.font(.system(size: $1)).frame(width: $1, height: iconHeight ?? $1) }
                    .opacity((loading && (!loadingText.isEmpty || iconOnly || leadingIcon == nil)) ? 0 : 1)
                    .accessibilityHidden(loading && !loadingText.isEmpty)
                if !loadingText.isEmpty {
                    Text(loadingText)
                        .underline(variant == .link)
                        .applying(iconOnly ? iconColor : nil) { $0.foregroundStyle($1) }
                        .applying(iconOnly ? iconWidth : nil) { $0.font(.system(size: $1)).frame(width: $1, height: iconHeight ?? $1) }
                        .opacity(loading ? 1 : 0)
                        .accessibilityHidden(!loading)
                }
            }
            .animation(rootTransitionTimingFunction.flatMap { easing in rootTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: loading)
            if let trailingIcon {
                trailingIcon
                    .applying(iconColor) { $0.foregroundStyle($1) }
                    .applying(iconWidth) { $0.font(.system(size: $1)).frame(width: $1) }
                    .applying(iconHeight) { $0.frame(height: $1) }
            }
        }
    }

    private var stateKey: [Bool] {
        [isPressed, isHovered, isFocused, isEnabled]
    }

    @ViewBuilder
    private var overlayLoadingSpinner: some View {
        if loading && (iconOnly || (leadingIcon == nil && loadingText.isEmpty)) {
            WerewolfSpinnerArc(size: iconWidth ?? 0)
                .foregroundStyle(rootColor ?? .clear)
                .accessibilityHidden(true)
        }
    }

    private var rootBackgroundColor: Color? {
        // werewolf:property=root.background-color
        switch variant {
        // werewolf:variant=solid
        case .solid:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorBackgroundDisabled
            }
            // werewolf:state=default
            return t.colorAccent
        // werewolf:variant=secondary
        case .secondary:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorBackgroundDisabled
            }
            // werewolf:state=default
            return t.colorBackgroundSeatTop
        // werewolf:variant=soft
        case .soft:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorBackgroundDisabled
            }
            // werewolf:state=default
            return t.colorAccentMuted
        // werewolf:variant=ghost
        case .ghost:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorBackgroundDisabled
            }
            // werewolf:state=default
            return nil
        // werewolf:variant=link
        case .link:
            return nil
        // werewolf:variant=destructive
        case .destructive:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorBackgroundDisabled
            }
            // werewolf:state=default
            return t.colorDanger
        // werewolf:variant=destructive-soft
        case .destructiveSoft:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorBackgroundDisabled
            }
            // werewolf:state=default
            return t.colorBackgroundDanger
        // werewolf:variant=glass
        case .glass:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorBackgroundDisabled
            }
            // werewolf:state=default
            return t.colorBackgroundMaterialChrome
        }
    }

    private var rootBorderColor: Color? {
        // werewolf:property=root.border-color
        switch variant {
        // werewolf:variant=solid
        case .solid:
            return nil
        // werewolf:variant=secondary
        case .secondary:
            return nil
        // werewolf:variant=soft
        case .soft:
            return nil
        // werewolf:variant=ghost
        case .ghost:
            return nil
        // werewolf:variant=link
        case .link:
            return nil
        // werewolf:variant=destructive
        case .destructive:
            return nil
        // werewolf:variant=destructive-soft
        case .destructiveSoft:
            // werewolf:state=disabled
            if !isEnabled {
                return nil
            }
            // werewolf:state=default
            return t.colorBorderDanger
        // werewolf:variant=glass
        case .glass:
            return nil
        }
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
        switch variant {
        // werewolf:variant=solid
        case .solid:
            // werewolf:state=disabled
            if !isEnabled {
                return nil
            }
            // werewolf:state=default
            return t.shadowLow
        // werewolf:variant=secondary
        case .secondary:
            // werewolf:state=disabled
            if !isEnabled {
                return nil
            }
            // werewolf:state=default
            return t.shadowSeat
        // werewolf:variant=soft
        case .soft:
            return nil
        // werewolf:variant=ghost
        case .ghost:
            return nil
        // werewolf:variant=link
        case .link:
            return nil
        // werewolf:variant=destructive
        case .destructive:
            return nil
        // werewolf:variant=destructive-soft
        case .destructiveSoft:
            return nil
        // werewolf:variant=glass
        case .glass:
            return nil
        }
    }

    private var rootColor: Color? {
        // werewolf:property=root.color
        switch variant {
        // werewolf:variant=solid
        case .solid:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorTextDisabled
            }
            // werewolf:state=default
            return t.colorTextOnAccent
        // werewolf:variant=secondary
        case .secondary:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorTextDisabled
            }
            // werewolf:state=default
            return t.colorTextPrimary
        // werewolf:variant=soft
        case .soft:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorTextDisabled
            }
            // werewolf:state=default
            return t.colorTextOnMuted
        // werewolf:variant=ghost
        case .ghost:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorTextDisabled
            }
            // werewolf:state=hover
            if isHovered {
                return t.colorTextPrimary
            }
            // werewolf:state=default
            return t.colorTextSecondary
        // werewolf:variant=link
        case .link:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorTextDisabled
            }
            // werewolf:state=default
            return t.colorTextAccent
        // werewolf:variant=destructive
        case .destructive:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorTextDisabled
            }
            // werewolf:state=default
            return t.colorTextOnDanger
        // werewolf:variant=destructive-soft
        case .destructiveSoft:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorTextDisabled
            }
            // werewolf:state=default
            return t.colorTextDanger
        // werewolf:variant=glass
        case .glass:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorTextDisabled
            }
            // werewolf:state=default
            return t.colorTextPrimary
        }
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }

    private var rootFontSize: CGFloat? {
        // werewolf:property=root.font-size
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

    private var rootFontWeight: Double? {
        // werewolf:property=root.font-weight
        return t.fontWeightMedium
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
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

    private var rootOutlineColor: Color? {
        // werewolf:property=root.outline-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var rootOutlineOffset: CGFloat? {
        // werewolf:property=root.outline-offset
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var rootOutlineWidth: CGFloat? {
        // werewolf:property=root.outline-width
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineWidthFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var rootOverlay: Color? {
        // werewolf:property=root.overlay
        switch variant {
        // werewolf:variant=solid
        case .solid:
            // werewolf:state=pressed
            if isPressed {
                return t.colorOverlayPressedOnAccent
            }
            // werewolf:state=hover
            if isHovered {
                return t.colorOverlayHoverOnAccent
            }
            // werewolf:state=default
            return nil
        // werewolf:variant=secondary
        case .secondary:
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
        // werewolf:variant=soft
        case .soft:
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
        // werewolf:variant=ghost
        case .ghost:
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
        // werewolf:variant=link
        case .link:
            return nil
        // werewolf:variant=destructive
        case .destructive:
            // werewolf:state=pressed
            if isPressed {
                return t.colorOverlayPressedOnDanger
            }
            // werewolf:state=hover
            if isHovered {
                return t.colorOverlayHoverOnDanger
            }
            // werewolf:state=default
            return nil
        // werewolf:variant=destructive-soft
        case .destructiveSoft:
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
        // werewolf:variant=glass
        case .glass:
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
            return t.spacingLg
        // werewolf:size=xl
        case .xl:
            return t.spacingXl
        }
    }

    private var rootScale: Double? {
        // werewolf:property=root.scale
        // werewolf:state=pressed
        if isPressed {
            return t.scalePressed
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
        switch variant {
        // werewolf:variant=solid
        case .solid:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorIconDisabled
            }
            // werewolf:state=default
            return t.colorIconOnAccent
        // werewolf:variant=secondary
        case .secondary:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorIconDisabled
            }
            // werewolf:state=default
            return t.colorIconSecondary
        // werewolf:variant=soft
        case .soft:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorIconDisabled
            }
            // werewolf:state=default
            return t.colorTextOnMuted
        // werewolf:variant=ghost
        case .ghost:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorIconDisabled
            }
            // werewolf:state=hover
            if isHovered {
                return t.colorIconPrimary
            }
            // werewolf:state=default
            return t.colorIconSecondary
        // werewolf:variant=link
        case .link:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorIconDisabled
            }
            // werewolf:state=default
            return t.colorIconAccent
        // werewolf:variant=destructive
        case .destructive:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorIconDisabled
            }
            // werewolf:state=default
            return t.colorIconOnDanger
        // werewolf:variant=destructive-soft
        case .destructiveSoft:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorIconDisabled
            }
            // werewolf:state=default
            return t.colorTextDanger
        // werewolf:variant=glass
        case .glass:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorIconDisabled
            }
            // werewolf:state=default
            return t.colorIconPrimary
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

    private var rootShape: some InsettableShape {
        (buttonGroup?.attached == true) ? WerewolfRoundedRectangle(cornerRadius: 0, style: .circular) : (isCircle ? WerewolfRoundedRectangle(cornerRadius: (rootHeight ?? 0) / 2, style: .circular) : WerewolfRoundedRectangle(cornerRadius: rootBorderRadius ?? 0, theme: t))
    }

    private var isCircle: Bool {
        iconOnly && shape == .circle && buttonGroup?.attached != true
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
