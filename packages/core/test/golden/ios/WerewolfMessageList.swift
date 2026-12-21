// Generated file, must not be edited by hand. Source: components/message-list.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfMessageListTypingVariant {
    case `default`
    case plain
}

public struct WerewolfMessageList<ContentContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var icons
    @Environment(\.werewolfStrings) private var strings
    private let motion = WerewolfMotion()
    private let label: String
    private let typing: Bool
    private let typingUsers: [WerewolfMessageListTypingUser]
    private let typingLabel: String?
    private let typingAvatar: AnyView?
    private let typingVariant: WerewolfMessageListTypingVariant
    private let stickToBottom: Bool
    private let labels: WerewolfMessageListLabels?
    private let content: ContentContent

    public init(
        label: String,
        typing: Bool = false,
        typingUsers: [WerewolfMessageListTypingUser] = [],
        typingLabel: String? = nil,
        typingAvatar: AnyView? = nil,
        typingVariant: WerewolfMessageListTypingVariant = .default,
        stickToBottom: Bool = true,
        labels: WerewolfMessageListLabels? = nil,
        @ViewBuilder content: () -> ContentContent
    ) {
        self.label = label
        self.typing = typing
        self.typingUsers = typingUsers
        self.typingLabel = typingLabel
        self.typingAvatar = typingAvatar
        self.typingVariant = typingVariant
        self.stickToBottom = stickToBottom
        self.labels = labels
        self.content = content()
    }

    private var resolvedLabels: WerewolfMessageListLabels { labels ?? WerewolfMessageListLabels(strings: strings) }
    private var isTyping: Bool { typing || !typingUsers.isEmpty }
    private var typingNames: [String] { typingUsers.map(\.name) }
    private var typingWords: String { typingLabel ?? resolvedLabels.typing(typingNames) }
    private var hasTypingAvatar: Bool { typingAvatar != nil || typingUsers.contains { $0.avatar != nil } }
    private var announcedTyping: String { isTyping ? typingWords : "" }

    @ViewBuilder private var resolvedTypingAvatar: some View {
        if let typingAvatar {
            typingAvatar
        } else {
            let avatars = typingUsers.compactMap(\.avatar)
            if avatars.count > 1 {
                WerewolfAvatarStack(count: avatars.count, size: .sm) { index in
                    avatars[index]
                }
            } else if let first = avatars.first {
                first
            }
        }
    }

    @ViewBuilder private var typingBubble: some View {
        if typingVariant == .plain {
            WerewolfTypingDots(spacing: t.spacingXs, dotSize: t.spacingXs + t.spacing2xs)
            .frame(height: t.lineHeightSm)
            .foregroundStyle(t.colorIconSecondary)
            .padding(.vertical, t.spacingSm)
        } else {
            WerewolfTypingDots(spacing: t.spacingXs, dotSize: t.spacingXs + t.spacing2xs)
            .frame(height: t.lineHeightSm)
            .foregroundStyle(t.colorIconSecondary)
            .padding(.horizontal, t.spacingMd)
            .padding(.vertical, t.spacingSm)
            .background(WerewolfRoundedRectangle(cornerRadius: t.radiusContainer, theme: t).fill(t.colorBackgroundSurface))
            .overlay {
                WerewolfRoundedRectangle(cornerRadius: t.radiusContainer, theme: t)
                .strokeBorder(t.colorBorder, lineWidth: t.borderWidth)
            }
        }
    }

    public var body: some View {
        WerewolfMessageScroll(
            label: label,
            stickToBottom: stickToBottom,
            contentGap: t.spacingMd,
            contentPadding: t.spacingMd,
            viewportCornerRadius: t.radiusContainer,
            jumpPadding: t.spacingMd,
            jumpDuration: t.durationFast,
            jumpEasing: t.easeStandard,
            content: {
                content
                if isTyping {
                    HStack(alignment: .top, spacing: t.spacingSm) {
                        if hasTypingAvatar {
                            resolvedTypingAvatar
                            .frame(minWidth: t.spacing2xl)
                        }
                        HStack(alignment: .center, spacing: t.spacingSm) {
                            typingBubble
                            if !typingNames.isEmpty {
                                Text(typingWords)
                                .werewolfFont(.sans, size: t.fontSizeXs, weight: .regular)
                                .foregroundStyle(t.colorTextSecondary)
                                .lineLimit(1)
                            }
                        }
                    }
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(typingWords)
                    .transition(.opacity.animation(motion.animation(t.easeEnter, duration: t.durationMedium)))
                }
            },
            jumpButton: { jump in
                WerewolfButton(
                    iconOnly: true,
                    accessibilityLabel: resolvedLabels.jumpToLatest,
                    size: .sm,
                    variant: .secondary,
                    action: jump
                ) {
                    icons.arrowDown
                }
            }
        )
        .onChange(of: announcedTyping) { words in
            if !words.isEmpty { UIAccessibility.post(notification: .announcement, argument: words) }
        }
    }
}
