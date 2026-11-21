// Generated file, must not be edited by hand. Source: components/chip.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfChipVariant {
    case solid
    case ghost
}

public struct WerewolfChip<LabelContent: View>: View {
    private let variant: WerewolfChipVariant
    private let action: () -> Void
    private let label: LabelContent

    public init(
        variant: WerewolfChipVariant = .solid,
        action: @escaping () -> Void,
        @ViewBuilder label: () -> LabelContent
    ) {
        self.variant = variant
        self.action = action
        self.label = label()
    }

    public var body: some View {
        Button(action: action) {
            label
        }
        .buttonStyle(WerewolfChipButtonStyle(variant: variant))
    }
}

private struct WerewolfChipButtonStyle: ButtonStyle {
    let variant: WerewolfChipVariant

    func makeBody(configuration: Configuration) -> some View {
        WerewolfChipRendering(variant: variant, isPressed: configuration.isPressed, label: configuration.label)
    }
}

private struct WerewolfChipRendering<LabelContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @State private var isHovered = false
    @FocusState private var isFocused: Bool
    private let motion = WerewolfMotion()

    let variant: WerewolfChipVariant
    let isPressed: Bool
    let label: LabelContent

    var body: some View {
        HStack(alignment: .center) {
            label
                .applying(labelFontSize) { $0.werewolfFont(.sans, size: $1, weight: labelFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                .applying(labelColor) { $0.foregroundStyle($1) }
        }
        .applying(rootPaddingInline) { $0.padding(.horizontal, $1) }
        .applying(rootHeight) { $0.frame(height: $1) }
        .background(rootShape.fill(rootBackgroundColor ?? .clear))
        .werewolfOverlay(rootOverlay ?? .clear, in: rootShape, active: rootOverlay != nil)
        .werewolfPressScale(rootScale != nil)
        .werewolfFocusRing(rootOutlineColor != nil, in: rootShape)
        .onHover { isHovered = $0 }
        .keyboardFocus($isFocused)
        .animation(rootTransitionTimingFunction.flatMap { easing in rootTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
        .werewolfHitArea()
    }

    private var stateKey: [Bool] {
        [isPressed, isHovered, isFocused, isEnabled]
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
        // werewolf:variant=ghost
        case .ghost:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorBackgroundDisabled
            }
            // werewolf:state=default
            return nil
        }
    }

    private var rootBorderRadius: CGFloat? {
        // werewolf:property=root.border-radius
        return t.radiusElement
    }

    private var rootHeight: CGFloat? {
        // werewolf:property=root.height
        return t.sizeElementMd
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
        }
    }

    private var rootPaddingInline: CGFloat? {
        // werewolf:property=root.padding-inline
        return t.spacingMd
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

    private var labelColor: Color? {
        // werewolf:property=label.color
        switch variant {
        // werewolf:variant=solid
        case .solid:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorTextDisabled
            }
            // werewolf:state=default
            return t.colorTextOnAccent
        // werewolf:variant=ghost
        case .ghost:
            // werewolf:state=disabled
            if !isEnabled {
                return t.colorTextDisabled
            }
            // werewolf:state=default
            return t.colorTextPrimary
        }
    }

    private var labelFontFamily: String? {
        // werewolf:property=label.font-family
        return t.fontFamilySans
    }

    private var labelFontSize: CGFloat? {
        // werewolf:property=label.font-size
        return t.fontSizeSm
    }

    private var labelFontWeight: Double? {
        // werewolf:property=label.font-weight
        return t.fontWeightMedium
    }

    private var rootShape: some InsettableShape {
        RoundedRectangle(cornerRadius: rootBorderRadius ?? 0, theme: t)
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

    @ViewBuilder
    func keyboardFocus(_ focused: FocusState<Bool>.Binding) -> some View {
        if #available(iOS 17.0, *) {
            self.focusable().focused(focused)
        } else {
            self
        }
    }
}
