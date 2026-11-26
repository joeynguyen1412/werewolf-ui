// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public struct WerewolfTypingDots: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var pulsing = false
    private let motion = WerewolfMotion()
    private let spacing: CGFloat?

    public init(spacing: CGFloat? = nil) {
        self.spacing = spacing
    }

    public var body: some View {
        HStack(spacing: spacing ?? theme.spacing2xs) {
            ForEach(0..<3, id: \.self) { index in
                Circle()
                    .fill(.foreground)
                    .frame(width: theme.spacingXs, height: theme.spacingXs)
                    .opacity(motion.reduced ? 1.0 : (pulsing ? 0.35 : 1.0))
                    .animation(
                        motion.reduced
                            ? nil
                            : .easeInOut(duration: theme.durationLoop / 2)
                                .repeatForever(autoreverses: true)
                                .delay(theme.durationLoop * Double(index) * 0.15),
                        value: pulsing
                    )
            }
        }
        .onAppear { pulsing = true }
        .accessibilityHidden(true)
    }
}

public func werewolfUnreadBadgeText(_ count: Int) -> String {
    count > 99 ? "99+" : "\(count)"
}

public struct WerewolfUnreadDot: View {
    @Environment(\.werewolfTheme) private var theme
    private let color: Color

    public init(color: Color) {
        self.color = color
    }

    public var body: some View {
        Circle()
            .fill(color)
            .frame(width: theme.spacingSm, height: theme.spacingSm)
            .accessibilityHidden(true)
    }
}

public struct WerewolfConversationTrailing<Content: View>: View {
    @Environment(\.werewolfTheme) private var theme
    private let content: Content

    public init(@ViewBuilder content: () -> Content) {
        self.content = content()
    }

    public var body: some View {
        VStack(alignment: .trailing, spacing: theme.spacing2xs) {
            content
        }
    }
}

public struct WerewolfMessageListLabels {
    public var jumpToLatest: String
    public var typing: ([String]) -> String

    public init(
        jumpToLatest: String = "Jump to latest",
        typing: @escaping ([String]) -> String = WerewolfMessageListLabels.defaultTyping
    ) {
        self.jumpToLatest = jumpToLatest
        self.typing = typing
    }

    public static func defaultTyping(_ names: [String]) -> String {
        switch names.count {
        case 0: return "Typing"
        case 1: return "\(names[0]) is typing"
        case 2: return "\(names[0]) and \(names[1]) are typing"
        case 3: return "\(names[0]), \(names[1]) and \(names[2]) are typing"
        default: return "\(names[0]), \(names[1]) and \(names.count - 2) others are typing"
        }
    }
}

public struct WerewolfMessageListTypingUser {
    public let name: String
    public let avatar: AnyView?

    public init(name: String, avatar: AnyView? = nil) {
        self.name = name
        self.avatar = avatar
    }
}

private struct WerewolfMessageScrollBottomKey: PreferenceKey {
    static var defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) {
        value = nextValue()
    }
}

public struct WerewolfMessageScroll<Content: View, JumpButton: View>: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var viewportHeight: CGFloat = 0
    @State private var isAtEnd = true
    @State private var away = false
    private let motion = WerewolfMotion()
    private let label: String
    private let stickToBottom: Bool
    private let contentGap: CGFloat
    private let contentPadding: CGFloat
    private let viewportCornerRadius: CGFloat
    private let jumpPadding: CGFloat
    private let jumpDuration: Double
    private let jumpEasing: WerewolfEasing
    private let content: Content
    private let jumpButton: (@escaping () -> Void) -> JumpButton

    public init(
        label: String,
        stickToBottom: Bool = true,
        contentGap: CGFloat,
        contentPadding: CGFloat,
        viewportCornerRadius: CGFloat,
        jumpPadding: CGFloat,
        jumpDuration: Double,
        jumpEasing: WerewolfEasing,
        @ViewBuilder content: () -> Content,
        @ViewBuilder jumpButton: @escaping (@escaping () -> Void) -> JumpButton
    ) {
        self.label = label
        self.stickToBottom = stickToBottom
        self.contentGap = contentGap
        self.contentPadding = contentPadding
        self.viewportCornerRadius = viewportCornerRadius
        self.jumpPadding = jumpPadding
        self.jumpDuration = jumpDuration
        self.jumpEasing = jumpEasing
        self.content = content()
        self.jumpButton = jumpButton
    }

    public var body: some View {
        ScrollViewReader { proxy in
            ZStack(alignment: .bottom) {
                ScrollView(.vertical) {
                    VStack(alignment: .leading, spacing: contentGap) {
                        content
                        Color.clear
                            .frame(height: 0)
                            .id("werewolf-message-list-end")
                            .background(
                                GeometryReader { geo in
                                    Color.clear.preference(
                                        key: WerewolfMessageScrollBottomKey.self,
                                        value: geo.frame(in: .named("werewolf-message-scroll")).maxY
                                    )
                                }
                            )
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(contentPadding)
                }
                .coordinateSpace(name: "werewolf-message-scroll")
                .background(
                    GeometryReader { geo in
                        Color.clear
                            .onAppear { viewportHeight = geo.size.height }
                            .onChange(of: geo.size.height) { height in
                                viewportHeight = height
                            }
                    }
                )
                .clipShape(RoundedRectangle(cornerRadius: viewportCornerRadius))
                .onPreferenceChange(WerewolfMessageScrollBottomKey.self) { bottomMaxY in
                    guard viewportHeight > 0 else { return }
                    let threshold = theme.sizeElementMd
                    let atEndNow = bottomMaxY - viewportHeight <= threshold
                    if stickToBottom && isAtEnd && !atEndNow {
                        proxy.scrollTo("werewolf-message-list-end", anchor: .bottom)
                        return
                    }
                    isAtEnd = atEndNow
                    away = !atEndNow
                }
                .onAppear {
                    proxy.scrollTo("werewolf-message-list-end", anchor: .bottom)
                }

                jumpButton {
                    isAtEnd = true
                    away = false
                    withAnimation(motion.animation(jumpEasing, duration: jumpDuration)) {
                        proxy.scrollTo("werewolf-message-list-end", anchor: .bottom)
                    }
                }
                .padding(.bottom, jumpPadding)
                .opacity(away ? 1 : 0)
                .allowsHitTesting(away)
                .accessibilityHidden(!away)
                .animation(motion.animation(jumpEasing, duration: jumpDuration), value: away)
            }
            .accessibilityElement(children: .contain)
            .accessibilityLabel(label)
        }
    }
}
