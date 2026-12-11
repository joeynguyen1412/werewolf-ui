// Generated file, must not be edited by hand. Source: components/conversation-list.spec.json (werewolf-ui 0.1.0-beta.9).
import SwiftUI

public struct WerewolfConversationList<ContentContent: View>: View {
    private let label: String
    private let content: ContentContent

    public init(
        label: String,
        @ViewBuilder content: () -> ContentContent
    ) {
        self.label = label
        self.content = content()
    }

    public var body: some View {
        WerewolfList(label: label, variant: .grouped) {
            content
        }
    }
}

public struct WerewolfConversationListItem<TitleContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfStrings) private var strings
    @Environment(\.werewolfLargeText) private var largeText
    private let active: Bool
    private let avatar: AnyView?
    private let preview: AnyView?
    private let time: AnyView?
    private let typing: Bool
    private let typingLabel: String?
    private let unread: Int?
    private let unreadDot: Bool
    private let action: (() -> Void)?
    private let leadingActions: [WerewolfListAction]
    private let trailingActions: [WerewolfListAction]
    private let title: TitleContent

    public init(
        active: Bool = false,
        avatar: AnyView? = nil,
        preview: AnyView? = nil,
        time: AnyView? = nil,
        typing: Bool = false,
        typingLabel: String? = nil,
        unread: Int? = nil,
        unreadDot: Bool = false,
        action: (() -> Void)? = nil,
        leadingActions: [WerewolfListAction] = [],
        trailingActions: [WerewolfListAction] = [],
        @ViewBuilder title: () -> TitleContent
    ) {
        self.active = active
        self.avatar = avatar
        self.preview = preview
        self.time = time
        self.typing = typing
        self.typingLabel = typingLabel
        self.unread = unread
        self.unreadDot = unreadDot
        self.action = action
        self.leadingActions = leadingActions
        self.trailingActions = trailingActions
        self.title = title()
    }

    private var count: Int? {
        unread.flatMap { $0 > 0 ? $0 : nil }
    }
    private var isUnread: Bool { count != nil || unreadDot }
    private var isTyping: Bool { typing || typingLabel != nil }
    private var unreadText: String? { count.map { $0 == 1 ? strings.unreadMessageSingular : strings.format(strings.unreadMessagesPlural, ["count": "\($0)"]) } ?? (unreadDot ? strings.unread : nil) }

    private var supportingView: AnyView? {
        if isTyping {
            return AnyView(
                HStack(spacing: t.spacingXs) {
                    WerewolfTypingDots()
                    Text(typingLabel ?? strings.typing)
                    .lineLimit(largeText ? nil : 1)
                }
                .werewolfFont(.sans, size: t.fontSizeSm, weight: .regular)
                .foregroundStyle(t.colorTextSecondary)
            )
        }
        if let preview {
            return AnyView(
                preview
                .werewolfFont(.sans, size: t.fontSizeSm, weight: .regular)
                .foregroundStyle(isUnread ? t.colorTextPrimary : t.colorTextSecondary)
                .lineLimit(largeText ? nil : 1)
            )
        }
        return nil
    }

    private var trailingView: AnyView? {
        if time == nil && !isUnread { return nil }
        return AnyView(
            WerewolfConversationTrailing {
                if let time {
                    time
                    .werewolfFont(.sans, size: t.fontSizeXs, weight: .regular)
                    .foregroundStyle(t.colorTextTertiary)
                    .monospacedDigit()
                }
                if let count {
                    Text(werewolfUnreadBadgeText(count))
                    .werewolfFont(.sans, size: t.fontSizeXs, weight: WerewolfFonts.weight(forToken: t.fontWeightMedium))
                    .foregroundStyle(t.colorTextOnAccent)
                    .monospacedDigit()
                    .padding(.horizontal, t.spacingXs)
                    .frame(minWidth: t.sizeInlineSm, minHeight: t.sizeInlineSm)
                    .background(t.colorAccent, in: RoundedRectangle(cornerRadius: t.radiusFull))
                    .accessibilityHidden(true)
                } else if unreadDot {
                    WerewolfUnreadDot(color: t.colorAccent)
                }
            }
        )
    }

    public var body: some View {
        WerewolfListItem(
            action: action,
            leading: avatar,
            leadingActions: leadingActions,
            selected: active,
            supporting: supportingView,
            trailing: trailingView,
            trailingActions: trailingActions
        ) {
            title
            .werewolfFont(.sans, size: t.fontSizeSm, weight: WerewolfFonts.weight(forToken: isUnread ? t.fontWeightSemibold : t.fontWeightMedium))
            .foregroundStyle(active ? t.colorTextOnMuted : t.colorTextPrimary)
            .lineLimit(largeText ? nil : 1)
        }
        .werewolfHitArea()
        .accessibilityValue(unreadText ?? "")
    }
}
