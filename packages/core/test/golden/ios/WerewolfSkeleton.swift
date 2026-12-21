// Generated file, must not be edited by hand. Source: components/skeleton.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfSkeletonShape {
    case text
    case circular
    case control
}

public enum WerewolfSkeletonSize {
    case sm
    case md
    case lg
    case xl
}

public struct WerewolfSkeleton: View {
    private let shape: WerewolfSkeletonShape
    private let size: WerewolfSkeletonSize

    public init(
        shape: WerewolfSkeletonShape = .text,
        size: WerewolfSkeletonSize = .md
    ) {
        self.shape = shape
        self.size = size
    }

    public var body: some View {
        WerewolfSkeletonRendering(shape: shape, size: size, isPressed: false)
    }
}

private struct WerewolfSkeletonRendering: View {
    @Environment(\.werewolfTheme) private var t

    let shape: WerewolfSkeletonShape
    let size: WerewolfSkeletonSize
    let isPressed: Bool

    var body: some View {
        VStack(alignment: .center) {
            if shape == .text {
                VStack(alignment: .center) {
                    HStack(alignment: .center) {
                    }
                    .applying(barHeight) { $0.frame(height: $1) }
                    .frame(maxWidth: .infinity)
                    .background(barShape.fill(barBackgroundColor ?? .clear))
                }
                .applying(lineHeight) { $0.frame(height: $1) }
            }
        }
        .applying(rootWidth) { $0.frame(width: $1) }
        .applying(rootHeight) { $0.frame(height: $1) }
        .frame(maxWidth: rootWidth == nil ? .infinity : nil)
        .background(rootShape.fill(rootBackgroundColor ?? .clear))
        .werewolfPulse(duration: t.durationLoop)
        .accessibilityHidden(true)
    }

    private var rootBackgroundColor: Color? {
        // werewolf:property=root.background-color
        switch shape {
        // werewolf:shape=text
        case .text:
            return nil
        // werewolf:shape=circular
        case .circular:
            return t.colorBackgroundGray
        // werewolf:shape=control
        case .control:
            return t.colorBackgroundGray
        }
    }

    private var rootBorderRadius: CGFloat? {
        // werewolf:property=root.border-radius
        switch shape {
        // werewolf:shape=text
        case .text:
            return nil
        // werewolf:shape=circular
        case .circular:
            return t.radiusFull
        // werewolf:shape=control
        case .control:
            return t.radiusElement
        }
    }

    private var rootHeight: CGFloat? {
        // werewolf:property=root.height
        switch shape {
        // werewolf:shape=text
        case .text:
            return nil
        // werewolf:shape=circular
        case .circular:
            switch size {
            // werewolf:size=sm
            case .sm:
                return t.spacingXl
            // werewolf:size=md
            case .md:
                return t.spacing2xl
            // werewolf:size=lg
            case .lg:
                return t.spacing2xl + t.spacingSm
            // werewolf:size=xl
            case .xl:
                return t.spacing2xl + t.spacingSm
            }
        // werewolf:shape=control
        case .control:
            switch size {
            // werewolf:size=sm
            case .sm:
                return t.sizeElementSm
            // werewolf:size=md
            case .md:
                return t.sizeElementMd
            // werewolf:size=lg
            case .lg:
                return t.sizeElementLg
            // werewolf:size=xl
            case .xl:
                return t.sizeElementXl
            }
        }
    }

    private var rootWidth: CGFloat? {
        // werewolf:property=root.width
        switch shape {
        // werewolf:shape=text
        case .text:
            return nil
        // werewolf:shape=circular
        case .circular:
            switch size {
            // werewolf:size=sm
            case .sm:
                return t.spacingXl
            // werewolf:size=md
            case .md:
                return t.spacing2xl
            // werewolf:size=lg
            case .lg:
                return t.spacing2xl + t.spacingSm
            // werewolf:size=xl
            case .xl:
                return t.spacing2xl + t.spacingSm
            }
        // werewolf:shape=control
        case .control:
            return nil
        }
    }

    private var lineHeight: CGFloat? {
        // werewolf:property=line.height
        switch shape {
        // werewolf:shape=text
        case .text:
            return t.spacingXl
        // werewolf:shape=circular
        case .circular:
            return nil
        // werewolf:shape=control
        case .control:
            return nil
        }
    }

    private var barBackgroundColor: Color? {
        // werewolf:property=bar.background-color
        switch shape {
        // werewolf:shape=text
        case .text:
            return t.colorBackgroundGray
        // werewolf:shape=circular
        case .circular:
            return nil
        // werewolf:shape=control
        case .control:
            return nil
        }
    }

    private var barBorderRadius: CGFloat? {
        // werewolf:property=bar.border-radius
        switch shape {
        // werewolf:shape=text
        case .text:
            return t.radiusInner
        // werewolf:shape=circular
        case .circular:
            return nil
        // werewolf:shape=control
        case .control:
            return nil
        }
    }

    private var barHeight: CGFloat? {
        // werewolf:property=bar.height
        switch shape {
        // werewolf:shape=text
        case .text:
            return t.spacingLg
        // werewolf:shape=circular
        case .circular:
            return nil
        // werewolf:shape=control
        case .control:
            return nil
        }
    }

    private var rootShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: rootBorderRadius ?? 0, theme: t)
    }

    private var barShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: barBorderRadius ?? 0, theme: t)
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
