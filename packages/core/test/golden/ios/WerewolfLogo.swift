// Generated file, must not be edited by hand. Source: components/logo.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfLogoSize {
    case sm
    case md
    case lg
    case xl
}

public struct WerewolfLogo: View {
    @Environment(\.werewolfTheme) private var t

    private let brand: WerewolfLogoBrand?
    private let country: WerewolfLogoCountry?
    private let size: WerewolfLogoSize
    private let colored: Bool
    private let label: String?

    public init(
        name: WerewolfLogoBrand = .werewolf,
        size: WerewolfLogoSize = .md,
        colored: Bool = true,
        label: String? = nil
    ) {
        self.brand = name
        self.country = nil
        self.size = size
        self.colored = colored
        self.label = label
    }

    public init(
        country: WerewolfLogoCountry,
        size: WerewolfLogoSize = .md,
        label: String? = nil
    ) {
        self.brand = nil
        self.country = country
        self.size = size
        self.colored = true
        self.label = label
    }

    public var body: some View {
        if let country {
            WerewolfLogoFlagView(country: country, label: label, style: style)
        } else {
            WerewolfLogoBrandView(brand: brand ?? .werewolf, colored: colored, label: label, style: style)
        }
    }

    private var width: CGFloat {
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.sizeIconMd
        // werewolf:size=md
        case .md:
            return t.sizeIconLg
        // werewolf:size=lg
        case .lg:
            return t.sizeInlineMd
        // werewolf:size=xl
        case .xl:
            return t.sizeIconMd * 2
        }
    }

    private var style: WerewolfLogoStyle {
        WerewolfLogoStyle(
            width: width,
            iconColor: t.colorIconPrimary,
            borderColor: t.colorBorder,
            borderWidth: t.borderWidth,
            flagCornerRadius: t.radiusInner
        )
    }
}
