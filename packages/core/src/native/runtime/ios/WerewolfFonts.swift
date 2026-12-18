// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI
import UIKit

public enum WerewolfFontRole {
    case sans
    case mono
}

public struct WerewolfFonts: Equatable, Sendable {
    public static let `default` = WerewolfFonts()

    public var sans: String?
    public var mono: String?

    public init(sans: String? = nil, mono: String? = nil) {
        self.sans = sans
        self.mono = mono
    }

    static func isInstalled(_ family: String) -> Bool {
        UIFont(name: family, size: 12) != nil
    }

    public func resolvedFamily(_ role: WerewolfFontRole, theme: WerewolfTokens) -> String? {
        let override = role == .sans ? sans : mono
        if let override, !override.isEmpty { return override }
        let family = role == .sans ? theme.fontFamilySans : theme.fontFamilyMono
        return Self.isInstalled(family) ? family : nil
    }

    public static func weight(forToken value: Double) -> Font.Weight {
        switch value {
        case ..<150: return .ultraLight
        case ..<250: return .thin
        case ..<350: return .light
        case ..<450: return .regular
        case ..<550: return .medium
        case ..<650: return .semibold
        case ..<750: return .bold
        case ..<850: return .heavy
        default: return .black
        }
    }

    static func textStyle(forSize size: CGFloat) -> UIFont.TextStyle {
        switch size {
        case ..<12: return .caption2
        case ..<13: return .caption1
        case ..<14: return .footnote
        case ..<16: return .subheadline
        case ..<20: return .body
        case ..<22: return .title3
        case ..<28: return .title2
        case ..<34: return .title1
        default: return .largeTitle
        }
    }

    static func category(_ size: DynamicTypeSize) -> UIContentSizeCategory {
        switch size {
        case .xSmall: return .extraSmall
        case .small: return .small
        case .medium: return .medium
        case .large: return .large
        case .xLarge: return .extraLarge
        case .xxLarge: return .extraExtraLarge
        case .xxxLarge: return .extraExtraExtraLarge
        case .accessibility1: return .accessibilityMedium
        case .accessibility2: return .accessibilityLarge
        case .accessibility3: return .accessibilityExtraLarge
        case .accessibility4: return .accessibilityExtraExtraLarge
        case .accessibility5: return .accessibilityExtraExtraExtraLarge
        @unknown default: return .large
        }
    }

    public func scaledSize(_ size: CGFloat, dynamicTypeSize: DynamicTypeSize) -> CGFloat {
        UIFontMetrics(forTextStyle: Self.textStyle(forSize: size))
            .scaledValue(for: size, compatibleWith: UITraitCollection(preferredContentSizeCategory: Self.category(dynamicTypeSize)))
    }

    public func scaledLineHeight(_ lineHeight: CGFloat, size: CGFloat, dynamicTypeSize: DynamicTypeSize) -> CGFloat {
        lineHeight * scaledSize(size, dynamicTypeSize: dynamicTypeSize) / size
    }

    public func font(_ role: WerewolfFontRole, size: CGFloat, weight: Font.Weight, theme: WerewolfTokens, dynamicTypeSize: DynamicTypeSize) -> Font {
        let scaled = scaledSize(size, dynamicTypeSize: dynamicTypeSize)
        if let family = resolvedFamily(role, theme: theme) {
            // scaled already follows Dynamic Type; Font.custom(_:size:) would scale it a second time.
            return Font.custom(family, fixedSize: scaled).weight(weight)
        }
        switch role {
        case .sans: return Font.system(size: scaled, weight: weight, design: .default)
        case .mono: return Font.system(size: scaled, weight: weight, design: .monospaced)
        }
    }

    func naturalLineHeight(_ role: WerewolfFontRole, size: CGFloat, theme: WerewolfTokens) -> CGFloat {
        if let family = resolvedFamily(role, theme: theme), let font = UIFont(name: family, size: size) {
            return font.lineHeight
        }
        let design: UIFont = role == .mono ? UIFont.monospacedSystemFont(ofSize: size, weight: .regular) : UIFont.systemFont(ofSize: size)
        return design.lineHeight
    }
}

private struct WerewolfFontsKey: EnvironmentKey {
    static let defaultValue = WerewolfFonts.default
}

// The size the nearest werewolfFont(_:size:) set, so text that only picks a family keeps the size around it, as an
// inline link on the web and on Android inherits it.
private struct WerewolfInheritedFontSizeKey: EnvironmentKey {
    static let defaultValue: CGFloat? = nil
}

extension EnvironmentValues {
    public var werewolfFonts: WerewolfFonts {
        get { self[WerewolfFontsKey.self] }
        set { self[WerewolfFontsKey.self] = newValue }
    }

    var werewolfInheritedFontSize: CGFloat? {
        get { self[WerewolfInheritedFontSizeKey.self] }
        set { self[WerewolfInheritedFontSizeKey.self] = newValue }
    }
}

private struct WerewolfFontModifier: ViewModifier {
    @Environment(\.werewolfTheme) private var theme
    @Environment(\.werewolfFonts) private var fonts
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    let role: WerewolfFontRole
    let size: CGFloat
    let weight: Font.Weight
    let lineHeight: CGFloat?

    func body(content: Content) -> some View {
        let scaled = fonts.scaledSize(size, dynamicTypeSize: dynamicTypeSize)
        let spacing = lineHeight.map {
            max(0, fonts.scaledLineHeight($0, size: size, dynamicTypeSize: dynamicTypeSize) - fonts.naturalLineHeight(role, size: scaled, theme: theme))
        } ?? 0
        return content
            .font(fonts.font(role, size: size, weight: weight, theme: theme, dynamicTypeSize: dynamicTypeSize))
            .lineSpacing(spacing)
            .environment(\.werewolfInheritedFontSize, size)
    }
}

private struct WerewolfFontFamilyModifier: ViewModifier {
    @Environment(\.werewolfTheme) private var theme
    @Environment(\.werewolfFonts) private var fonts
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.werewolfInheritedFontSize) private var inheritedSize
    let role: WerewolfFontRole
    let weight: Font.Weight

    func body(content: Content) -> some View {
        content.font(fonts.font(role, size: inheritedSize ?? theme.fontSizeMd, weight: weight, theme: theme, dynamicTypeSize: dynamicTypeSize))
    }
}

extension View {
    public func werewolfFont(_ role: WerewolfFontRole, size: CGFloat, weight: Font.Weight, lineHeight: CGFloat? = nil) -> some View {
        modifier(WerewolfFontModifier(role: role, size: size, weight: weight, lineHeight: lineHeight))
    }

    public func werewolfFont(_ role: WerewolfFontRole, weight: Font.Weight = .regular) -> some View {
        modifier(WerewolfFontFamilyModifier(role: role, weight: weight))
    }
}
