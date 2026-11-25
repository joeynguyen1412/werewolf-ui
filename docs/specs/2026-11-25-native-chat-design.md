# Native chat suite (MessageBubble, ConversationList, MessageList, Composer, MessageActions, AttachmentPreview, EmojiPicker): addendum

Date: 2026-11-25. Status: draft addendum with open questions for Joey. Nothing here is built; this PR changes docs only. Checked against `origin/main` at `f06fa94d`. Supersedes and updates [docs/specs/2026-11-19-native-chat-design.md](2026-11-19-native-chat-design.md) now that `Chart`, `Table`, `Image`, `List`, `AvatarStack`, `Progress`, `Spinner`, `Textarea`, `Button` and Wave C overlays (`ContextMenu`, `Popover`, `DropdownMenu`, `Tooltip`) have shipped on `origin/main`.

## Why now

All seven web chat components (`message-bubble`, `conversation-list`, `message-list`, `composer`, `message-actions`, `attachment-preview`, `emoji-picker`) have draft specs and web implementations, and all of their native prerequisites (`List`, `AvatarStack`, `Image`, `Progress`, `Spinner`, `Textarea`, `Button`, `Sheet`, `ContextMenu`) are now stable on `origin/main`. Locking the build order, vocabulary deltas, runtime boundaries, iOS/Android platform constraints, and v1 deferrals up front prevents each component PR from inventing ad-hoc glyphs, scroll helpers, or overlay patterns.

## Scope

In: dependency order and v1 native architecture for all seven chat components; vocabulary and glyph additions (`check-double`, `maxRows` on multiline `field`); handwritten runtime boundaries (`WerewolfMessageScroll`, `WerewolfTypingDots`); `AttachmentPreview` app-owned `thumbnail` slot (matching `WerewolfImage`); exact deferrals per component for v1; open questions for Joey.

Out: any generator or runtime implementation; voice note recording/playback; multi-message `Shift+click` range selection; full 536-emoji `EmojiPicker` grid in v1. Decisions already made in `2026-11-08-native-codegen-design.md`, `2026-11-16-native-overlays-design.md`, `2026-11-16-native-list-design.md`, and `2026-11-19-native-anchored-overlays-design.md` are not reopened.

## What is true today on `origin/main` (`f06fa94d`)

- Shipped native components: `Avatar`, `AvatarStack`, `Badge`, `Button`, `Card`, `Checkbox`, `ContextMenu`, `DropdownMenu`, `Image`, `Input`, `List`, `ListItem`, `Popover`, `Progress`, `Sheet`, `Skeleton`, `Spinner`, `Textarea`, `Tooltip`.
- `components/spec.schema.json` currently has 14 glyphs: `check`, `minus`, `plus`, `x`, `chevron-end`, `chevron-down`, `chevron-up`, `arrow-up`, `arrow-down`, `alert-triangle`, `circle-dashed`, `copy`, `calendar`, `clock`. It has **no** `check-double` (and no `pin` or `arrow-forward` / `alert-circle`).
- `components/spec.schema.json` already has `behavior.pulse` (`{ part, duration }`, used by `Skeleton` for uniform opacity pulsing over `duration-loop`), `kind: "field"` with `multiline: true` (used by `Textarea` with `rows`, not `maxRows`), and `behavior.present` with `layer: "menu"` (used by `ContextMenu`).
- `WerewolfImage` (`components/image.spec.json`) established the native pattern for media: generated code never fetches URLs; the app supplies an `image` (or `thumbnail`) slot view.
- `WerewolfContextMenu` uses SwiftUI's system `.contextMenu` on iOS and `WerewolfLayer.Menu` on Android, and registers every non-disabled item as a named accessibility custom action on the trigger. Note that iOS `.contextMenu` only hosts standard SwiftUI `Button` / `Menu` / `Divider` items and cannot render a custom horizontal emoji strip inline.
- `DESIGN.md` 9.9 already exports `size-inline-sm` (20pt, `ConversationList` unread pill) and `size-inline-md` (24pt, `MessageBubble` reaction chip) to Swift and Kotlin.

## Decisions and architecture

### 1. Scope and build order

1. **Vocabulary and runtime foundation** (`check-double` glyph, `maxRows` support for multiline `field`, `WerewolfChatRuntime.swift/.kt` for `WerewolfMessageScroll` and `WerewolfTypingDots`).
2. **`MessageBubble` (`message-bubble`)** and **`AttachmentPreview` (`attachment-preview`)**: leaf display surfaces with zero overlay dependencies.
3. **`ConversationList` (`conversation-list`)**: composes `WerewolfList` + `WerewolfListItem` + `Avatar` / `GroupAvatar`.
4. **`MessageList` (`message-list`)**: `WerewolfMessageScroll` container + `WerewolfTypingDots` + `Jump to latest` secondary icon `Button`.
5. **`Composer` (`composer`)**: raised `Textarea`-styled container with `replyTo` bar, wrapping `attachments` slot, growing multiline `field` (`1...maxRows`), `actions` slot, and `send` / `stop` `Button`.
6. **`MessageActions` (`message-actions`)**: touch-first adaptation of the web hover toolbar using `ContextMenu` (long press + VoiceOver/TalkBack custom actions) plus quick reactions (see Open Question 3).
7. **`EmojiPicker` (`emoji-picker`)**: **deferred to v2** on native; v1 relies on `quickReactions` in `MessageActions` and the OS system emoji keyboard (see Open Question 6).

### 2. Vocabulary and glyph needs

- **`check-double` glyph (new):** Added to `components/spec.schema.json` `glyph` enum and `WerewolfIcons.swift` / `WerewolfIcons.kt` for `MessageBubble` `delivered` (`color-icon-secondary`) and `read` (`color-icon-accent`) status ticks. `sending` uses `clock` (or `Spinner` `sm`), `sent` uses `check`, and `failed` uses `alert-triangle` (or text-only `labels.failed` in `color-text-danger` + `Retry` button).
- **Typing dots (`pulse` reuse vs runtime helper):** `behavior.pulse` in `spec.schema.json` drives uniform single-part opacity pulsing (as in `Skeleton`). `MessageList` and `ConversationList` both show three staggered dots (`0`, `0.15 * duration-loop`, `0.30 * duration-loop`) that hold still under `WerewolfMotion.reduced` / `rememberReduceMotion()`. Keeping `WerewolfTypingDots` in `WerewolfChatRuntime` reuses `duration-loop` and the reduce-motion flags without adding stagger parameters to `behavior.pulse`.
- **`stickToBottom` and selection scroll runtime:** `WerewolfMessageScroll` (`WerewolfChatRuntime.swift/.kt`) owns scroll-to-bottom on initial mount, `stickToBottom` auto-following when new messages or streaming `plain` replies arrive while at the bottom edge (within 32pt/dp), pausing immediately when the user scrolls up, showing the floating `Jump to latest` `Button`, and providing `selectionMode` / `selected` / `onSelectedChange` context to child `MessageBubble`s.
- **`Composer` multiline `field` + `maxRows`:** `kind: "field"` with `multiline: true` already emits `TextField(..., axis: .vertical)` (iOS 16+) and `BasicTextField` (Android). Extending `field` emission to read an optional `maxRows` prop (default `8`) maps directly to `.lineLimit(1...maxRows)` on iOS and `maxLines = maxRows` on Android, growing with text up to `maxRows` and then scrolling.
- **`AttachmentPreview` thumbnail slot (like `Image`):** Matching `WerewolfImage`, web `src?: string` is replaced by an app-owned `thumbnail` slot (`when: "thumbnail"`). When omitted, `AttachmentPreview` renders a decorative file-type glyph fallback (`iconFor(type, name)`), `Progress(variant: .bar, size: .sm)` while `progress` is set, `error` in `color-text-danger` with `color-border-danger` when failed, and a trailing `ghost` `sm` remove `Button` (`size-target-min` hit area).

### 3. Exact v1 deferrals per component

| Component | Kept in v1 | Deferred to v2 / web-only |
| --- | --- | --- |
| `MessageBubble` | `side`, `variant` (`default`, `accent`, `plain`), `author`, `avatar`, `time`, `status`, `onRetry`, `edited`, `pinned`, `forwarded`, `grouped`, `labels`, `children` | `reactions`, `onReactionToggle`, `replyTo`, inline `selection` checkbox, `toolbar` hover slot, `actions` footer slot, `dateTime` |
| `AttachmentPreview` | `name`, `type`, `fileSize`, `progress`, `error`, `onRemove`, `formatSize`, `labels`, app-owned `thumbnail` slot, optional `onPress`/`action` | `src` (replaced by `thumbnail` slot), `href` (replaced by `action`/`onClick`) |
| `ConversationList` | `label`, `labels`, `title`, `preview`, `time`, `avatar`, `unread` (count or dot), `typing`, `active`, `action`/`onClick`, List `leadingActions`/`trailingActions` | `href`, `asChild`, `dateTime` |
| `MessageList` | `label`, `typing`, `typingUsers`, `typingLabel`, `typingAvatar`, `typingVariant`, `stickToBottom`, `labels`, `children` | `selectionMode`, `onSelectionModeChange`, `selected`, `defaultSelected`, `onSelectedChange`, `Shift+click` range selection |
| `Composer` | `label`, `placeholder`, `value`, `defaultValue`, `onValueChange`, `onSubmit`, `canSubmit`, `pending`, `onStop`, `disabled`, `maxRows`, `actions`, `attachments`, `replyTo`, `onCancelReply`, `labels` | `name` (web form submission), `submitOnEnter` desktop keybinding (uses soft-keyboard `Send` action), `onTypingChange` / `typingTimeout` (or optional in v1; see Open Question 5) |
| `MessageActions` | `onReact`, `quickReactions`, `onReply`, `onForward`, `pinned`, `onPinnedChange`, `onSelect`, `labels`, `children` (custom items) adapted into `ContextMenu` + VoiceOver/TalkBack custom actions | Hover/focus floating toolbar, `frequentEmoji`, inline `EmojiPicker` popover |
| `EmojiPicker` | None (replaced by `quickReactions` + OS system emoji keyboard) | Full 536-emoji categorized search grid (`emoji-data.ts` codegen) |

## Open questions for Joey

1. **First Pro chat screen and build order:** Confirm the dependency order above (vocabulary + `WerewolfChatRuntime` -> `MessageBubble` + `AttachmentPreview` -> `ConversationList` -> `MessageList` -> `Composer` -> `MessageActions`, with `EmojiPicker` deferred) and which Pro mobile screen is the first target (e.g., AI assistant chat vs team inbox). *Recommendation:* Confirm this order; target AI assistant chat first if `MessageActions` / `ConversationList` can follow right after `Composer`.
2. **`MessageBubble` v1 scope and status/meta glyphs:** Confirm keeping `reactions`, `replyTo`, and inline `selection` deferred to v2, and using `check-double` (new) + `alert-triangle` (existing) for `status`, with text-only badges/labels for `edited`, `pinned`, `forwarded` in v1 (avoiding extra `pin` / `arrow-forward` / `alert-circle` glyphs). *Recommendation:* Keep v1 to static core + `check-double` + `alert-triangle` + text meta labels.
3. **`MessageActions` quick reactions on iOS `.contextMenu`:** On Android, `WerewolfLayer.Menu` can render a horizontal `quickReactions` strip at the top of the menu. On iOS, SwiftUI's system `.contextMenu` only accepts `Button`, `Menu`, and `Divider` and cannot render a custom horizontal emoji row inside the menu. *Recommendation:* Keep `ContextMenu` as the primary trigger (with VoiceOver/TalkBack custom actions), and on iOS render quick reactions either as a compact `"React"` submenu/items inside `.contextMenu` or open a `sm` `Sheet` of quick reactions when `"React"` is tapped.
4. **Typing dots (`WerewolfTypingDots`) vs extending `behavior.pulse`:** Confirm placing the 3-dot staggered typing indicator in `WerewolfChatRuntime` (`WerewolfTypingDots`, reading `duration-loop` and `WerewolfMotion.reduced` / `rememberReduceMotion()`) instead of adding stagger fields to `behavior.pulse` in `spec.schema.json`. *Recommendation:* Keep it in `WerewolfChatRuntime`.
5. **`Composer` `onTypingChange` and `autoFocus` in v1:** Confirm whether `onTypingChange` / `typingTimeout` and `autoFocus` should be included in `Composer` v1 or deferred to v2. *Recommendation:* Include `autoFocus` (simple focus modifier) and defer `onTypingChange` / `typingTimeout` to v2 unless the first Pro screen is a multi-user realtime chat.
6. **`EmojiPicker` on native:** Confirm deferring `EmojiPicker` (536-emoji search grid) to v2 and relying on `quickReactions` + the OS system emoji keyboard in v1. *Recommendation:* Defer `EmojiPicker` to v2.
