// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public enum WerewolfColorMode {
    case system
    case light
    case dark
}

extension RoundedRectangle {
    /// A rounded rectangle with the theme's corner curve: the iOS continuous corner while corner smoothing is above 0.
    public init(cornerRadius: CGFloat, theme: WerewolfTokens) {
        self.init(cornerRadius: cornerRadius, style: theme.cornerSmoothing > 0 ? .continuous : .circular)
    }
}

private struct WerewolfThemeKey: EnvironmentKey {
    static let defaultValue = WerewolfTokens.light
}

extension EnvironmentValues {
    public var werewolfTheme: WerewolfTokens {
        get { self[WerewolfThemeKey.self] }
        set { self[WerewolfThemeKey.self] = newValue }
    }
}

extension View {
    public func werewolfTheme(_ tokens: WerewolfTokens) -> some View {
        environment(\.werewolfTheme, tokens)
    }
}

public struct WerewolfRoot<Content: View>: View {
    @Environment(\.colorScheme) private var colorScheme

    private let colorMode: WerewolfColorMode
    private let light: WerewolfTokens
    private let dark: WerewolfTokens
    private let fonts: WerewolfFonts
    private let icons: WerewolfIcons
    private let strings: WerewolfStrings
    private let content: Content

    /// `radius` picks one of the web radius presets at run time, over the seed's `radius-base`: the five radius steps and
    /// the corner smoothing. nil keeps the generated tokens.
    public init(
        colorMode: WerewolfColorMode = .system,
        radius: WerewolfRadius? = nil,
        fonts: WerewolfFonts = WerewolfFonts(),
        icons: WerewolfIcons = WerewolfIcons(),
        strings: WerewolfStrings = WerewolfStrings(),
        @ViewBuilder content: () -> Content
    ) {
        self.colorMode = colorMode
        // Built once here, not in body, so a preset theme is not rebuilt on every render.
        self.light = radius.map { WerewolfTokens(isDark: false, radius: $0) } ?? .light
        self.dark = radius.map { WerewolfTokens(isDark: true, radius: $0) } ?? .dark
        self.fonts = fonts
        self.icons = icons
        self.strings = strings
        self.content = content()
    }

    private var isDark: Bool {
        switch colorMode {
        case .system: return colorScheme == .dark
        case .light: return false
        case .dark: return true
        }
    }

    public var body: some View {
        WerewolfLayerHost { content }
            .environment(\.werewolfTheme, isDark ? dark : light)
            .environment(\.werewolfFonts, fonts)
            .environment(\.werewolfIcons, icons)
            .environment(\.werewolfStrings, strings)
            .environment(\.colorScheme, isDark ? .dark : .light)
    }
}
