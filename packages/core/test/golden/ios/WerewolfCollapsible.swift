// Generated file, must not be edited by hand. Source: components/collapsible.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public struct WerewolfCollapsible<TriggerContent: View, ContentContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    private let open: Bool?
    private let defaultOpen: Bool
    private let onOpenChange: ((Bool) -> Void)?
    private let disabled: Bool
    private let trigger: (Bool) -> TriggerContent
    private let content: ContentContent

    public init(
        open: Bool,
        onOpenChange: @escaping (Bool) -> Void,
        disabled: Bool = false,
        @ViewBuilder trigger: @escaping (Bool) -> TriggerContent,
        @ViewBuilder content: () -> ContentContent
    ) {
        self.open = open
        self.defaultOpen = open
        self.onOpenChange = onOpenChange
        self.disabled = disabled
        self.trigger = trigger
        self.content = content()
    }

    public init(
        defaultOpen: Bool = false,
        disabled: Bool = false,
        onOpenChange: ((Bool) -> Void)? = nil,
        @ViewBuilder trigger: @escaping (Bool) -> TriggerContent,
        @ViewBuilder content: () -> ContentContent
    ) {
        self.open = nil
        self.defaultOpen = defaultOpen
        self.onOpenChange = onOpenChange
        self.disabled = disabled
        self.trigger = trigger
        self.content = content()
    }

    public var body: some View {
        WerewolfCollapsibleView(
            open: open,
            defaultOpen: defaultOpen,
            onOpenChange: onOpenChange,
            disabled: disabled,
            style: style,
            trigger: trigger,
            content: { content }
        )
        .werewolfPressScale(false)
    }

    private var style: WerewolfCollapsibleStyle {
        _ = t.fontFamilySans
        return WerewolfCollapsibleStyle(
            triggerMinHeight: t.sizeElementSm,
            triggerPaddingInline: t.spacingSm,
            triggerPaddingBlock: t.spacingXs,
            triggerGap: t.spacingXs,
            triggerRadius: t.radiusElement,
            triggerFontSize: t.fontSizeSm,
            triggerFontWeight: t.fontWeightMedium,
            triggerColor: t.colorTextPrimary,
            triggerDisabledColor: t.colorTextDisabled,
            triggerHoverOverlay: t.colorOverlayHover,
            triggerPressedOverlay: t.colorOverlayPressed,
            triggerScalePressed: t.scalePressed,
            triggerTransitionDuration: t.durationFast,
            triggerTransitionEasing: t.easeStandard,
            iconColor: t.colorIconSecondary,
            iconDisabledColor: t.colorIconDisabled,
            focusRingColor: t.colorFocusRing,
            focusRingWidth: t.outlineWidthFocusRing,
            focusRingOffset: t.outlineOffsetFocusRing,
            contentFontSize: t.fontSizeSm,
            contentColor: t.colorTextSecondary,
            contentTransitionDuration: t.durationMedium,
            contentTransitionEasing: t.easeEnter,
            bodyPaddingBlock: t.spacingSm
        )
    }
}
