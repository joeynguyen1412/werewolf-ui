// Generated file, must not be edited by hand. Source: components/spinner.spec.json (werewolf-ui 0.1.0-beta.9).
import SwiftUI

public enum WerewolfSpinnerSize {
    case sm
    case md
    case lg
}

public enum WerewolfSpinnerTone {
    case secondary
    case accent
    case current
}

public struct WerewolfSpinner: View {
    @Environment(\.werewolfStrings) private var strings
    private let label: String?
    private let size: WerewolfSpinnerSize
    private let tone: WerewolfSpinnerTone

    public init(
        label: String? = nil,
        size: WerewolfSpinnerSize = .md,
        tone: WerewolfSpinnerTone = .secondary
    ) {
        self.label = label
        self.size = size
        self.tone = tone
    }

    public var body: some View {
        WerewolfSpinnerRendering(label: label ?? strings.loading, size: size, tone: tone, isPressed: false)
    }
}

private struct WerewolfSpinnerRendering: View {
    @Environment(\.werewolfTheme) private var t

    let label: String
    let size: WerewolfSpinnerSize
    let tone: WerewolfSpinnerTone
    let isPressed: Bool

    var body: some View {
        WerewolfSpinnerArc(size: rootWidth ?? 0)
            .applying(rootColor) { $0.foregroundStyle($1) }
            .applying(rootWidth) { $0.frame(width: $1) }
            .applying(rootHeight) { $0.frame(height: $1) }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(label)
    }

    private var rootColor: Color? {
        // werewolf:property=root.color
        switch tone {
        // werewolf:tone=secondary
        case .secondary:
            return t.colorIconSecondary
        // werewolf:tone=accent
        case .accent:
            return t.colorIconAccent
        // werewolf:tone=current
        case .current:
            return nil
        }
    }

    private var rootHeight: CGFloat? {
        // werewolf:property=root.height
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.sizeIconMd
        // werewolf:size=md
        case .md:
            return t.sizeIconLg
        // werewolf:size=lg
        case .lg:
            return t.sizeIconMd * 3 / 2
        }
    }

    private var rootWidth: CGFloat? {
        // werewolf:property=root.width
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.sizeIconMd
        // werewolf:size=md
        case .md:
            return t.sizeIconLg
        // werewolf:size=lg
        case .lg:
            return t.sizeIconMd * 3 / 2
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
