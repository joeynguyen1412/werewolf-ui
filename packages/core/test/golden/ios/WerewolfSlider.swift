// Generated file, must not be edited by hand. Source: components/slider.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfSliderVariant {
    case `default`
    case steps
}

public struct WerewolfSlider: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @FocusState private var isFocused: Bool
    @State private var current: Double

    private let label: String
    private let value: Double?
    private let onValueChange: ((Double) -> Void)?
    private let onValueCommit: ((Double) -> Void)?
    private let min: Double
    private let max: Double
    private let step: Double
    private let variant: WerewolfSliderVariant
    private let haptics: Bool

    public init(
        label: String,
        value: Double? = nil,
        defaultValue: Double = 0,
        onValueChange: ((Double) -> Void)? = nil,
        onValueCommit: ((Double) -> Void)? = nil,
        min: Double = 0,
        max: Double = 100,
        step: Double = 1,
        variant: WerewolfSliderVariant = .default,
        haptics: Bool = true
    ) {
        self.label = label
        self.value = value
        self._current = State(initialValue: defaultValue)
        self.onValueChange = onValueChange
        self.onValueCommit = onValueCommit
        self.min = min
        self.max = max
        self.step = step
        self.variant = variant
        self.haptics = haptics
    }

    public var body: some View {
        WerewolfSliderControl(
            label: label,
            value: resolved,
            lower: min,
            upper: max,
            step: step,
            snaps: variant == .steps,
            haptics: haptics,
            focused: isFocused,
            style: style,
            onChange: change,
            onCommit: commit
        )
        .keyboardFocus($isFocused)
        .werewolfHitArea()
    }

    private var resolved: Double {
        WerewolfRange.clamp(value ?? current, min: min, max: max)
    }

    private func change(_ next: Double) {
        if value == nil { current = next }
        onValueChange?(next)
    }

    private func commit(_ next: Double) {
        onValueCommit?(next)
    }

    private var style: WerewolfSliderStyle {
        WerewolfSliderStyle(
            trackColor: trackBackgroundColor ?? .clear,
            rangeColor: rangeColor ?? rangeBackgroundColor ?? .clear,
            trackHeight: trackHeight ?? 0,
            trackBorderWidth: trackBorderWidth ?? 0,
            trackInsetShadow: trackInsetShadow ?? [],
            thumbColor: thumbBackgroundColor ?? .clear,
            thumbBorderColor: thumbBorderColor ?? .clear,
            thumbBorderWidth: thumbBorderWidth ?? 0,
            thumbRadius: thumbBorderRadius ?? 0,
            thumbShadow: thumbBoxShadow ?? [],
            thumbWidth: thumbWidth ?? 0,
            thumbHeight: thumbHeight ?? 0,
            focusColor: thumbOutlineColor,
            gripColor: gripColor ?? .clear,
            gripWidth: gripWidth ?? 0,
            gripHeight: gripHeight ?? 0,
            tickColor: indicatorColor ?? .clear,
            tickActiveColor: rangeColor ?? rangeBackgroundColor ?? .clear,
            tickWidth: indicatorWidth ?? 0,
            tickHeight: indicatorHeight ?? 0,
            tickGap: indicatorGap ?? 0,
            bubble: WerewolfSliderBubbleStyle(
                background: valueBackgroundColor ?? .clear,
                foreground: valueColor ?? .clear,
                radius: valueBorderRadius ?? 0,
                shadow: valueBoxShadow ?? [],
                role: .sans,
                fontSize: valueFontSize ?? 0,
                horizontalPadding: valuePaddingInline ?? 0,
                verticalPadding: valuePaddingBlock ?? 0,
                gap: valueGap ?? 0
            )
        )
    }

    private var trackBackgroundColor: Color? {
        // werewolf:property=track.background-color
        return t.colorBackgroundTrack
    }

    private var trackBorderRadius: CGFloat? {
        // werewolf:property=track.border-radius
        return t.radiusFull
    }

    private var trackBorderWidth: CGFloat? {
        // werewolf:property=track.border-width
        return t.borderWidth
    }

    private var trackHeight: CGFloat? {
        // werewolf:property=track.height
        return t.spacingMd
    }

    private var trackInsetShadow: [WerewolfShadowLayer]? {
        // werewolf:property=track.inset-shadow
        return t.shadowInset
    }

    private var rangeBackgroundColor: Color? {
        // werewolf:property=range.background-color
        return t.colorAccentDeep
    }

    private var rangeBorderRadius: CGFloat? {
        // werewolf:property=range.border-radius
        return t.radiusFull
    }

    private var rangeColor: Color? {
        // werewolf:property=range.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=default
        return nil
    }

    private var indicatorColor: Color? {
        // werewolf:property=indicator.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=default
        return t.colorIconSecondary
    }

    private var indicatorGap: CGFloat? {
        // werewolf:property=indicator.gap
        return t.spacingXs
    }

    private var indicatorHeight: CGFloat? {
        // werewolf:property=indicator.height
        return t.spacingXs + t.spacing2xs
    }

    private var indicatorWidth: CGFloat? {
        // werewolf:property=indicator.width
        return t.borderWidth
    }

    private var thumbBackgroundColor: Color? {
        // werewolf:property=thumb.background-color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorBackgroundDisabled
        }
        // werewolf:state=default
        return t.colorBackgroundKnob
    }

    private var thumbBorderColor: Color? {
        // werewolf:property=thumb.border-color
        // werewolf:state=disabled
        if !isEnabled {
            return nil
        }
        // werewolf:state=default
        return t.colorBorderControl
    }

    private var thumbBorderRadius: CGFloat? {
        // werewolf:property=thumb.border-radius
        return t.radiusFull
    }

    private var thumbBorderWidth: CGFloat? {
        // werewolf:property=thumb.border-width
        return t.borderWidth
    }

    private var thumbBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=thumb.box-shadow
        // werewolf:state=disabled
        if !isEnabled {
            return nil
        }
        // werewolf:state=default
        return t.shadowMed
    }

    private var thumbHeight: CGFloat? {
        // werewolf:property=thumb.height
        return t.spacingLg + t.spacingXs
    }

    private var thumbOutlineColor: Color? {
        // werewolf:property=thumb.outline-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var thumbOutlineOffset: CGFloat? {
        // werewolf:property=thumb.outline-offset
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var thumbOutlineWidth: CGFloat? {
        // werewolf:property=thumb.outline-width
        // werewolf:state=focus-visible
        if isFocused {
            return t.outlineWidthFocusRing
        }
        // werewolf:state=default
        return nil
    }

    private var thumbWidth: CGFloat? {
        // werewolf:property=thumb.width
        return t.spacingLg + t.spacingXs
    }

    private var gripBorderRadius: CGFloat? {
        // werewolf:property=grip.border-radius
        return t.radiusFull
    }

    private var gripColor: Color? {
        // werewolf:property=grip.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorIconDisabled
        }
        // werewolf:state=default
        return t.colorTextTertiary
    }

    private var gripHeight: CGFloat? {
        // werewolf:property=grip.height
        return t.spacingXs + t.spacing2xs
    }

    private var gripWidth: CGFloat? {
        // werewolf:property=grip.width
        return t.spacingXs + t.spacing2xs
    }

    private var valueBackgroundColor: Color? {
        // werewolf:property=value.background-color
        return t.colorBackgroundInverse
    }

    private var valueBorderRadius: CGFloat? {
        // werewolf:property=value.border-radius
        return t.radiusElement
    }

    private var valueBorderWidth: CGFloat? {
        // werewolf:property=value.border-width
        return t.borderWidth
    }

    private var valueBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=value.box-shadow
        return t.shadowMed
    }

    private var valueColor: Color? {
        // werewolf:property=value.color
        return t.colorTextInverse
    }

    private var valueFontFamily: String? {
        // werewolf:property=value.font-family
        return t.fontFamilySans
    }

    private var valueFontSize: CGFloat? {
        // werewolf:property=value.font-size
        return t.fontSizeSm
    }

    private var valueGap: CGFloat? {
        // werewolf:property=value.gap
        return t.spacingXs
    }

    private var valuePaddingBlock: CGFloat? {
        // werewolf:property=value.padding-block
        return t.spacingXs
    }

    private var valuePaddingInline: CGFloat? {
        // werewolf:property=value.padding-inline
        return t.spacingSm
    }
}

private extension View {
    @ViewBuilder
    func keyboardFocus(_ focused: FocusState<Bool>.Binding) -> some View {
        if #available(iOS 17.0, *) {
            self.focusable().focused(focused)
        } else {
            self
        }
    }
}
