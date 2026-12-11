// Generated file, must not be edited by hand. Source: components/message-actions.spec.json (werewolf-ui 0.1.0-beta.9).
import SwiftUI

public struct WerewolfMessageActions<Content: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfStrings) private var strings

    private let onReact: ((String) -> Void)?
    private let quickReactions: [String]
    private let frequentEmoji: [String]?
    private let onReply: (() -> Void)?
    private let onForward: (() -> Void)?
    private let pinned: Bool
    private let onPinnedChange: ((Bool) -> Void)?
    private let onSelect: (() -> Void)?
    private let sections: [WerewolfMenuSection]
    private let disabled: Bool
    private let labels: WerewolfMessageActionsLabels?
    private let content: Content

    public init(
        onReact: ((String) -> Void)? = nil,
        quickReactions: [String] = WerewolfMessageActionsDefaults.quickReactions,
        frequentEmoji: [String]? = nil,
        onReply: (() -> Void)? = nil,
        onForward: (() -> Void)? = nil,
        pinned: Bool = false,
        onPinnedChange: ((Bool) -> Void)? = nil,
        onSelect: (() -> Void)? = nil,
        sections: [WerewolfMenuSection] = [],
        disabled: Bool = false,
        labels: WerewolfMessageActionsLabels? = nil,
        @ViewBuilder content: () -> Content
    ) {
        self.onReact = onReact
        self.quickReactions = quickReactions
        self.frequentEmoji = frequentEmoji
        self.onReply = onReply
        self.onForward = onForward
        self.pinned = pinned
        self.onPinnedChange = onPinnedChange
        self.onSelect = onSelect
        self.sections = sections
        self.disabled = disabled
        self.labels = labels
        self.content = content()
    }

    public var body: some View {
        let resolvedLabels = labels ?? WerewolfMessageActionsLabels(strings: strings)
        WerewolfMessageActionsView(
            onReact: onReact,
            quickReactions: quickReactions,
            frequentEmoji: frequentEmoji,
            onReply: onReply,
            onForward: onForward,
            pinned: pinned,
            onPinnedChange: onPinnedChange,
            onSelect: onSelect,
            sections: sections,
            disabled: disabled,
            labels: resolvedLabels,
            style: style,
            pickerSheet: { isPresented, onPick in
                WerewolfSheet(isPresented: isPresented, title: resolvedLabels.emojiPicker.picker) {
                    WerewolfEmojiPicker(
                        onEmojiSelect: onPick,
                        frequent: frequentEmoji ?? quickReactions,
                        autoFocus: true,
                        labels: resolvedLabels.emojiPicker
                    )
                }
            },
            content: content
        )
        .werewolfHitArea()
        .werewolfPressScale(false)
    }

    private var style: WerewolfMessageActionsStyle {
        WerewolfMessageActionsStyle(
            rootFontFamily: t.fontFamilySans,
            rootGap: t.spacing2xs,
            rootRadius: t.radiusElement,
            rootBackgroundColor: t.colorBackgroundRaised,
            rootPadding: t.spacing2xs,
            rootShadow: t.shadowMed,
            rootRingColor: t.colorBorder,
            reactionRadius: t.radiusElement,
            reactionFontSize: t.fontSizeXl,
            reactionHoverOverlay: t.colorOverlayHover,
            reactionPressedOverlay: t.colorOverlayPressed,
            reactionScalePressed: t.scalePressed,
            reactionTransitionDuration: t.durationFast,
            reactionTransitionEasing: t.easeStandard,
            focusRingColor: t.colorFocusRing,
            focusRingWidth: t.outlineWidthFocusRing,
            focusRingOffset: t.outlineOffsetFocusRing
        )
    }
}
