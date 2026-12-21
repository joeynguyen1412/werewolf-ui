// Generated file, must not be edited by hand. Source: components/message-bubble.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfMessageBubbleSide {
    case start
    case end
}

public enum WerewolfMessageBubbleVariant {
    case `default`
    case accent
    case plain
}

public enum WerewolfMessageBubbleStatus {
    case sending
    case sent
    case delivered
    case read
    case failed
}

public struct WerewolfMessageReaction: Equatable {
    public var emoji: String
    public var count: Int
    public var reacted: Bool

    public init(emoji: String, count: Int, reacted: Bool = false) {
        self.emoji = emoji
        self.count = count
        self.reacted = reacted
    }
}

public struct WerewolfMessageBubbleLabels: Equatable {
    public var sending: String
    public var sent: String
    public var delivered: String
    public var read: String
    public var failed: String
    public var retry: String
    public var edited: String
    public var pinned: String
    public var forwarded: String

    public init(
        sending: String = WerewolfStrings.default.messageSending,
        sent: String = WerewolfStrings.default.messageSent,
        delivered: String = WerewolfStrings.default.messageDelivered,
        read: String = WerewolfStrings.default.messageRead,
        failed: String = WerewolfStrings.default.messageFailed,
        retry: String = WerewolfStrings.default.retry,
        edited: String = WerewolfStrings.default.messageEdited,
        pinned: String = WerewolfStrings.default.messagePinned,
        forwarded: String = WerewolfStrings.default.messageForwarded
    ) {
        self.sending = sending
        self.sent = sent
        self.delivered = delivered
        self.read = read
        self.failed = failed
        self.retry = retry
        self.edited = edited
        self.pinned = pinned
        self.forwarded = forwarded
    }

    public init(strings: WerewolfStrings) {
        self.init(
            sending: strings.messageSending,
            sent: strings.messageSent,
            delivered: strings.messageDelivered,
            read: strings.messageRead,
            failed: strings.messageFailed,
            retry: strings.retry,
            edited: strings.messageEdited,
            pinned: strings.messagePinned,
            forwarded: strings.messageForwarded
        )
    }
}

public struct WerewolfMessageBubble<Content: View>: View {
    @Environment(\.werewolfStrings) private var strings

    private let value: String?
    private let side: WerewolfMessageBubbleSide
    private let variant: WerewolfMessageBubbleVariant
    private let author: AnyView?
    private let avatar: AnyView?
    private let time: AnyView?
    private let status: WerewolfMessageBubbleStatus?
    private let onRetry: (() -> Void)?
    private let edited: Bool
    private let pinned: Bool
    private let forwarded: Bool
    private let grouped: Bool
    private let reactions: [WerewolfMessageReaction]
    private let onReactionToggle: ((String) -> Void)?
    private let labels: WerewolfMessageBubbleLabels?
    private let content: Content

    public init(
        value: String? = nil,
        side: WerewolfMessageBubbleSide = .start,
        variant: WerewolfMessageBubbleVariant = .default,
        author: AnyView? = nil,
        avatar: AnyView? = nil,
        time: AnyView? = nil,
        status: WerewolfMessageBubbleStatus? = nil,
        onRetry: (() -> Void)? = nil,
        edited: Bool = false,
        pinned: Bool = false,
        forwarded: Bool = false,
        grouped: Bool = false,
        reactions: [WerewolfMessageReaction] = [],
        onReactionToggle: ((String) -> Void)? = nil,
        labels: WerewolfMessageBubbleLabels? = nil,
        @ViewBuilder content: () -> Content
    ) {
        self.value = value
        self.side = side
        self.variant = variant
        self.author = author
        self.avatar = avatar
        self.time = time
        self.status = status
        self.onRetry = onRetry
        self.edited = edited
        self.pinned = pinned
        self.forwarded = forwarded
        self.grouped = grouped
        self.reactions = reactions
        self.onReactionToggle = onReactionToggle
        self.labels = labels
        self.content = content()
    }

    public var body: some View {
        WerewolfMessageBubbleRendering(
            value: value, side: side, variant: variant, author: author, avatar: avatar, time: time,
            status: status, onRetry: onRetry, edited: edited, pinned: pinned, forwarded: forwarded,
            grouped: grouped, reactions: reactions, onReactionToggle: onReactionToggle, labels: labels ?? WerewolfMessageBubbleLabels(strings: strings), content: content
        )
    }
}

private struct WerewolfMessageBubbleRendering<Content: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons
    @State private var appeared = false
    private let motion = WerewolfMotion()

    let value: String?
    let side: WerewolfMessageBubbleSide
    let variant: WerewolfMessageBubbleVariant
    let author: AnyView?
    let avatar: AnyView?
    let time: AnyView?
    let status: WerewolfMessageBubbleStatus?
    let onRetry: (() -> Void)?
    let edited: Bool
    let pinned: Bool
    let forwarded: Bool
    let grouped: Bool
    let reactions: [WerewolfMessageReaction]
    let onReactionToggle: ((String) -> Void)?
    let labels: WerewolfMessageBubbleLabels
    let content: Content

    private var hasFooter: Bool { time != nil || status != nil || edited || pinned }
    private var hasInteractiveChildren: Bool { (onReactionToggle != nil && !reactions.isEmpty) || (status == .failed && onRetry != nil) }

    var body: some View {
        let _ = t.fontFamilySans
        HStack(alignment: .top, spacing: t.spacingSm) {
            if side == .end {
                if variant != .plain {
                    Spacer(minLength: t.spacing3xl)
                }
                bodyColumn
                avatarColumn
            }
            else {
                avatarColumn
                bodyColumn
                if variant != .plain {
                    Spacer(minLength: t.spacing3xl)
                }
            }
        }
        .werewolfFont(.sans, size: t.fontSizeSm, weight: .regular)
        .opacity(appeared ? 1 : 0)
        .offset(y: appeared || motion.reduced ? 0 : t.spacingSm)
        .animation(motion.animation(t.easeEnter, duration: t.durationMedium), value: appeared)
        .onAppear { appeared = true }
    }

    @ViewBuilder private var avatarColumn: some View {
        if let avatar {
            Group {
                if !grouped {
                    avatar.accessibilityHidden(true)
                }
            }
            .frame(width: t.spacing2xl)
        }
    }

    private var bodyColumn: some View {
        VStack(alignment: side == .end ? .trailing : .leading, spacing: t.spacingXs) {
            if hasInteractiveChildren {
                messageSummary
                reactionsView
                footerView
            }
            else {
                VStack(alignment: side == .end ? .trailing : .leading, spacing: t.spacingXs) {
                    messageSummary
                    reactionsView
                    footerView
                }
                .accessibilityElement(children: .combine)
            }
        }
    }

    @ViewBuilder private var messageSummary: some View {
        if let author, !grouped {
            author
            .werewolfFont(.sans, size: t.fontSizeXs, weight: WerewolfFonts.weight(forToken: t.fontWeightMedium))
            .foregroundStyle(t.colorTextSecondary)
        }
        if forwarded {
            HStack(spacing: t.spacing2xs) {
                werewolfIcons.arrowForwardUp
                .resizable()
                .scaledToFit()
                .frame(width: t.sizeIconSm, height: t.sizeIconSm)
                .foregroundStyle(t.colorIconSecondary)
                .accessibilityHidden(true)
                Text(labels.forwarded)
            }
            .werewolfFont(.sans, size: t.fontSizeXs, weight: .regular)
            .foregroundStyle(t.colorTextTertiary)
        }
        let shape = WerewolfRoundedRectangle(cornerRadius: bubbleBorderRadius ?? 0, theme: t)
        content
        .werewolfFont(.sans, size: t.fontSizeSm, weight: .regular)
        .foregroundStyle(bubbleColor)
        .applying(bubblePaddingInline) { $0.padding(.horizontal, $1) }
        .applying(bubblePaddingBlock) { $0.padding(.vertical, $1) }
        .background(shape.fill(bubbleBackgroundColor ?? .clear))
        .overlay(shape.strokeBorder(bubbleBorderColor ?? .clear, lineWidth: bubbleBorderWidth ?? 0))
    }

    @ViewBuilder private var reactionsView: some View {
        if !reactions.isEmpty {
            WerewolfFlowLayout(spacing: t.spacingXs) {
                ForEach(Array(reactions.enumerated()), id: \.offset) { _, reaction in
                    reactionChip(reaction)
                }
            }
        }
    }

    @ViewBuilder private func reactionChip(_ reaction: WerewolfMessageReaction) -> some View {
        let shape = WerewolfRoundedRectangle(cornerRadius: t.radiusFull, theme: t)
        let labelView = Text("\(reaction.emoji) \(reaction.count)")
        .werewolfFont(.sans, size: t.fontSizeXs, weight: WerewolfFonts.weight(forToken: t.fontWeightMedium))
        .monospacedDigit()
        .foregroundStyle(reaction.reacted ? t.colorTextOnMuted : t.colorTextSecondary)
        .padding(.horizontal, t.spacingSm)
        .werewolfDynamicVerticalPadding()
        .frame(minHeight: t.sizeInlineMd)
        .background(shape.fill(reaction.reacted ? t.colorAccentMuted : t.colorBackgroundSurface))
        .overlay(shape.strokeBorder(reaction.reacted ? Color.clear : t.colorBorder, lineWidth: t.borderWidth))
        if let onReactionToggle {
            Button(action: { onReactionToggle(reaction.emoji) }) {
                labelView
            }
            .buttonStyle(WerewolfMessageReactionButtonStyle(shape: shape))
            .accessibilityLabel("\(reaction.emoji) \(reaction.count)")
            .accessibilityAddTraits(reaction.reacted ? [.isButton, .isSelected] : [.isButton])
        }
        else {
            labelView
        }
    }

    @ViewBuilder private var footerView: some View {
        if hasFooter {
            HStack(spacing: t.spacingSm) {
                HStack(spacing: t.spacingSm) {
                    if let time {
                        time
                    }
                    if edited {
                        Text(labels.edited)
                    }
                    if pinned {
                        werewolfIcons.pin
                        .resizable()
                        .scaledToFit()
                        .frame(width: t.sizeIconSm, height: t.sizeIconSm)
                        .foregroundStyle(t.colorIconSecondary)
                        .accessibilityLabel(labels.pinned)
                    }
                    if let status {
                        HStack(spacing: t.spacing2xs) {
                            statusIcon(status)
                            .resizable()
                            .scaledToFit()
                            .frame(width: t.sizeIconSm, height: t.sizeIconSm)
                            .foregroundStyle(statusIconColor(status))
                            .accessibilityHidden(true)
                            if status == .failed {
                                Text(labels.failed).foregroundStyle(t.colorTextDanger)
                            }
                        }
                        .accessibilityElement(children: .ignore)
                        .accessibilityLabel(statusLabel(status))
                    }
                }
                .werewolfFont(.sans, size: t.fontSizeXs, weight: .regular)
                .foregroundStyle(t.colorTextTertiary)
                .accessibilityElement(children: .combine)
                if status == .failed, let onRetry {
                    Button(action: onRetry) {
                        Text(labels.retry)
                        .underline()
                        .werewolfFont(.sans, size: t.fontSizeXs, weight: WerewolfFonts.weight(forToken: t.fontWeightMedium))
                        .foregroundStyle(t.colorTextPrimary)
                        .werewolfHitArea()
                    }
                    .buttonStyle(.plain)
                }
            }
        }
    }

    private func statusIcon(_ status: WerewolfMessageBubbleStatus) -> Image {
        switch status {
        case .sending: return werewolfIcons.clock
        case .sent: return werewolfIcons.check
        case .delivered: return werewolfIcons.checkDouble
        case .read: return werewolfIcons.checkDouble
        case .failed: return werewolfIcons.alertCircle
        }
    }

    private func statusIconColor(_ status: WerewolfMessageBubbleStatus) -> Color {
        switch status {
        case .read: return t.colorIconAccent
        case .failed: return t.colorTextDanger
        default: return t.colorIconSecondary
        }
    }

    private func statusLabel(_ status: WerewolfMessageBubbleStatus) -> String {
        switch status {
        case .sending: return labels.sending
        case .sent: return labels.sent
        case .delivered: return labels.delivered
        case .read: return labels.read
        case .failed: return labels.failed
        }
    }

    private var bubbleBackgroundColor: Color? {
        // werewolf:property=bubble.background-color
        switch variant {
        // werewolf:variant=default
        case .`default`:
            return t.colorBackgroundSurface
        // werewolf:variant=accent
        case .accent:
            return t.colorAccent
        // werewolf:variant=plain
        case .plain:
            return nil
        }
    }

    private var bubbleBorderColor: Color? {
        // werewolf:property=bubble.border-color
        switch variant {
        // werewolf:variant=default
        case .`default`:
            return t.colorBorder
        // werewolf:variant=accent
        case .accent:
            return nil
        // werewolf:variant=plain
        case .plain:
            return nil
        }
    }

    private var bubbleBorderRadius: CGFloat? {
        // werewolf:property=bubble.border-radius
        switch variant {
        // werewolf:variant=default
        case .`default`:
            return t.radiusContainer
        // werewolf:variant=accent
        case .accent:
            return t.radiusContainer
        // werewolf:variant=plain
        case .plain:
            return nil
        }
    }

    private var bubbleBorderWidth: CGFloat? {
        // werewolf:property=bubble.border-width
        switch variant {
        // werewolf:variant=default
        case .`default`:
            return t.borderWidth
        // werewolf:variant=accent
        case .accent:
            return nil
        // werewolf:variant=plain
        case .plain:
            return nil
        }
    }

    private var bubbleColor: Color {
        // werewolf:property=bubble.color
        switch variant {
        // werewolf:variant=default
        case .`default`:
            return t.colorTextPrimary
        // werewolf:variant=accent
        case .accent:
            return t.colorTextOnAccent
        // werewolf:variant=plain
        case .plain:
            return t.colorTextPrimary
        }
    }

    private var bubblePaddingBlock: CGFloat? {
        // werewolf:property=bubble.padding-block
        switch variant {
        // werewolf:variant=default
        case .`default`:
            return t.spacingSm
        // werewolf:variant=accent
        case .accent:
            return t.spacingSm
        // werewolf:variant=plain
        case .plain:
            return nil
        }
    }

    private var bubblePaddingInline: CGFloat? {
        // werewolf:property=bubble.padding-inline
        switch variant {
        // werewolf:variant=default
        case .`default`:
            return t.spacingMd
        // werewolf:variant=accent
        case .accent:
            return t.spacingMd
        // werewolf:variant=plain
        case .plain:
            return nil
        }
    }

}

private struct WerewolfMessageReactionButtonStyle: ButtonStyle {
    @Environment(\.werewolfTheme) private var t
    @State private var isHovered = false
    @FocusState private var isFocused: Bool
    let shape: WerewolfRoundedRectangle

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
        .werewolfOverlay(t.colorOverlayHover, in: shape, active: isHovered)
        .werewolfOverlay(t.colorOverlayPressed, in: shape, active: configuration.isPressed)
        .werewolfPressScale(configuration.isPressed)
        .werewolfFocusRing(isFocused, in: shape)
        .werewolfHitArea()
        .contentShape(Rectangle())
        .onHover { isHovered = $0 }
        .focused($isFocused)
    }
}

private extension View {
    @ViewBuilder
    func applying<Value, Result: View>(_ value: Value?, _ transform: (Self, Value) -> Result) -> some View {
        if let value {
            transform(self, value)
        } else {
            self
        }
    }
}
