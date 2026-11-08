// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI
import UIKit

public enum WerewolfFontRole {
    case sans
    case mono
}

public struct WerewolfFonts {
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

    public func font(_ role: WerewolfFontRole, size: CGFloat, weight: Font.Weight, theme: WerewolfTokens) -> Font {
        if let family = resolvedFamily(role, theme: theme) {
            return Font.custom(family, size: size).weight(weight)
        }
        switch role {
        case .sans: return Font.system(size: size, weight: weight, design: .default)
        case .mono: return Font.system(size: size, weight: weight, design: .monospaced)
        }
    }
}

private struct WerewolfFontsKey: EnvironmentKey {
    static let defaultValue = WerewolfFonts()
}

extension EnvironmentValues {
    public var werewolfFonts: WerewolfFonts {
        get { self[WerewolfFontsKey.self] }
        set { self[WerewolfFontsKey.self] = newValue }
    }
}

private struct WerewolfFontModifier: ViewModifier {
    @Environment(\.werewolfTheme) private var theme
    @Environment(\.werewolfFonts) private var fonts
    let role: WerewolfFontRole
    let size: CGFloat
    let weight: Font.Weight

    func body(content: Content) -> some View {
        content.font(fonts.font(role, size: size, weight: weight, theme: theme))
    }
}

extension View {
    public func werewolfFont(_ role: WerewolfFontRole, size: CGFloat, weight: Font.Weight) -> some View {
        modifier(WerewolfFontModifier(role: role, size: size, weight: weight))
    }
}
