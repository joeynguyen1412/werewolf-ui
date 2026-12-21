// Generated file, must not be edited by hand. Source: components/image.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfImageRadius {
    case auto
    case full
}

public enum WerewolfImageRatio {
    case ratio1x1
    case ratio4x3
    case ratio3x2
    case ratio16x9
    case ratio21x9
}

public struct WerewolfImage<ImageContent: View>: View {
    private let alt: String
    private let placeholder: AnyView?
    private let radius: WerewolfImageRadius
    private let ratio: WerewolfImageRatio
    private let image: ImageContent

    public init(
        alt: String,
        placeholder: AnyView? = nil,
        radius: WerewolfImageRadius = .auto,
        ratio: WerewolfImageRatio = .ratio16x9,
        @ViewBuilder image: () -> ImageContent
    ) {
        self.alt = alt
        self.placeholder = placeholder
        self.radius = radius
        self.ratio = ratio
        self.image = image()
    }

    public var body: some View {
        WerewolfImageRendering(alt: alt, placeholder: placeholder, radius: radius, ratio: ratio, isPressed: false, image: image)
    }
}

private struct WerewolfImageRendering<ImageContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    private let motion = WerewolfMotion()

    let alt: String
    let placeholder: AnyView?
    let radius: WerewolfImageRadius
    let ratio: WerewolfImageRatio
    let isPressed: Bool
    let image: ImageContent

    var body: some View {
        Color.clear
            .aspectRatio(rootAspectRatio, contentMode: .fit)
            .overlay {
                ZStack(alignment: .center) {
                    if let placeholder {
                        placeholder
                            .applying(blurredFilterBlur) { $0.blur(radius: $1) }
                            .accessibilityHidden(true)
                    }
                    image
                        .animation(imageTransitionTimingFunction.flatMap { easing in imageTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
                }
            }
        .background(rootShape.fill(rootBackgroundColor ?? .clear))
        .clipShape(rootShape)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(alt)
        .accessibilityHidden(alt.isEmpty)
        .accessibilityAddTraits(.isImage)
    }

    private var stateKey: [Bool] {
        []
    }

    private var rootBackgroundColor: Color? {
        // werewolf:property=root.background-color
        return t.colorBackgroundGray
    }

    private var rootBorderRadius: CGFloat? {
        // werewolf:property=root.border-radius
        switch radius {
        // werewolf:radius=auto
        case .auto:
            return t.radiusContainer
        // werewolf:radius=full
        case .full:
            return t.radiusFull
        }
    }

    private var blurredFilterBlur: CGFloat? {
        // werewolf:property=blurred.filter-blur
        return t.blurLg
    }

    private var imageTransitionDuration: TimeInterval? {
        // werewolf:property=image.transition-duration
        return t.durationMedium
    }

    private var imageTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=image.transition-timing-function
        return t.easeStandard
    }

    private var rootAspectRatio: CGFloat {
        switch ratio {
        case .ratio1x1: return 1.0 / 1.0
        case .ratio4x3: return 4.0 / 3.0
        case .ratio3x2: return 3.0 / 2.0
        case .ratio16x9: return 16.0 / 9.0
        case .ratio21x9: return 21.0 / 9.0
        }
    }

    private var rootShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: rootBorderRadius ?? 0, theme: t)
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
