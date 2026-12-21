// Generated file, must not be edited by hand. Source: components/metadata.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfMetadataOrientation {
    case horizontal
    case vertical
}

public struct WerewolfMetadata<ValueContent: View>: View {
    private let label: AnyView?
    private let leadingIcon: AnyView?
    private let orientation: WerewolfMetadataOrientation
    private let value: ValueContent

    public init(
        label: AnyView? = nil,
        leadingIcon: AnyView? = nil,
        orientation: WerewolfMetadataOrientation = .horizontal,
        @ViewBuilder value: () -> ValueContent
    ) {
        self.label = label
        self.leadingIcon = leadingIcon
        self.orientation = orientation
        self.value = value()
    }

    public var body: some View {
        WerewolfMetadataRendering(label: label, leadingIcon: leadingIcon, orientation: orientation, isPressed: false, value: value)
    }
}

private struct WerewolfMetadataRendering<ValueContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    let label: AnyView?
    let leadingIcon: AnyView?
    let orientation: WerewolfMetadataOrientation
    let isPressed: Bool
    let value: ValueContent

    var body: some View {
        HStack(alignment: .top, spacing: rootColumnGap ?? 0) {
            if orientation == .horizontal {
                HStack(alignment: .center, spacing: labelGap ?? 0) {
                    if let leadingIcon {
                        leadingIcon
                            .applying(iconColor) { $0.foregroundStyle($1) }
                            .accessibilityHidden(true)
                    }
                    if let label {
                        label
                            .fixedSize(horizontal: false, vertical: true)
                    }
                }
                .applying(labelFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                .applying(labelColor) { $0.foregroundStyle($1) }
                .applying(labelMinHeight) { $0.frame(minHeight: $1) }
            }
            if orientation == .horizontal {
                HStack(alignment: .center, spacing: valueGap ?? 0) {
                    value
                        .fixedSize(horizontal: false, vertical: true)
                }
                .applying(valueFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                .applying(valueColor) { $0.foregroundStyle($1) }
                .applying(valueMinHeight) { $0.frame(minHeight: $1) }
            }
            if orientation == .vertical {
                VStack(alignment: .leading, spacing: itemGap ?? 0) {
                    HStack(alignment: .center, spacing: labelGap ?? 0) {
                        if let leadingIcon {
                            leadingIcon
                                .applying(iconColor) { $0.foregroundStyle($1) }
                        }
                        if let label {
                            label
                                .fixedSize(horizontal: false, vertical: true)
                        }
                    }
                    .applying(labelFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                    .applying(labelColor) { $0.foregroundStyle($1) }
                    .applying(labelMinHeight) { $0.frame(minHeight: $1) }
                    HStack(alignment: .center, spacing: valueGap ?? 0) {
                        value
                            .fixedSize(horizontal: false, vertical: true)
                    }
                    .applying(valueFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                    .applying(valueColor) { $0.foregroundStyle($1) }
                    .applying(valueMinHeight) { $0.frame(minHeight: $1) }
                }
            }
        }
    }

    private var rootColumnGap: CGFloat? {
        // werewolf:property=root.column-gap
        switch orientation {
        // werewolf:orientation=horizontal
        case .horizontal:
            return t.spacingLg
        // werewolf:orientation=vertical
        case .vertical:
            return nil
        }
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        switch orientation {
        // werewolf:orientation=horizontal
        case .horizontal:
            return nil
        // werewolf:orientation=vertical
        case .vertical:
            return t.spacingLg
        }
    }

    private var labelColor: Color? {
        // werewolf:property=label.color
        return t.colorTextSecondary
    }

    private var labelFontFamily: String? {
        // werewolf:property=label.font-family
        return t.fontFamilySans
    }

    private var labelFontSize: CGFloat? {
        // werewolf:property=label.font-size
        return t.fontSizeSm
    }

    private var labelGap: CGFloat? {
        // werewolf:property=label.gap
        return t.spacingXs
    }

    private var labelMinHeight: CGFloat? {
        // werewolf:property=label.min-height
        switch orientation {
        // werewolf:orientation=horizontal
        case .horizontal:
            return t.sizeElementSm
        // werewolf:orientation=vertical
        case .vertical:
            return nil
        }
    }

    private var iconColor: Color? {
        // werewolf:property=icon.color
        return t.colorIconSecondary
    }

    private var valueColor: Color? {
        // werewolf:property=value.color
        return t.colorTextPrimary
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
        return t.spacingSm
    }

    private var valueMinHeight: CGFloat? {
        // werewolf:property=value.min-height
        switch orientation {
        // werewolf:orientation=horizontal
        case .horizontal:
            return t.sizeElementSm
        // werewolf:orientation=vertical
        case .vertical:
            return nil
        }
    }

    private var itemGap: CGFloat? {
        // werewolf:property=item.gap
        switch orientation {
        // werewolf:orientation=horizontal
        case .horizontal:
            return nil
        // werewolf:orientation=vertical
        case .vertical:
            return t.spacingXs
        }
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
