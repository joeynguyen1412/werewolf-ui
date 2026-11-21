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
    private let fonts: WerewolfFonts
    private let icons: WerewolfIcons
    private let content: Content

    public init(
        colorMode: WerewolfColorMode = .system,
        fonts: WerewolfFonts = WerewolfFonts(),
        icons: WerewolfIcons = WerewolfIcons(),
        @ViewBuilder content: () -> Content
    ) {
        self.colorMode = colorMode
        self.fonts = fonts
        self.icons = icons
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
            .environment(\.werewolfTheme, isDark ? WerewolfTokens.dark : WerewolfTokens.light)
            .environment(\.werewolfFonts, fonts)
            .environment(\.werewolfIcons, icons)
            .environment(\.colorScheme, isDark ? .dark : .light)
    }
}
