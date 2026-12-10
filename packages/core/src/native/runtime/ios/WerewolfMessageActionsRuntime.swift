// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public enum WerewolfMessageActionsDefaults {
    public static let quickReactions: [String] = ["👍", "❤️", "😂", "😮", "😢", "🙏"]
}

public struct WerewolfMessageActionsLabels: Hashable, Sendable {
    public var toolbar: String
    public var react: String
    public var reply: String
    public var forward: String
    public var pin: String
    public var select: String
    public var moreReactions: String
    public var quickReactions: String
    public var emojiPicker: WerewolfEmojiPickerLabels

    public init(
        toolbar: String = WerewolfStrings.default.messageActions,
        react: String = WerewolfStrings.default.react,
        reply: String = WerewolfStrings.default.reply,
        forward: String = WerewolfStrings.default.forward,
        pin: String = WerewolfStrings.default.pin,
        select: String = WerewolfStrings.default.select,
        moreReactions: String = WerewolfStrings.default.moreReactions,
        quickReactions: String = WerewolfStrings.default.quickReactions,
        emojiPicker: WerewolfEmojiPickerLabels = WerewolfEmojiPickerLabels()
    ) {
        self.toolbar = toolbar
        self.react = react
        self.reply = reply
        self.forward = forward
        self.pin = pin
        self.select = select
        self.moreReactions = moreReactions
        self.quickReactions = quickReactions
        self.emojiPicker = emojiPicker
    }

    public init(strings: WerewolfStrings) {
        self.init(
            toolbar: strings.messageActions,
            react: strings.react,
            reply: strings.reply,
            forward: strings.forward,
            pin: strings.pin,
            select: strings.select,
            moreReactions: strings.moreReactions,
            quickReactions: strings.quickReactions,
            emojiPicker: WerewolfEmojiPickerLabels(strings: strings)
        )
    }
}

struct WerewolfMessageActionsStyle {
    var rootFontFamily: String
    var rootGap: CGFloat
    var rootRadius: CGFloat
    var rootBackgroundColor: Color
    var rootPadding: CGFloat
    var rootShadow: [WerewolfShadowLayer]
    var rootRingColor: Color
    var reactionRadius: CGFloat
    var reactionFontSize: CGFloat
    var reactionHoverOverlay: Color
    var reactionPressedOverlay: Color
    var reactionScalePressed: CGFloat
    var reactionTransitionDuration: Double
    var reactionTransitionEasing: WerewolfEasing
    var focusRingColor: Color
    var focusRingWidth: CGFloat
    var focusRingOffset: CGFloat
}

private let messageActionsEmojiNames: [String: String] = Dictionary(
    WerewolfEmojiData.categories.flatMap(\.emojis).map { ($0.emoji, $0.name) },
    uniquingKeysWith: { first, _ in first }
)

private struct WerewolfMessageActionsAccessibility: ViewModifier {
    let reactLabel: String
    let canReact: Bool
    let onOpenPicker: () -> Void
    let sections: [WerewolfMenuSection]
    let disabled: Bool

    func body(content: Content) -> some View {
        if disabled {
            return AnyView(content)
        }
        var view = AnyView(content)
        if canReact {
            view = AnyView(view.accessibilityAction(named: Text(reactLabel)) { onOpenPicker() })
        }
        let enabledItems = sections.flatMap(\.items).filter { !$0.disabled }
        return enabledItems.reduce(view) { current, item in
            AnyView(current.accessibilityAction(named: Text(item.label)) { item.action() })
        }
    }
}

struct WerewolfMessageActionsView<Content: View, PickerSheet: View>: View {
    @Environment(\.werewolfIcons) private var icons
    @Environment(\.isEnabled) private var isEnabled
    @State private var pickerOpen = false

    let onReact: ((String) -> Void)?
    let quickReactions: [String]
    let frequentEmoji: [String]?
    let onReply: (() -> Void)?
    let onForward: (() -> Void)?
    let pinned: Bool
    let onPinnedChange: ((Bool) -> Void)?
    let onSelect: (() -> Void)?
    let sections: [WerewolfMenuSection]
    let disabled: Bool
    let labels: WerewolfMessageActionsLabels
    let style: WerewolfMessageActionsStyle
    let pickerSheet: (Binding<Bool>, @escaping (String) -> Void) -> PickerSheet
    let content: Content

    private var isDisabled: Bool { disabled || !isEnabled }

    private var builtInItems: [WerewolfMenuItem] {
        var items: [WerewolfMenuItem] = []
        if let onReply {
            items.append(WerewolfMenuItem(
                id: "reply",
                label: labels.reply,
                leadingIcon: { Image(systemName: "arrowshape.turn.up.left") },
                action: onReply
            ))
        }
        if let onForward {
            items.append(WerewolfMenuItem(
                id: "forward",
                label: labels.forward,
                leadingIcon: { Image(systemName: "arrowshape.turn.up.right") },
                action: onForward
            ))
        }
        if let onPinnedChange {
            items.append(WerewolfMenuItem(
                id: "pin",
                label: labels.pin,
                leadingIcon: { Image(systemName: pinned ? "pin.fill" : "pin") },
                action: { onPinnedChange(!pinned) }
            ))
        }
        if let onSelect {
            items.append(WerewolfMenuItem(
                id: "select",
                label: labels.select,
                leadingIcon: { Image(systemName: "checkmark.circle") },
                action: onSelect
            ))
        }
        return items
    }

    private var allSections: [WerewolfMenuSection] {
        var result: [WerewolfMenuSection] = []
        if !builtInItems.isEmpty {
            result.append(WerewolfMenuSection(items: builtInItems))
        }
        result.append(contentsOf: sections)
        return result
    }

    private func emojiMenuLabel(_ emoji: String) -> String {
        if let name = messageActionsEmojiNames[emoji] {
            return "\(emoji) \(name)"
        }
        return emoji
    }

    @ViewBuilder
    private var triggerView: some View {
        let accessible = content.modifier(
            WerewolfMessageActionsAccessibility(
                reactLabel: labels.react,
                canReact: onReact != nil,
                onOpenPicker: { pickerOpen = true },
                sections: allSections,
                disabled: isDisabled
            )
        )
        if isDisabled || (onReact == nil && allSections.isEmpty) {
            accessible
        } else {
            accessible.contextMenu {
                if let onReact {
                    Menu {
                        ForEach(quickReactions, id: \.self) { emoji in
                            Button {
                                onReact(emoji)
                            } label: {
                                Text(emojiMenuLabel(emoji))
                            }
                        }
                        Divider()
                        Button {
                            pickerOpen = true
                        } label: {
                            Label {
                                Text(labels.moreReactions)
                            } icon: {
                                icons.plus
                            }
                        }
                    } label: {
                        Label(labels.react, systemImage: "face.smiling")
                    }
                }
                WerewolfMenuItemsView(sections: allSections)
            }
        }
    }

    var body: some View {
        triggerView
            .background {
                if let onReact {
                    pickerSheet($pickerOpen) { emoji in
                        onReact(emoji)
                        pickerOpen = false
                    }
                }
            }
    }
}
