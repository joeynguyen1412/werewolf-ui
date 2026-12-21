// Generated file, must not be edited by hand. Source: components/avatar.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfAvatarColor {
    case gray
    case red
    case orange
    case yellow
    case green
    case teal
    case blue
    case purple
    case pink
}

public enum WerewolfAvatarShape {
    case circle
    case square
}

public enum WerewolfAvatarSize {
    case xs
    case sm
    case md
    case lg
    case xl
}

public enum WerewolfAvatarVariant {
    case soft
    case solid
}

public struct WerewolfAvatar<FallbackContent: View>: View {
    private let alt: String
    private let color: WerewolfAvatarColor
    private let icon: AnyView?
    private let image: AnyView?
    private let shape: WerewolfAvatarShape
    private let size: WerewolfAvatarSize
    private let variant: WerewolfAvatarVariant
    private let fallback: FallbackContent

    public init(
        alt: String,
        color: WerewolfAvatarColor = .gray,
        icon: AnyView? = nil,
        image: AnyView? = nil,
        shape: WerewolfAvatarShape = .circle,
        size: WerewolfAvatarSize = .md,
        variant: WerewolfAvatarVariant = .soft,
        @ViewBuilder fallback: () -> FallbackContent
    ) {
        self.alt = alt
        self.color = color
        self.icon = icon
        self.image = image
        self.shape = shape
        self.size = size
        self.variant = variant
        self.fallback = fallback()
    }

    public var body: some View {
        WerewolfAvatarRendering(alt: alt, color: color, icon: icon, image: image, shape: shape, size: size, variant: variant, isPressed: false, fallback: fallback)
    }
}

private struct WerewolfAvatarRendering<FallbackContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfAvatarOverride) private var avatarOverride
    private let motion = WerewolfMotion()

    let alt: String
    let color: WerewolfAvatarColor
    let icon: AnyView?
    let image: AnyView?
    let shape: WerewolfAvatarShape
    let size: WerewolfAvatarSize
    let variant: WerewolfAvatarVariant
    let isPressed: Bool
    let fallback: FallbackContent

    var body: some View {
        ZStack(alignment: .center) {
            if avatarOverride?.hideText != true {
                fallback
            }
            if let icon {
                icon
                    .applying(iconColor) { $0.foregroundStyle($1) }
                    .applying(iconWidth) { $0.font(.system(size: $1)).frame(width: $1) }
                    .applying(iconHeight) { $0.frame(height: $1) }
            }
            if let image {
                image
                    .animation(imageTransitionTimingFunction.flatMap { easing in imageTransitionDuration.flatMap { motion.animation(easing, duration: $0) } }, value: stateKey)
            }
        }
        .applying((avatarOverride?.fontSize ?? rootFontSize)) { $0.werewolfFont(.sans, size: $1, weight: rootFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
        .applying(rootColor) { $0.foregroundStyle($1) }
        .applying(avatarOverride?.size ?? rootWidth) { $0.frame(width: $1) }
        .applying(avatarOverride?.size ?? rootHeight) { $0.frame(height: $1) }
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
        switch color {
        // werewolf:color=gray
        case .gray:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorBackgroundGray
            // werewolf:variant=solid
            case .solid:
                return t.colorGray
            }
        // werewolf:color=red
        case .red:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorBackgroundRed
            // werewolf:variant=solid
            case .solid:
                return t.colorRed
            }
        // werewolf:color=orange
        case .orange:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorBackgroundOrange
            // werewolf:variant=solid
            case .solid:
                return t.colorOrange
            }
        // werewolf:color=yellow
        case .yellow:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorBackgroundYellow
            // werewolf:variant=solid
            case .solid:
                return t.colorYellow
            }
        // werewolf:color=green
        case .green:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorBackgroundGreen
            // werewolf:variant=solid
            case .solid:
                return t.colorGreen
            }
        // werewolf:color=teal
        case .teal:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorBackgroundTeal
            // werewolf:variant=solid
            case .solid:
                return t.colorTeal
            }
        // werewolf:color=blue
        case .blue:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorBackgroundBlue
            // werewolf:variant=solid
            case .solid:
                return t.colorBlue
            }
        // werewolf:color=purple
        case .purple:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorBackgroundPurple
            // werewolf:variant=solid
            case .solid:
                return t.colorPurple
            }
        // werewolf:color=pink
        case .pink:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorBackgroundPink
            // werewolf:variant=solid
            case .solid:
                return t.colorPink
            }
        }
    }

    private var rootBorderRadius: CGFloat? {
        // werewolf:property=root.border-radius
        switch shape {
        // werewolf:shape=circle
        case .circle:
            return t.radiusFull
        // werewolf:shape=square
        case .square:
            return t.radiusElement
        }
    }

    private var rootColor: Color? {
        // werewolf:property=root.color
        switch color {
        // werewolf:color=gray
        case .gray:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextGray
            // werewolf:variant=solid
            case .solid:
                return t.colorTextOnGray
            }
        // werewolf:color=red
        case .red:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextRed
            // werewolf:variant=solid
            case .solid:
                return t.colorTextOnRed
            }
        // werewolf:color=orange
        case .orange:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextOrange
            // werewolf:variant=solid
            case .solid:
                return t.colorTextOnOrange
            }
        // werewolf:color=yellow
        case .yellow:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextYellow
            // werewolf:variant=solid
            case .solid:
                return t.colorTextOnYellow
            }
        // werewolf:color=green
        case .green:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextGreen
            // werewolf:variant=solid
            case .solid:
                return t.colorTextOnGreen
            }
        // werewolf:color=teal
        case .teal:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextTeal
            // werewolf:variant=solid
            case .solid:
                return t.colorTextOnTeal
            }
        // werewolf:color=blue
        case .blue:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextBlue
            // werewolf:variant=solid
            case .solid:
                return t.colorTextOnBlue
            }
        // werewolf:color=purple
        case .purple:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextPurple
            // werewolf:variant=solid
            case .solid:
                return t.colorTextOnPurple
            }
        // werewolf:color=pink
        case .pink:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextPink
            // werewolf:variant=solid
            case .solid:
                return t.colorTextOnPink
            }
        }
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }

    private var rootFontSize: CGFloat? {
        // werewolf:property=root.font-size
        switch size {
        // werewolf:size=xs
        case .xs:
            return t.fontSizeXs
        // werewolf:size=sm
        case .sm:
            return t.fontSizeXs
        // werewolf:size=md
        case .md:
            return t.fontSizeSm
        // werewolf:size=lg
        case .lg:
            return t.fontSizeMd
        // werewolf:size=xl
        case .xl:
            return t.fontSizeLg
        }
    }

    private var rootFontWeight: Double? {
        // werewolf:property=root.font-weight
        return t.fontWeightMedium
    }

    private var rootHeight: CGFloat? {
        // werewolf:property=root.height
        switch size {
        // werewolf:size=xs
        case .xs:
            return t.spacingLg + t.spacingXs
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
            return t.spacing3xl
        }
    }

    private var rootWidth: CGFloat? {
        // werewolf:property=root.width
        switch size {
        // werewolf:size=xs
        case .xs:
            return t.spacingLg + t.spacingXs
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
            return t.spacing3xl
        }
    }

    private var iconColor: Color? {
        // werewolf:property=icon.color
        switch color {
        // werewolf:color=gray
        case .gray:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextGray
            // werewolf:variant=solid
            case .solid:
                return nil
            }
        // werewolf:color=red
        case .red:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextRed
            // werewolf:variant=solid
            case .solid:
                return nil
            }
        // werewolf:color=orange
        case .orange:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextOrange
            // werewolf:variant=solid
            case .solid:
                return nil
            }
        // werewolf:color=yellow
        case .yellow:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextYellow
            // werewolf:variant=solid
            case .solid:
                return nil
            }
        // werewolf:color=green
        case .green:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextGreen
            // werewolf:variant=solid
            case .solid:
                return nil
            }
        // werewolf:color=teal
        case .teal:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextTeal
            // werewolf:variant=solid
            case .solid:
                return nil
            }
        // werewolf:color=blue
        case .blue:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextBlue
            // werewolf:variant=solid
            case .solid:
                return nil
            }
        // werewolf:color=purple
        case .purple:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextPurple
            // werewolf:variant=solid
            case .solid:
                return nil
            }
        // werewolf:color=pink
        case .pink:
            switch variant {
            // werewolf:variant=soft
            case .soft:
                return t.colorTextPink
            // werewolf:variant=solid
            case .solid:
                return nil
            }
        }
    }

    private var iconHeight: CGFloat? {
        // werewolf:property=icon.height
        switch size {
        // werewolf:size=xs
        case .xs:
            return t.sizeIconSm
        // werewolf:size=sm
        case .sm:
            return t.sizeIconSm
        // werewolf:size=md
        case .md:
            return t.sizeIconMd
        // werewolf:size=lg
        case .lg:
            return t.sizeIconLg
        // werewolf:size=xl
        case .xl:
            return t.sizeIconLg
        }
    }

    private var iconWidth: CGFloat? {
        // werewolf:property=icon.width
        switch size {
        // werewolf:size=xs
        case .xs:
            return t.sizeIconSm
        // werewolf:size=sm
        case .sm:
            return t.sizeIconSm
        // werewolf:size=md
        case .md:
            return t.sizeIconMd
        // werewolf:size=lg
        case .lg:
            return t.sizeIconLg
        // werewolf:size=xl
        case .xl:
            return t.sizeIconLg
        }
    }

    private var imageTransitionDuration: TimeInterval? {
        // werewolf:property=image.transition-duration
        return t.durationMedium
    }

    private var imageTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=image.transition-timing-function
        return t.easeStandard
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
