// Generated file, must not be edited by hand. Source: components/separator.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfSeparatorOrientation {
    case horizontal
    case vertical
}

public struct WerewolfSeparator: View {
    private let label: AnyView?
    private let orientation: WerewolfSeparatorOrientation

    public init(
        label: AnyView? = nil,
        orientation: WerewolfSeparatorOrientation = .horizontal
    ) {
        self.label = label
        self.orientation = orientation
    }

    public var body: some View {
        WerewolfSeparatorRendering(label: label, orientation: orientation, isPressed: false)
    }
}

private struct WerewolfSeparatorRendering: View {
    @Environment(\.werewolfTheme) private var t

    let label: AnyView?
    let orientation: WerewolfSeparatorOrientation
    let isPressed: Bool

    var body: some View {
        HStack(alignment: .center, spacing: wrapperGap ?? 0) {
            Rectangle()
                .fill(rootBorderColor ?? .clear)
                .frame(width: rootBorderInlineStartWidth, height: rootBorderTopWidth)
                .accessibilityHidden(true)
            if let label, orientation == .horizontal {
                label
                    .applying(labelFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                    .applying(labelColor) { $0.foregroundStyle($1) }
                    .layoutPriority(1)
            }
            if label != nil && orientation == .horizontal {
                Rectangle()
                    .fill(lineBorderColor ?? .clear)
                    .frame(height: lineBorderTopWidth)
                    .accessibilityHidden(true)
            }
        }
    }

    private var wrapperGap: CGFloat? {
        // werewolf:property=wrapper.gap
        return t.spacingMd
    }

    private var rootBorderColor: Color? {
        // werewolf:property=root.border-color
        return t.colorBorder
    }

    private var rootBorderInlineStartWidth: CGFloat? {
        // werewolf:property=root.border-inline-start-width
        switch orientation {
        // werewolf:orientation=horizontal
        case .horizontal:
            return nil
        // werewolf:orientation=vertical
        case .vertical:
            return t.borderWidth
        }
    }

    private var rootBorderTopWidth: CGFloat? {
        // werewolf:property=root.border-top-width
        switch orientation {
        // werewolf:orientation=horizontal
        case .horizontal:
            return t.borderWidth
        // werewolf:orientation=vertical
        case .vertical:
            return nil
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

    private var lineBorderColor: Color? {
        // werewolf:property=line.border-color
        return t.colorBorder
    }

    private var lineBorderTopWidth: CGFloat? {
        // werewolf:property=line.border-top-width
        return t.borderWidth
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
