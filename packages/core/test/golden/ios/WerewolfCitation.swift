// Generated file, must not be edited by hand. Source: components/citation.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public struct WerewolfCitation: View {
    @Environment(\.werewolfTheme) private var t
    @State private var storedOpen: Bool

    private let title: String
    private let href: String
    private let index: String?
    private let domain: String?
    private let snippet: String?
    private let showDomain: Bool
    private let open: Bool?
    private let onOpenChange: ((Bool) -> Void)?
    private let accessibilityLabel: String?

    public init(
        title: String,
        href: String,
        index: String? = nil,
        domain: String? = nil,
        snippet: String? = nil,
        showDomain: Bool = false,
        open: Bool? = nil,
        defaultOpen: Bool = false,
        onOpenChange: ((Bool) -> Void)? = nil,
        accessibilityLabel: String? = nil
    ) {
        self.title = title
        self.href = href
        self.index = index
        self.domain = domain
        self.snippet = snippet
        self.showDomain = showDomain
        self.open = open
        self._storedOpen = State(initialValue: defaultOpen)
        self.onOpenChange = onOpenChange
        self.accessibilityLabel = accessibilityLabel
    }

    private var isOpenBinding: Binding<Bool> {
        Binding(
            get: { open ?? storedOpen },
            set: { next in
                if open == nil { storedOpen = next }
                onOpenChange?(next)
            }
        )
    }

    public var body: some View {
        let resolvedDomain = domain.flatMap { $0.isEmpty ? nil : $0 } ?? werewolfCitationDeriveDomain(href)
        let resolvedStyle = style
        WerewolfPopover(isPresented: isOpenBinding, side: .bottom) {
            WerewolfCitationTriggerView(
                index: index,
                title: title,
                resolvedDomain: resolvedDomain,
                showDomain: showDomain,
                accessibilityLabel: accessibilityLabel,
                style: resolvedStyle,
                onPress: { isOpenBinding.wrappedValue.toggle() }
            )
        } content: {
            WerewolfCitationContentView(
                title: title,
                href: href,
                resolvedDomain: resolvedDomain,
                snippet: snippet,
                style: resolvedStyle
            )
        }
    }

    private var style: WerewolfCitationStyle {
        _ = t.fontFamilyMono
        _ = t.fontFamilySans
        return WerewolfCitationStyle(
            rootMinHeight: t.sizeInlineSm,
            rootRadius: t.radiusFull,
            rootBackgroundColor: t.colorBackgroundGray,
            rootTextColor: t.colorTextSecondary,
            rootFontSize: t.fontSizeXs,
            rootFontWeight: t.fontWeightMedium,
            rootPaddingInline: t.spacingXs,
            rootGap: t.spacing2xs,
            rootHoverOverlay: t.colorOverlayHover,
            rootPressedOverlay: t.colorOverlayPressed,
            rootTransitionDuration: t.durationFast,
            rootTransitionEasing: t.easeStandard,
            contentGap: t.spacingXs,
            domainFontSize: t.fontSizeXs,
            domainColor: t.colorTextTertiary,
            domainGap: t.spacingSm,
            linkRadius: t.radiusInner,
            linkFontSize: t.fontSizeSm,
            linkFontWeight: t.fontWeightMedium,
            linkColor: t.colorTextPrimary,
            linkTransitionDuration: t.durationFast,
            linkTransitionEasing: t.easeStandard,
            snippetFontSize: t.fontSizeXs,
            snippetColor: t.colorTextSecondary,
            focusRingColor: t.colorFocusRing,
            focusRingWidth: t.outlineWidthFocusRing,
            focusRingOffset: t.outlineOffsetFocusRing
        )
    }
}
