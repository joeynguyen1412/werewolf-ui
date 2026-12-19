import SwiftUI
import WerewolfNative
import XCTest

extension WerewolfComponentSnapshotTests {
    func testAlertDialog() {
        assertWerewolfSnapshot(fixedHeight: 460, inWindow: true, settleDuration: 0.7) {
            AutoPresentedHost { presented in
                VStack(alignment: .leading, spacing: 12) {
                    WerewolfButton(variant: .destructiveSoft, action: {}) { Text("Delete project") }
                    WerewolfAlertDialog(
                        isPresented: presented,
                        title: "Delete project?",
                        description: "This removes the project and all its files. You can't undo it.",
                        size: .md
                    ) {
                        WerewolfButton(fullWidth: true, variant: .destructive, action: {}) { Text("Delete project") }
                    } cancel: {
                        WerewolfButton(fullWidth: true, variant: .secondary, action: {}) { Text("Cancel") }
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            }
        }
    }

    func testBottomNav() {
        assertWerewolfSnapshot {
            WerewolfBottomNav(label: "Main", selectedValue: "home", onSelect: { _ in }) {
                WerewolfBottomNavItem(destination: "home", icon: AnyView(Image(systemName: "house")), activeIcon: AnyView(Image(systemName: "house.fill")), label: "Home")
                WerewolfBottomNavItem(destination: "search", icon: AnyView(Image(systemName: "magnifyingglass")), activeIcon: AnyView(Image(systemName: "magnifyingglass")), label: "Search", dot: true)
                WerewolfBottomNavItem(destination: "inbox", icon: AnyView(Image(systemName: "envelope")), activeIcon: AnyView(Image(systemName: "envelope.fill")), label: "Inbox", count: 3)
            }
        }
    }

    func testComposer() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 12) {
                WerewolfComposer(
                    label: "Message",
                    value: "",
                    onValueChange: { _ in },
                    onSubmit: { _ in },
                    placeholder: "Write a message",
                    actions: AnyView(
                        WerewolfButton(iconOnly: true, accessibilityLabel: "Attach", size: .sm, variant: .ghost, action: {}) {
                            Image(systemName: "plus")
                        }
                    ),
                    replyTo: WerewolfComposerReply(author: "Linh Tran", text: "See you at 3?"),
                    onCancelReply: {}
                )
                WerewolfComposer(
                    label: "Message",
                    placeholder: "Ask anything",
                    pending: true,
                    onStop: {}
                )
            }
        }
    }

    func testContextMenu() {
        let sections: [WerewolfMenuSection] = [
            WerewolfMenuSection(title: "File", items: [
                WerewolfMenuItem(id: "rename", label: "Rename", leadingIcon: { Image(systemName: "pencil") }, action: {}),
                WerewolfMenuItem(id: "duplicate", label: "Duplicate", disabled: true, action: {}),
            ]),
            WerewolfMenuSection(items: [
                WerewolfMenuItem(id: "delete", label: "Delete", destructive: true, leadingIcon: { Image(systemName: "trash") }, action: {}),
            ]),
        ]
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfContextMenu(sections: sections) {
                    WerewolfCard {
                        Text("report.pdf")
                    }
                }
                WerewolfContextMenu(sections: sections, disabled: true) {
                    WerewolfCard {
                        Text("locked.pdf")
                    }
                }
            }
        }
    }

    func testConversationList() {
        assertWerewolfSnapshot {
            WerewolfConversationList(label: "Conversations") {
                WerewolfConversationListItem(
                    active: true,
                    avatar: AnyView(WerewolfAvatar(alt: "", color: .blue, size: .lg) { Text("LT") }),
                    preview: AnyView(Text("Got it, thanks!")),
                    time: AnyView(Text("10:44")),
                    action: {}
                ) { Text("Linh Tran") }
                WerewolfConversationListItem(
                    avatar: AnyView(WerewolfAvatar(alt: "", color: .purple, size: .lg) { Text("DT") }),
                    time: AnyView(Text("09:12")),
                    typing: true,
                    typingLabel: "Minh is typing",
                    unread: 3,
                    action: {}
                ) { Text("Design team") }
                WerewolfConversationListItem(
                    preview: AnyView(Text("Here is a shorter version.")),
                    time: AnyView(Text("Yesterday")),
                    unreadDot: true,
                    action: {}
                ) { Text("Onboarding email draft") }
            }
        }
    }

    func testDialog() {
        assertWerewolfSnapshot(fixedHeight: 460, inWindow: true, settleDuration: 0.7) {
            AutoPresentedHost { presented in
                VStack(alignment: .leading, spacing: 12) {
                    WerewolfButton(variant: .secondary, action: {}) { Text("Rename project") }
                    WerewolfDialog(
                        isPresented: presented,
                        title: "Rename project",
                        description: "Pick a name your team will recognize.",
                        footer: AnyView(
                            WerewolfButtonGroup(attached: false, fullWidth: true, orientation: .vertical) {
                                WerewolfButton(fullWidth: true, variant: .solid, action: {}) { Text("Save") }
                                WerewolfButton(fullWidth: true, variant: .secondary, action: {}) { Text("Cancel") }
                            }
                        )
                    )
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            }
        }
    }

    func testDropdownMenu() {
        assertWerewolfSnapshot {
            WerewolfDropdownMenu(sections: [
                WerewolfMenuSection(title: "Project", items: [
                    WerewolfMenuItem(id: "rename", label: "Rename", leadingIcon: { Image(systemName: "pencil") }) {},
                    WerewolfMenuItem(id: "move", label: "Move", disabled: true) {},
                ]),
                WerewolfMenuSection(items: [
                    WerewolfMenuItem(id: "delete", label: "Delete project", destructive: true, leadingIcon: { Image(systemName: "trash") }) {},
                ]),
            ]) {
                WerewolfButton(variant: .secondary, action: {}) {
                    Text("Options")
                }
            }
        }
    }

    func testEmojiPicker() {
        assertWerewolfSnapshot {
            WerewolfEmojiPicker(
                onEmojiSelect: { _ in },
                frequent: ["👍", "❤️", "😂", "🎉", "🙏", "🔥"]
            )
            .frame(height: 280)
        }
    }

    func testMessageActions() {
        assertWerewolfSnapshot {
            WerewolfMessageActions(
                onReact: { _ in },
                onReply: {},
                onForward: {},
                pinned: false,
                onPinnedChange: { _ in },
                onSelect: {},
                sections: [
                    WerewolfMenuSection(items: [
                        WerewolfMenuItem(id: "copy", label: "Copy text", action: {}),
                        WerewolfMenuItem(id: "delete", label: "Delete", destructive: true, action: {}),
                    ]),
                ]
            ) {
                WerewolfMessageBubble(side: .start, time: AnyView(Text("10:24"))) {
                    Text("Long press or use VoiceOver actions.")
                }
            }
        }
    }

    func testMessageBubble() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfMessageBubble(
                    variant: .default,
                    author: AnyView(Text("Linh Tran")),
                    avatar: AnyView(WerewolfAvatar(alt: "", color: .blue) { Text("LT") }),
                    time: AnyView(Text("10:41")),
                    forwarded: true,
                    reactions: [WerewolfMessageReaction(emoji: "👍", count: 2, reacted: true)],
                    onReactionToggle: { _ in }
                ) {
                    Text("Can you send the brief before the call?")
                }
                WerewolfMessageBubble(
                    side: .end,
                    variant: .accent,
                    time: AnyView(Text("10:42")),
                    status: .read,
                    edited: true,
                    pinned: true
                ) {
                    Text("Sure, sending it now.")
                }
                WerewolfMessageBubble(
                    side: .end,
                    variant: .accent,
                    time: AnyView(Text("10:43")),
                    status: .failed,
                    onRetry: {}
                ) {
                    Text("See you at 3.")
                }
            }
        }
    }

    func testMessageList() {
        assertWerewolfSnapshot {
            WerewolfMessageList(
                label: "Messages with Linh",
                typing: true,
                typingUsers: [
                    WerewolfMessageListTypingUser(
                        name: "Linh",
                        avatar: AnyView(WerewolfAvatar(alt: "", color: .blue, size: .sm) { Text("LT") })
                    ),
                ]
            ) {
                WerewolfSeparator(label: AnyView(Text("Today")))
                WerewolfMessageBubble(
                    author: AnyView(Text("Linh Tran")),
                    avatar: AnyView(WerewolfAvatar(alt: "", color: .blue) { Text("LT") }),
                    time: AnyView(Text("10:41"))
                ) {
                    Text("Can you send the brief before the call?")
                }
                WerewolfMessageBubble(
                    side: .end,
                    variant: .accent,
                    time: AnyView(Text("10:42")),
                    status: .read
                ) {
                    Text("Sure, sending it now.")
                }
            }
            .frame(height: 280)
        }
    }

    func testPopover() {
        assertWerewolfSnapshot {
            HStack(spacing: 10) {
                WerewolfPopover(
                    isPresented: .constant(false),
                    trigger: {
                        WerewolfButton(variant: .secondary, action: {}) { Text("Share") }
                    }
                ) {
                    Text("Share this project")
                }
                WerewolfPopover(
                    isPresented: .constant(false),
                    align: .end,
                    modal: true,
                    side: .top,
                    trigger: {
                        WerewolfButton(variant: .secondary, action: {}) { Text("Filters") }
                    }
                ) {
                    Text("Filter projects")
                }
            }
        }
    }

    func testSheet() {
        assertWerewolfSnapshot(fixedHeight: 600, inWindow: true, settleDuration: 0.7) {
            AutoPresentedHost { presented in
                VStack(alignment: .leading, spacing: 10) {
                    HStack(spacing: 8) {
                        WerewolfButton(variant: .secondary, action: {}) { Text("Small") }
                        WerewolfButton(variant: .secondary, action: {}) { Text("Medium") }
                        WerewolfButton(variant: .secondary, action: {}) { Text("Large") }
                    }
                    WerewolfSheet(
                        isPresented: presented,
                        title: "Edit project",
                        description: AnyView(Text("Changes are visible to everyone on your team.")),
                        footer: AnyView(WerewolfButton(fullWidth: true, action: {}) { Text("Save") }),
                        size: .md
                    ) {
                        WerewolfInput(value: "Werewolf", onValueChange: { _ in })
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            }
        }
    }

    func testTooltip() {
        assertWerewolfSnapshot(fixedHeight: 220, inWindow: true, settleDuration: 0.35) {
            VStack {
                Spacer()
                WerewolfTooltip("Copy link", side: .top, isPresented: .constant(true)) {
                    WerewolfButton(variant: .secondary, action: {}) {
                        Text("Copy link")
                    }
                }
                Spacer()
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
    }
}

private struct AutoPresentedHost<Content: View>: View {
    @State private var isPresented = false
    let content: (Binding<Bool>) -> Content

    init(@ViewBuilder content: @escaping (Binding<Bool>) -> Content) {
        self.content = content
    }

    var body: some View {
        content($isPresented)
            .onAppear {
                DispatchQueue.main.async {
                    isPresented = true
                }
            }
    }
}
