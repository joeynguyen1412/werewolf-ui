// Generated file, must not be edited by hand. Source: components/progress.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfProgressSize {
    case sm
    case md
}

public enum WerewolfProgressVariant {
    case bar
    case circle
    case semicircle
}

public struct WerewolfProgress: View {
    private let label: AnyView?
    private let max: Double
    private let showValue: Bool
    private let size: WerewolfProgressSize
    private let value: Double?
    private let variant: WerewolfProgressVariant

    public init(
        value: Double? = nil,
        label: AnyView? = nil,
        max: Double = 100,
        showValue: Bool = false,
        size: WerewolfProgressSize = .md,
        variant: WerewolfProgressVariant = .bar
    ) {
        self.label = label
        self.max = max
        self.showValue = showValue
        self.size = size
        self.value = value
        self.variant = variant
    }

    public var body: some View {
        WerewolfProgressRendering(label: label, max: max, showValue: showValue, size: size, value: value, variant: variant, isPressed: false)
    }
}

private struct WerewolfProgressRendering: View {
    @Environment(\.werewolfTheme) private var t
    private let motion = WerewolfMotion()

    let label: AnyView?
    let max: Double
    let showValue: Bool
    let size: WerewolfProgressSize
    let value: Double?
    let variant: WerewolfProgressVariant
    let isPressed: Bool

    var body: some View {
        VStack(alignment: .center, spacing: wrapperGap ?? 0) {
            if label != nil || (variant == .bar && showValue && progressFraction != nil) {
                HStack(alignment: .center, spacing: headerGap ?? 0) {
                    if let label {
                        label
                            .applying(labelFontSize) { $0.werewolfFont(.sans, size: $1, weight: labelFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                            .applying(labelColor) { $0.foregroundStyle($1) }
                    }
                    Spacer()
                    if variant == .bar {
                        HStack(alignment: .center) {
                            if showValue {
                                if let progressFraction {
                                    Text(WerewolfMeterText.percent(progressFraction))
                                        .applying(valueFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                                        .applying(valueColor) { $0.foregroundStyle($1) }
                                        .monospacedDigit()
                                        .accessibilityHidden(true)
                                }
                            }
                        }
                    }
                }
            }
            if variant == .bar {
                WerewolfMeter(
                    form: .bar,
                    fraction: progressFraction,
                    track: trackStroke ?? trackBackgroundColor ?? .clear,
                    indicator: indicatorStroke ?? indicatorBackgroundColor ?? .clear,
                    thickness: trackHeight ?? 0,
                    gap: trackGap ?? 0,
                    diameter: trackWidth ?? 0,
                    animation: indicatorTransitionTimingFunction.flatMap { easing in indicatorTransitionDuration.flatMap { motion.animation(easing, duration: $0) } },
                    pulse: t.durationLoop,
                    trackShadow: trackInsetShadow ?? [],
                    glow: indicatorBoxShadow ?? [],
                    inset: (trackBorderWidth ?? 0) + (trackPadding ?? 0)
                )
            }
            if variant == .circle {
                ZStack(alignment: .center) {
                    WerewolfMeter(
                        form: .ring,
                        fraction: progressFraction,
                        track: trackStroke ?? trackBackgroundColor ?? .clear,
                        indicator: indicatorStroke ?? indicatorBackgroundColor ?? .clear,
                        thickness: trackHeight ?? 0,
                        gap: trackGap ?? 0,
                        diameter: trackWidth ?? 0,
                        animation: indicatorTransitionTimingFunction.flatMap { easing in indicatorTransitionDuration.flatMap { motion.animation(easing, duration: $0) } },
                        pulse: t.durationLoop
                    )
                    if showValue {
                        if let progressFraction {
                            Text(WerewolfMeterText.percent(progressFraction))
                                .applying(valueFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                                .applying(valueColor) { $0.foregroundStyle($1) }
                                .monospacedDigit()
                                .accessibilityHidden(true)
                        }
                    }
                }
            }
            if variant == .semicircle {
                ZStack(alignment: .bottom) {
                    WerewolfMeter(
                        form: .halfRing,
                        fraction: progressFraction,
                        track: trackStroke ?? trackBackgroundColor ?? .clear,
                        indicator: indicatorStroke ?? indicatorBackgroundColor ?? .clear,
                        thickness: trackHeight ?? 0,
                        gap: trackGap ?? 0,
                        diameter: trackWidth ?? 0,
                        animation: indicatorTransitionTimingFunction.flatMap { easing in indicatorTransitionDuration.flatMap { motion.animation(easing, duration: $0) } },
                        pulse: t.durationLoop
                    )
                    if showValue {
                        if let progressFraction {
                            Text(WerewolfMeterText.percent(progressFraction))
                                .applying(valueFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                                .applying(valueColor) { $0.foregroundStyle($1) }
                                .monospacedDigit()
                                .accessibilityHidden(true)
                        }
                    }
                }
            }
        }
        .accessibilityElement(children: .combine)
        .accessibilityValue(Text(progressValueText))
    }

    private var stateKey: [Bool] {
        []
    }

    private var wrapperGap: CGFloat? {
        // werewolf:property=wrapper.gap
        return t.spacingXs
    }

    private var headerGap: CGFloat? {
        // werewolf:property=header.gap
        return t.spacingSm
    }

    private var labelColor: Color? {
        // werewolf:property=label.color
        return t.colorTextPrimary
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

    private var valueColor: Color? {
        // werewolf:property=value.color
        return t.colorTextSecondary
    }

    private var valueFontFamily: String? {
        // werewolf:property=value.font-family
        return t.fontFamilySans
    }

    private var valueFontSize: CGFloat? {
        // werewolf:property=value.font-size
        return t.fontSizeSm
    }

    private var trackBackgroundColor: Color? {
        // werewolf:property=track.background-color
        switch variant {
        // werewolf:variant=bar
        case .bar:
            return t.colorBackgroundTrack
        // werewolf:variant=circle
        case .circle:
            return nil
        // werewolf:variant=semicircle
        case .semicircle:
            return nil
        }
    }

    private var trackBorderRadius: CGFloat? {
        // werewolf:property=track.border-radius
        switch variant {
        // werewolf:variant=bar
        case .bar:
            return t.radiusFull
        // werewolf:variant=circle
        case .circle:
            return nil
        // werewolf:variant=semicircle
        case .semicircle:
            return nil
        }
    }

    private var trackBorderWidth: CGFloat? {
        // werewolf:property=track.border-width
        switch variant {
        // werewolf:variant=bar
        case .bar:
            return t.borderWidth
        // werewolf:variant=circle
        case .circle:
            return nil
        // werewolf:variant=semicircle
        case .semicircle:
            return nil
        }
    }

    private var trackGap: CGFloat? {
        // werewolf:property=track.gap
        return t.spacingXs
    }

    private var trackHeight: CGFloat? {
        // werewolf:property=track.height
        return t.spacingMd
    }

    private var trackInsetShadow: [WerewolfShadowLayer]? {
        // werewolf:property=track.inset-shadow
        switch variant {
        // werewolf:variant=bar
        case .bar:
            return t.shadowInset
        // werewolf:variant=circle
        case .circle:
            return nil
        // werewolf:variant=semicircle
        case .semicircle:
            return nil
        }
    }

    private var trackPadding: CGFloat? {
        // werewolf:property=track.padding
        switch variant {
        // werewolf:variant=bar
        case .bar:
            return t.spacing2xs
        // werewolf:variant=circle
        case .circle:
            return nil
        // werewolf:variant=semicircle
        case .semicircle:
            return nil
        }
    }

    private var trackStroke: Color? {
        // werewolf:property=track.stroke
        switch variant {
        // werewolf:variant=bar
        case .bar:
            return nil
        // werewolf:variant=circle
        case .circle:
            return t.colorBorder
        // werewolf:variant=semicircle
        case .semicircle:
            return t.colorBorder
        }
    }

    private var trackWidth: CGFloat? {
        // werewolf:property=track.width
        switch size {
        // werewolf:size=sm
        case .sm:
            switch variant {
            // werewolf:variant=bar
            case .bar:
                return nil
            // werewolf:variant=circle
            case .circle:
                return t.spacing4xl + t.spacingLg
            // werewolf:variant=semicircle
            case .semicircle:
                return t.spacing4xl + t.spacingLg
            }
        // werewolf:size=md
        case .md:
            switch variant {
            // werewolf:variant=bar
            case .bar:
                return nil
            // werewolf:variant=circle
            case .circle:
                return t.spacing5xl + t.spacingLg
            // werewolf:variant=semicircle
            case .semicircle:
                return t.spacing5xl + t.spacingLg
            }
        }
    }

    private var indicatorBackgroundColor: Color? {
        // werewolf:property=indicator.background-color
        switch variant {
        // werewolf:variant=bar
        case .bar:
            return t.colorAccentDeep
        // werewolf:variant=circle
        case .circle:
            return nil
        // werewolf:variant=semicircle
        case .semicircle:
            return nil
        }
    }

    private var indicatorBorderRadius: CGFloat? {
        // werewolf:property=indicator.border-radius
        switch variant {
        // werewolf:variant=bar
        case .bar:
            return t.radiusFull
        // werewolf:variant=circle
        case .circle:
            return nil
        // werewolf:variant=semicircle
        case .semicircle:
            return nil
        }
    }

    private var indicatorBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=indicator.box-shadow
        switch variant {
        // werewolf:variant=bar
        case .bar:
            return t.shadowGlowAccent
        // werewolf:variant=circle
        case .circle:
            return nil
        // werewolf:variant=semicircle
        case .semicircle:
            return nil
        }
    }

    private var indicatorStroke: Color? {
        // werewolf:property=indicator.stroke
        switch variant {
        // werewolf:variant=bar
        case .bar:
            return nil
        // werewolf:variant=circle
        case .circle:
            return t.colorAccent
        // werewolf:variant=semicircle
        case .semicircle:
            return t.colorAccent
        }
    }

    private var indicatorTransitionDuration: TimeInterval? {
        // werewolf:property=indicator.transition-duration
        switch variant {
        // werewolf:variant=bar
        case .bar:
            return t.durationSeat
        // werewolf:variant=circle
        case .circle:
            return t.durationMedium
        // werewolf:variant=semicircle
        case .semicircle:
            return t.durationMedium
        }
    }

    private var indicatorTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=indicator.transition-timing-function
        switch variant {
        // werewolf:variant=bar
        case .bar:
            return t.easeSeat
        // werewolf:variant=circle
        case .circle:
            return t.easeStandard
        // werewolf:variant=semicircle
        case .semicircle:
            return t.easeStandard
        }
    }

    private var progressFraction: Double? {
        guard let value, max > 0 else { return nil }
        return Swift.min(Swift.max(value / max, 0), 1)
    }

    private var progressValueText: String {
        progressFraction.map(WerewolfMeterText.percent) ?? ""
    }

    private var trackShape: some InsettableShape {
        Capsule()
    }

    private var indicatorShape: some InsettableShape {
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
