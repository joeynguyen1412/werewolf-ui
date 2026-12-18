// Generated file, must not be edited by hand. Source: components/label.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public struct WerewolfLabel<LabelContent: View>: View {
    private let leadingIcon: AnyView?
    private let optional: Bool
    private let optionalText: AnyView?
    private let required: Bool
    private let requiredText: AnyView?
    private let label: LabelContent

    public init(
        leadingIcon: AnyView? = nil,
        optional: Bool = false,
        optionalText: AnyView? = nil,
        required: Bool = false,
        requiredText: AnyView? = nil,
        @ViewBuilder label: () -> LabelContent
    ) {
        self.leadingIcon = leadingIcon
        self.optional = optional
        self.optionalText = optionalText
        self.required = required
        self.requiredText = requiredText
        self.label = label()
    }

    public var body: some View {
        WerewolfLabelRendering(leadingIcon: leadingIcon, optional: optional, optionalText: optionalText, required: required, requiredText: requiredText, isPressed: false, label: label)
    }
}

private struct WerewolfLabelRendering<LabelContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.werewolfStrings) private var strings
    @State private var isHovered = false
    @FocusState private var isFocused: Bool

    let leadingIcon: AnyView?
    let optional: Bool
    let optionalText: AnyView?
    let required: Bool
    let requiredText: AnyView?
    let isPressed: Bool
    let label: LabelContent

    var body: some View {
        HStack(alignment: .center, spacing: rootGap ?? 0) {
            if let leadingIcon {
                leadingIcon
                    .applying(iconColor) { $0.foregroundStyle($1) }
                    .applying(iconWidth) { $0.font(.system(size: $1)).frame(width: $1) }
                    .applying(iconHeight) { $0.frame(height: $1) }
                    .accessibilityHidden(true)
            }
            label
            Spacer()
            if required {
                if let requiredText {
                    requiredText
                        .applying(markerFontSize) { $0.werewolfFont(.sans, size: $1, weight: markerFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                        .applying(markerColor) { $0.foregroundStyle($1) }
                        .accessibilityHidden(true)
                } else {
                    Text(strings.required)
                        .applying(markerFontSize) { $0.werewolfFont(.sans, size: $1, weight: markerFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                        .applying(markerColor) { $0.foregroundStyle($1) }
                        .accessibilityHidden(true)
                }
            }
            if optional {
                if let optionalText {
                    optionalText
                        .applying(optionalFontSize) { $0.werewolfFont(.sans, size: $1, weight: optionalFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                        .applying(optionalColor) { $0.foregroundStyle($1) }
                } else {
                    Text(strings.optional)
                        .applying(optionalFontSize) { $0.werewolfFont(.sans, size: $1, weight: optionalFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                        .applying(optionalColor) { $0.foregroundStyle($1) }
                }
            }
        }
        .applying(rootFontSize) { $0.werewolfFont(.sans, size: $1, weight: rootFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
        .applying(rootColor) { $0.foregroundStyle($1) }
    }

    private var rootColor: Color? {
        // werewolf:property=root.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorTextDisabled
        }
        // werewolf:state=default
        return t.colorTextSecondary
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }

    private var rootFontSize: CGFloat? {
        // werewolf:property=root.font-size
        return t.fontSizeSm
    }

    private var rootFontWeight: Double? {
        // werewolf:property=root.font-weight
        return t.fontWeightMedium
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        return t.spacingXs
    }

    private var iconColor: Color? {
        // werewolf:property=icon.color
        return t.colorIconSecondary
    }

    private var iconHeight: CGFloat? {
        // werewolf:property=icon.height
        return t.sizeIconMd
    }

    private var iconWidth: CGFloat? {
        // werewolf:property=icon.width
        return t.sizeIconMd
    }

    private var markerColor: Color? {
        // werewolf:property=marker.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorTextDisabled
        }
        // werewolf:state=default
        return t.colorTextTertiary
    }

    private var markerFontSize: CGFloat? {
        // werewolf:property=marker.font-size
        return t.fontSizeXs
    }

    private var markerFontWeight: Double? {
        // werewolf:property=marker.font-weight
        return t.fontWeightRegular
    }

    private var optionalColor: Color? {
        // werewolf:property=optional.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorTextDisabled
        }
        // werewolf:state=default
        return t.colorTextTertiary
    }

    private var optionalFontSize: CGFloat? {
        // werewolf:property=optional.font-size
        return t.fontSizeXs
    }

    private var optionalFontWeight: Double? {
        // werewolf:property=optional.font-weight
        return t.fontWeightRegular
    }

    private var infoBorderRadius: CGFloat? {
        // werewolf:property=info.border-radius
        return t.radiusFull
    }

    private var infoColor: Color? {
        // werewolf:property=info.color
        return t.colorIconSecondary
    }

    private var infoHeight: CGFloat? {
        // werewolf:property=info.height
        return t.sizeIconLg
    }

    private var infoOutlineColor: Color? {
        // werewolf:property=info.outline-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var infoOutlineOffset: CGFloat? {
        // werewolf:property=info.outline-offset
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var infoOutlineWidth: CGFloat? {
        // werewolf:property=info.outline-width
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineWidthFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var infoOverlay: Color? {
        // werewolf:property=info.overlay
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

    private var infoScale: Double? {
        // werewolf:property=info.scale
        // werewolf:state=pressed
        if isPressed {
            return t.scalePressed
        }
        // werewolf:state=default
        return nil
    }

    private var infoTransitionDuration: TimeInterval? {
        // werewolf:property=info.transition-duration
        return t.durationFast
    }

    private var infoTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=info.transition-timing-function
        return t.easeStandard
    }

    private var infoWidth: CGFloat? {
        // werewolf:property=info.width
        return t.sizeIconLg
    }

    private var infoShape: some InsettableShape {
        Capsule()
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
