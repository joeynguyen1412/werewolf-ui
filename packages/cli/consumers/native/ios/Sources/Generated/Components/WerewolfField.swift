// Generated file, must not be edited by hand. Source: components/field.spec.json (werewolf-ui 0.1.0-beta.2).
import SwiftUI

public struct WerewolfField<LabelContent: View, ControlContent: View>: View {
    private let description: AnyView?
    private let error: AnyView?
    private let label: LabelContent
    private let control: ControlContent

    public init(
        description: AnyView? = nil,
        error: AnyView? = nil,
        @ViewBuilder label: () -> LabelContent,
        @ViewBuilder control: () -> ControlContent
    ) {
        self.description = description
        self.error = error
        self.label = label()
        self.control = control()
    }

    public var body: some View {
        WerewolfFieldRendering(description: description, error: error, isPressed: false, label: label, control: control)
    }
}

private struct WerewolfFieldRendering<LabelContent: View, ControlContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    let description: AnyView?
    let error: AnyView?
    let isPressed: Bool
    let label: LabelContent
    let control: ControlContent

    var body: some View {
        VStack(alignment: .leading, spacing: rootGap ?? 0) {
            label
            control
            if let description {
                description
                    .applying(descriptionFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                    .applying(descriptionColor) { $0.foregroundStyle($1) }
            }
            if let error {
                error
                    .applying(errorFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                    .applying(errorColor) { $0.foregroundStyle($1) }
            }
        }
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        return t.spacingXs
    }

    private var descriptionColor: Color? {
        // werewolf:property=description.color
        return t.colorTextSecondary
    }

    private var descriptionFontFamily: String? {
        // werewolf:property=description.font-family
        return t.fontFamilySans
    }

    private var descriptionFontSize: CGFloat? {
        // werewolf:property=description.font-size
        return t.fontSizeXs
    }

    private var errorColor: Color? {
        // werewolf:property=error.color
        return t.colorTextDanger
    }

    private var errorFontFamily: String? {
        // werewolf:property=error.font-family
        return t.fontFamilySans
    }

    private var errorFontSize: CGFloat? {
        // werewolf:property=error.font-size
        return t.fontSizeXs
    }

    private var errorGap: CGFloat? {
        // werewolf:property=error.gap
        return t.spacingXs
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
