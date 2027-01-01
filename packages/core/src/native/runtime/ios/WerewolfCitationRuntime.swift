// Werewolf native runtime. Hand-written, independent of the seed.
import Foundation
import SwiftUI

public func werewolfCitationDeriveDomain(_ href: String) -> String {
    let trimmed = href.trimmingCharacters(in: .whitespacesAndNewlines)
    if trimmed.isEmpty { return "" }
    if let url = URL(string: trimmed), let host = url.host, !host.isEmpty {
        return stripWwwPrefix(host)
    }
    if trimmed.hasPrefix("/") {
        return trimmed
    }
    var rest = trimmed
    let lower = rest.lowercased()
    if lower.hasPrefix("https://") {
        rest = String(rest.dropFirst(8))
    } else if lower.hasPrefix("http://") {
        rest = String(rest.dropFirst(7))
    }
    rest = stripWwwPrefix(rest)
    if let stop = rest.firstIndex(where: { $0 == "/" || $0 == "?" || $0 == "#" }) {
        let host = String(rest[..<stop])
        return host.isEmpty ? trimmed : host
    }
    return rest.isEmpty ? trimmed : rest
}

public func werewolfCitationSafeHref(_ href: String) -> String? {
    let trimmed = href.trimmingCharacters(in: .whitespacesAndNewlines)
    if trimmed.isEmpty { return nil }
    let normalized = trimmed.unicodeScalars.filter { !CharacterSet.controlCharacters.contains($0) && !CharacterSet.whitespacesAndNewlines.contains($0) }
    let lower = String(String.UnicodeScalarView(normalized)).lowercased()
    if lower.hasPrefix("javascript:") || lower.hasPrefix("vbscript:") || lower.hasPrefix("data:") {
        return nil
    }
    return trimmed
}

private func stripWwwPrefix(_ host: String) -> String {
    if host.lowercased().hasPrefix("www.") {
        return String(host.dropFirst(4))
    }
    return host
}

struct WerewolfCitationStyle {
    var rootMinHeight: CGFloat
    var rootRadius: CGFloat
    var rootBackgroundColor: Color
    var rootTextColor: Color
    var rootFontSize: CGFloat
    var rootFontWeight: Double
    var rootPaddingInline: CGFloat
    var rootGap: CGFloat
    var rootHoverOverlay: Color
    var rootPressedOverlay: Color
    var rootTransitionDuration: TimeInterval
    var rootTransitionEasing: WerewolfEasing
    var contentGap: CGFloat
    var domainFontSize: CGFloat
    var domainColor: Color
    var domainGap: CGFloat
    var linkRadius: CGFloat
    var linkFontSize: CGFloat
    var linkFontWeight: Double
    var linkColor: Color
    var linkTransitionDuration: TimeInterval
    var linkTransitionEasing: WerewolfEasing
    var snippetFontSize: CGFloat
    var snippetColor: Color
    var focusRingColor: Color
    var focusRingWidth: CGFloat
    var focusRingOffset: CGFloat
}

private struct WerewolfCitationTriggerButtonStyle: ButtonStyle {
    @Environment(\.werewolfTheme) private var t

    let isHovered: Bool
    let isFocused: Bool
    let style: WerewolfCitationStyle

    func makeBody(configuration: Configuration) -> some View {
        let shape = WerewolfRoundedRectangle(cornerRadius: style.rootRadius, theme: t)
        let isPressed = configuration.isPressed
        let overlayColor: Color = isPressed ? style.rootPressedOverlay : (isHovered ? style.rootHoverOverlay : .clear)
        let overlayActive = isPressed || isHovered

        configuration.label
            .padding(.horizontal, style.rootPaddingInline)
            .frame(minHeight: style.rootMinHeight)
            .background(shape.fill(style.rootBackgroundColor))
            .werewolfOverlay(overlayColor, in: shape, active: overlayActive)
            .werewolfFocusRing(isFocused ? style.focusRingColor : nil, in: shape)
            .contentShape(shape)
            .werewolfHitArea()
    }
}

struct WerewolfCitationTriggerView: View {
    @FocusState private var isFocused: Bool
    @State private var isHovered = false

    let index: String?
    let title: String
    let resolvedDomain: String
    let showDomain: Bool
    let accessibilityLabel: String?
    let style: WerewolfCitationStyle
    let onPress: () -> Void

    private var hasIndex: Bool {
        guard let index else { return false }
        return !index.isEmpty
    }

    private var defaultLabel: String {
        resolvedDomain.isEmpty ? title : "\(title) (\(resolvedDomain))"
    }

    var body: some View {
        Button(action: onPress) {
            HStack(alignment: .center, spacing: style.rootGap) {
                if let index, !index.isEmpty {
                    Text("[\(index)]")
                }
                if (showDomain || !hasIndex) && !resolvedDomain.isEmpty {
                    Text(resolvedDomain)
                }
            }
            .werewolfFont(.mono, size: style.rootFontSize, weight: WerewolfFonts.weight(forToken: style.rootFontWeight))
            .foregroundStyle(style.rootTextColor)
            .lineLimit(1)
            .truncationMode(.tail)
        }
        .buttonStyle(
            WerewolfCitationTriggerButtonStyle(
                isHovered: isHovered,
                isFocused: isFocused,
                style: style
            )
        )
        .onHover { isHovered = $0 }
        .focused($isFocused)
        .accessibilityLabel(Text(accessibilityLabel ?? defaultLabel))
    }
}

struct WerewolfCitationContentView: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var icons
    @Environment(\.openURL) private var openURL
    @FocusState private var isLinkFocused: Bool

    let title: String
    let href: String
    let resolvedDomain: String
    let snippet: String?
    let style: WerewolfCitationStyle

    private func openSource() {
        guard let safe = werewolfCitationSafeHref(href), let url = URL(string: safe) else { return }
        openURL(url)
    }

    var body: some View {
        let linkShape = WerewolfRoundedRectangle(cornerRadius: style.linkRadius, theme: t)
        VStack(alignment: .leading, spacing: style.contentGap) {
            if !resolvedDomain.isEmpty {
                HStack(alignment: .center, spacing: style.domainGap) {
                    Text(resolvedDomain)
                        .werewolfFont(.sans, size: style.domainFontSize, weight: .regular)
                        .foregroundStyle(style.domainColor)
                        .lineLimit(1)
                        .truncationMode(.tail)
                    Spacer(minLength: 0)
                    icons.externalLink
                        .resizable()
                        .scaledToFit()
                        .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                        .foregroundStyle(style.domainColor)
                        .flipsForRightToLeftLayoutDirection(true)
                        .accessibilityHidden(true)
                }
            }

            Button(action: openSource) {
                Text(title)
                    .underline()
                    .werewolfFont(.sans, size: style.linkFontSize, weight: WerewolfFonts.weight(forToken: style.linkFontWeight))
                    .foregroundStyle(style.linkColor)
                    .multilineTextAlignment(.leading)
                    .fixedSize(horizontal: false, vertical: true)
                    .werewolfFocusRing(isLinkFocused ? style.focusRingColor : nil, in: linkShape)
                    .werewolfHitArea()
            }
            .buttonStyle(.plain)
            .focused($isLinkFocused)
            .accessibilityAddTraits(.isLink)

            if let snippet, !snippet.isEmpty {
                Text(snippet)
                    .werewolfFont(.sans, size: style.snippetFontSize, weight: .regular)
                    .foregroundStyle(style.snippetColor)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
