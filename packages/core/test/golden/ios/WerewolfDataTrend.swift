// Generated file, must not be edited by hand. Source: components/data-trend.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfDataTrendSize {
    case sm
    case md
    case lg
}

public enum WerewolfDataTrendTrend {
    case up
    case down
    case flat
}

public struct WerewolfDataTrend: View {
    @Environment(\.werewolfStrings) private var strings
    private let change: String
    private let comparison: String
    private let downLabel: String?
    private let flatLabel: String?
    private let label: String
    private let leadingIcon: AnyView?
    private let size: WerewolfDataTrendSize
    private let trend: WerewolfDataTrendTrend
    private let upLabel: String?
    private let value: String

    public init(
        change: String,
        label: String,
        value: String,
        comparison: String = "",
        downLabel: String? = nil,
        flatLabel: String? = nil,
        leadingIcon: AnyView? = nil,
        size: WerewolfDataTrendSize = .md,
        trend: WerewolfDataTrendTrend = .up,
        upLabel: String? = nil
    ) {
        self.change = change
        self.comparison = comparison
        self.downLabel = downLabel
        self.flatLabel = flatLabel
        self.label = label
        self.leadingIcon = leadingIcon
        self.size = size
        self.trend = trend
        self.upLabel = upLabel
        self.value = value
    }

    public var body: some View {
        WerewolfDataTrendRendering(change: change, comparison: comparison, downLabel: downLabel ?? strings.trendDown, flatLabel: flatLabel ?? strings.trendFlat, label: label, leadingIcon: leadingIcon, size: size, trend: trend, upLabel: upLabel ?? strings.trendUp, value: value, isPressed: false)
    }
}

private struct WerewolfDataTrendRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons

    let change: String
    let comparison: String
    let downLabel: String
    let flatLabel: String
    let label: String
    let leadingIcon: AnyView?
    let size: WerewolfDataTrendSize
    let trend: WerewolfDataTrendTrend
    let upLabel: String
    let value: String
    let isPressed: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: rootGap ?? 0) {
            HStack(alignment: .center, spacing: labelGap ?? 0) {
                if let leadingIcon {
                    leadingIcon
                        .applying(iconColor) { $0.foregroundStyle($1) }
                        .accessibilityHidden(true)
                }
                Text(label)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .applying(labelFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
            .applying(labelColor) { $0.foregroundStyle($1) }
            Text(value)
                .applying(valueFontSize) { $0.werewolfFont(.sans, size: $1, weight: valueFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular, lineHeight: valueLineHeight) }
                .applying(valueColor) { $0.foregroundStyle($1) }
                .fixedSize(horizontal: false, vertical: true)
                .monospacedDigit()
            WerewolfFlowLayout(spacing: t.spacingSm, verticalSpacing: t.spacingXs) {
                if trend == .up {
                    HStack(alignment: .center, spacing: contentGap ?? 0) {
                        werewolfIcons.arrowUp
                            .resizable()
                            .scaledToFit()
                            .frame(width: glyphWidth ?? 0, height: glyphHeight ?? 0)
                            .foregroundStyle(glyphColor ?? .clear)
                            .accessibilityHidden(true)
                        Text(change)
                            .fixedSize(horizontal: false, vertical: true)
                            .monospacedDigit()
                    }
                    .applying(contentFontSize) { $0.werewolfFont(.mono, size: $1, weight: .regular) }
                    .applying(contentColor) { $0.foregroundStyle($1) }
                    .applying(contentPaddingInline) { $0.padding(.horizontal, $1) }
                    .background(contentShape.fill(contentBackgroundColor ?? .clear))
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel([upLabel, change].joined(separator: " "))
                }
                if trend == .down {
                    HStack(alignment: .center, spacing: contentGap ?? 0) {
                        werewolfIcons.arrowDown
                            .resizable()
                            .scaledToFit()
                            .frame(width: glyphWidth ?? 0, height: glyphHeight ?? 0)
                            .foregroundStyle(glyphColor ?? .clear)
                            .accessibilityHidden(true)
                        Text(change)
                            .fixedSize(horizontal: false, vertical: true)
                            .monospacedDigit()
                    }
                    .applying(contentFontSize) { $0.werewolfFont(.mono, size: $1, weight: .regular) }
                    .applying(contentColor) { $0.foregroundStyle($1) }
                    .applying(contentPaddingInline) { $0.padding(.horizontal, $1) }
                    .background(contentShape.fill(contentBackgroundColor ?? .clear))
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel([downLabel, change].joined(separator: " "))
                }
                if trend == .flat {
                    HStack(alignment: .center, spacing: contentGap ?? 0) {
                        werewolfIcons.minus
                            .resizable()
                            .scaledToFit()
                            .frame(width: glyphWidth ?? 0, height: glyphHeight ?? 0)
                            .foregroundStyle(glyphColor ?? .clear)
                            .accessibilityHidden(true)
                        Text(change)
                            .fixedSize(horizontal: false, vertical: true)
                            .monospacedDigit()
                    }
                    .applying(contentFontSize) { $0.werewolfFont(.mono, size: $1, weight: .regular) }
                    .applying(contentColor) { $0.foregroundStyle($1) }
                    .applying(contentPaddingInline) { $0.padding(.horizontal, $1) }
                    .background(contentShape.fill(contentBackgroundColor ?? .clear))
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel([flatLabel, change].joined(separator: " "))
                }
                if !comparison.isEmpty {
                    Text(comparison)
                        .applying(descriptionFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                        .applying(descriptionColor) { $0.foregroundStyle($1) }
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
        }
        .werewolfFont(.sans, weight: .regular)
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        return t.spacingXs
    }

    private var labelColor: Color? {
        // werewolf:property=label.color
        return t.colorTextSecondary
    }

    private var labelFontSize: CGFloat? {
        // werewolf:property=label.font-size
        return t.fontSizeSm
    }

    private var labelGap: CGFloat? {
        // werewolf:property=label.gap
        return t.spacingSm
    }

    private var iconColor: Color? {
        // werewolf:property=icon.color
        return t.colorIconSecondary
    }

    private var valueColor: Color? {
        // werewolf:property=value.color
        return t.colorTextPrimary
    }

    private var valueFontSize: CGFloat? {
        // werewolf:property=value.font-size
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.heading2Size
        // werewolf:size=md
        case .md:
            return t.heading1Size
        // werewolf:size=lg
        case .lg:
            return t.displaySize
        }
    }

    private var valueFontWeight: Double? {
        // werewolf:property=value.font-weight
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.fontWeightLight
        // werewolf:size=md
        case .md:
            return t.heading1Weight
        // werewolf:size=lg
        case .lg:
            return t.displayWeight
        }
    }

    private var valueLineHeight: CGFloat? {
        // werewolf:property=value.line-height
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.heading2Leading
        // werewolf:size=md
        case .md:
            return t.heading1Leading
        // werewolf:size=lg
        case .lg:
            return t.displayLeading
        }
    }

    private var contentBackgroundColor: Color? {
        // werewolf:property=content.background-color
        switch trend {
        // werewolf:trend=up
        case .up:
            return t.colorBackgroundSuccess
        // werewolf:trend=down
        case .down:
            return t.colorBackgroundDanger
        // werewolf:trend=flat
        case .flat:
            return t.colorBackgroundSunken
        }
    }

    private var contentBorderRadius: CGFloat? {
        // werewolf:property=content.border-radius
        return t.radiusFull
    }

    private var contentColor: Color? {
        // werewolf:property=content.color
        switch trend {
        // werewolf:trend=up
        case .up:
            return t.colorTextSuccess
        // werewolf:trend=down
        case .down:
            return t.colorTextDanger
        // werewolf:trend=flat
        case .flat:
            return t.colorTextSecondary
        }
    }

    private var contentFontFamily: String? {
        // werewolf:property=content.font-family
        return t.fontFamilyMono
    }

    private var contentFontSize: CGFloat? {
        // werewolf:property=content.font-size
        return t.fontSizeSm
    }

    private var contentGap: CGFloat? {
        // werewolf:property=content.gap
        return t.spacingXs
    }

    private var contentPaddingInline: CGFloat? {
        // werewolf:property=content.padding-inline
        return t.spacingSm
    }

    private var glyphColor: Color? {
        // werewolf:property=glyph.color
        switch trend {
        // werewolf:trend=up
        case .up:
            return t.colorTextSuccess
        // werewolf:trend=down
        case .down:
            return t.colorTextDanger
        // werewolf:trend=flat
        case .flat:
            return t.colorIconSecondary
        }
    }

    private var glyphHeight: CGFloat? {
        // werewolf:property=glyph.height
        return t.sizeIconMd
    }

    private var glyphWidth: CGFloat? {
        // werewolf:property=glyph.width
        return t.sizeIconMd
    }

    private var descriptionColor: Color? {
        // werewolf:property=description.color
        return t.colorTextSecondary
    }

    private var descriptionFontSize: CGFloat? {
        // werewolf:property=description.font-size
        return t.fontSizeSm
    }

    private var contentShape: some InsettableShape {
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
