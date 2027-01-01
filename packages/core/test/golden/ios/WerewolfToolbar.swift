// Generated file, must not be edited by hand. Source: components/toolbar.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfToolbarOrientation {
    case horizontal
    case vertical
}

private struct WerewolfToolbarOrientationKey: EnvironmentKey {
    static let defaultValue: WerewolfToolbarOrientation = .horizontal
}

private extension EnvironmentValues {
    var werewolfToolbarOrientation: WerewolfToolbarOrientation {
        get { self[WerewolfToolbarOrientationKey.self] }
        set { self[WerewolfToolbarOrientationKey.self] = newValue }
    }
}

public struct WerewolfToolbar<ControlsContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    private let orientation: WerewolfToolbarOrientation
    private let accessibilityLabel: String?
    private let controls: ControlsContent

    public init(
        orientation: WerewolfToolbarOrientation = .horizontal,
        accessibilityLabel: String? = nil,
        @ViewBuilder controls: () -> ControlsContent
    ) {
        self.orientation = orientation
        self.accessibilityLabel = accessibilityLabel
        self.controls = controls()
    }

    public var body: some View {
        let label = accessibilityLabel.flatMap { $0.isEmpty ? nil : $0 }
        Group {
            if orientation == .vertical {
                VStack(alignment: .center, spacing: t.spacingXs) {
                    controls
                }
                .fixedSize(horizontal: true, vertical: false)
            } else {
                HStack(alignment: .center, spacing: t.spacingXs) {
                    controls
                }
                .fixedSize(horizontal: false, vertical: true)
            }
        }
        .environment(\.werewolfToolbarOrientation, orientation)
        .applying(label) { $0.accessibilityElement(children: .contain).accessibilityLabel($1) }
    }

    private var rootFontFamily: String { t.fontFamilySans }
}

public struct WerewolfToolbarGroup<ControlsContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfToolbarOrientation) private var orientation
    private let accessibilityLabel: String?
    private let controls: ControlsContent

    public init(
        accessibilityLabel: String? = nil,
        @ViewBuilder controls: () -> ControlsContent
    ) {
        self.accessibilityLabel = accessibilityLabel
        self.controls = controls()
    }

    public var body: some View {
        let label = accessibilityLabel.flatMap { $0.isEmpty ? nil : $0 }
        Group {
            if orientation == .vertical {
                VStack(alignment: .center, spacing: t.spacingXs) {
                    controls
                }
            } else {
                HStack(alignment: .center, spacing: t.spacingXs) {
                    controls
                }
            }
        }
        .applying(label) { $0.accessibilityElement(children: .contain).accessibilityLabel($1) }
    }
}

public struct WerewolfToolbarSeparator: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfToolbarOrientation) private var orientation

    public init() {}

    public var body: some View {
        let isVertical = orientation == .vertical
        Rectangle()
            .fill(t.colorBorder)
            .frame(width: isVertical ? nil : t.borderWidth, height: isVertical ? t.borderWidth : nil)
            .frame(maxWidth: isVertical ? .infinity : nil, maxHeight: isVertical ? nil : .infinity)
            .padding(isVertical ? .vertical : .horizontal, t.spacing2xs)
            .accessibilityHidden(true)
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
