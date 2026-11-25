# Native chat suite (MessageBubble, ConversationList, MessageList, Composer, MessageActions, AttachmentPreview, EmojiPicker): addendum

Date: 2026-11-25. Status: Joey answered all six open questions on 2026-11-25 (see [Joey's answers](#joeys-answers-2026-11-25)); implementation follows the order of work and is pending review. Nothing here is built in this commit beyond the `check-double` vocabulary addition. Checked against `origin/main` at `f06fa94d`. Supersedes and updates [docs/specs/2026-11-19-native-chat-design.md](2026-11-19-native-chat-design.md) now that `Chart`, `Table`, `Image`, `List`, `AvatarStack`, `Progress`, `Spinner`, `Textarea`, `Button`, and Wave C overlays (`ContextMenu`, `Popover`, `DropdownMenu`, `Tooltip`) have shipped on `origin/main`.

## Why now

All seven web chat components (`message-bubble`, `conversation-list`, `message-list`, `composer`, `message-actions`, `attachment-preview`, `emoji-picker`) have draft specs and web implementations, and all of their native prerequisites (`List`, `AvatarStack`, `Image`, `Progress`, `Spinner`, `Textarea`, `Button`, `Sheet`, `ContextMenu`) are now stable on `origin/main`. Locking the build order, vocabulary deltas, runtime boundaries, iOS/Android platform constraints, and v1 deferrals up front prevents each component PR from inventing ad-hoc glyphs, scroll helpers, or overlay patterns.

## Scope

In: dependency order and v1 native architecture for all seven chat components; vocabulary and glyph additions (`check-double`, `maxRows` on multiline `field`); handwritten runtime boundaries (`WerewolfMessageScroll`, `WerewolfTypingDots`); `AttachmentPreview` app-owned `thumbnail` slot (matching `WerewolfImage`); `MessageBubble` `reactions` + `onReactionToggle` in v1; `EmojiPicker` in v1 via `+` button from `MessageActions`; exact deferrals per component for v1.

Out: voice note recording/playback; multi-message `Shift+click` range selection; `onTypingChange` / `typingTimeout` in `Composer` v1; `MessageBubble` `replyTo` and inline `selection` checkbox in v1. Decisions already made in `2026-11-08-native-codegen-design.md`, `2026-11-16-native-overlays-design.md`, `2026-11-16-native-list-design.md`, and `2026-11-19-native-anchored-overlays-design.md` are not reopened.

## What is true today on `origin/main` (`f06fa94d`)

- Shipped native components: `Avatar`, `AvatarStack`, `Badge`, `Button`, `Card`, `Checkbox`, `ContextMenu`, `DropdownMenu`, `Image`, `Input`, `List`, `ListItem`, `Popover`, `Progress`, `Sheet`, `Skeleton`, `Spinner`, `Textarea`, `Tooltip`.
- `components/spec.schema.json` had 14 glyphs (`check`, `minus`, `plus`, `x`, `chevron-end`, `chevron-down`, `chevron-up`, `arrow-up`, `arrow-down`, `alert-triangle`, `circle-dashed`, `copy`, `calendar`, `clock`); commit (a) adds `check-double`.
- `components/spec.schema.json` already has `behavior.pulse` (`{ part, duration }`, used by `Skeleton` for uniform opacity pulsing over `duration-loop`), `kind: "field"` with `multiline: true` (used by `Textarea` with `rows`, not `maxRows`), and `behavior.present` with `layer: "menu"` (used by `ContextMenu`).
- `WerewolfImage` (`components/image.spec.json`) established the native pattern for media: generated code never fetches URLs; the app supplies an `image` (or `thumbnail`) slot view.
- `WerewolfContextMenu` uses SwiftUI's system `.contextMenu` on iOS and `WerewolfLayer.Menu` on Android, and registers every non-disabled item as a named accessibility custom action on the trigger. Note that iOS `.contextMenu` only hosts standard SwiftUI `Button` / `Menu` / `Divider` items and cannot render a custom horizontal emoji strip inline.
- `DESIGN.md` 9.9 already exports `size-inline-sm` (20pt, `ConversationList` unread pill) and `size-inline-md` (24pt, `MessageBubble` reaction chip) to Swift and Kotlin.

## Decisions and architecture

### 1. Scope and build order (Joey answer 1)

1. **Vocabulary and runtime foundation** (`check-double` glyph in `spec.schema.json` + `WerewolfIcons.swift/.kt`, `maxRows` support for multiline `field`, `WerewolfChatRuntime.swift/.kt` for `WerewolfMessageScroll` and `WerewolfTypingDots`).
2. **`MessageBubble` (`message-bubble`)** and **`AttachmentPreview` (`attachment-preview`)**: leaf display surfaces with zero overlay dependencies.
3. **`ConversationList` (`conversation-list`)**: composes `WerewolfList` + `WerewolfListItem` + `Avatar` / `GroupAvatar`.
4. **`MessageList` (`message-list`)**: `WerewolfMessageScroll` container + `WerewolfTypingDots` + `Jump to latest` secondary icon `Button`.
5. **`Composer` (`composer`)**: raised `Textarea`-styled container with `replyTo` bar, wrapping `attachments` slot, growing multiline `field` (`1...maxRows`), `actions` slot, `autoFocus`, and `send` / `stop` `Button`.
6. **`MessageActions` (`message-actions`)**: touch-first adaptation of the web hover toolbar using `ContextMenu` (long press + VoiceOver/TalkBack custom actions) plus quick reactions (Joey answer 3).
7. **`EmojiPicker` (`emoji-picker`)**: in scope for v1 (Joey answer 6), opened from the `+` button at the end of the quick-reactions row (e.g., in a `WerewolfSheet` with `LazyVGrid`/`LazyVerticalGrid` and ported `emoji-data`).

### 2. Vocabulary and glyph needs

- **`check-double` glyph (new):** Added to `components/spec.schema.json` `glyph` enum and `WerewolfIcons.swift` / `WerewolfIcons.kt` for `MessageBubble` `delivered` (`color-icon-secondary`) and `read` (`color-icon-accent`) status ticks. Android draws the two-check Tabler `IconChecks` path; iOS defaults to `Image(systemName: "checkmark")` (replaceable via `WerewolfIcons`, documented under "Different on iOS"). `sending` uses `clock` (or `Spinner` `sm`), `sent` uses `check`, and `failed` uses `alert-triangle` (existing) with `labels.failed` in `color-text-danger` + `Retry` button. `edited`, `pinned`, and `forwarded` render as text labels in v1 (Joey answer 2).
- **Typing dots (`WerewolfTypingDots`, Joey answer 4):** `behavior.pulse` in `spec.schema.json` drives uniform single-part opacity pulsing (as in `Skeleton`). `MessageList` and `ConversationList` both show three staggered dots (`0`, `0.15 * duration-loop`, `0.30 * duration-loop`) that hold still under `WerewolfMotion.reduced` / `rememberReduceMotion()`. Keeping `WerewolfTypingDots` in `WerewolfChatRuntime` reuses `duration-loop` and the reduce-motion flags without extending `behavior.pulse`.
- **`stickToBottom` and selection scroll runtime:** `WerewolfMessageScroll` (`WerewolfChatRuntime.swift/.kt`) owns scroll-to-bottom on initial mount, `stickToBottom` auto-following when new messages or streaming `plain` replies arrive while at the bottom edge (within 32pt/dp), pausing immediately when the user scrolls up, and showing the floating `Jump to latest` `Button`.
- **`Composer` multiline `field` + `maxRows`:** `kind: "field"` with `multiline: true` already emits `TextField(..., axis: .vertical)` (iOS 16+) and `BasicTextField` (Android). Extending `field` emission to read an optional `maxRows` prop (default `8`) maps directly to `.lineLimit(1...maxRows)` on iOS and `maxLines = maxRows` on Android, growing with text up to `maxRows` and then scrolling.
- **`AttachmentPreview` thumbnail slot (like `Image`):** Matching `WerewolfImage`, web `src?: string` is replaced by an app-owned `thumbnail` slot (`when: "thumbnail"`). When omitted, `AttachmentPreview` renders a decorative file-type glyph fallback (`iconFor(type, name)`), `Progress(variant: .bar, size: .sm)` while `progress` is set, `error` in `color-text-danger` with `color-border-danger` when failed, and a trailing `ghost` `sm` remove `Button` (`size-target-min` hit area).
- **`MessageBubble` reactions in v1 (Joey answer 2):** `reactions` (`[WerewolfMessageReaction]`) and `onReactionToggle` (`((String) -> Void)?`) ship in v1 as wrapping `size-inline-md` (24pt) pill chips with `size-target-min` hit areas (`color-accent-muted` + `color-text-on-muted` when `reacted`).
- **`MessageActions` quick reactions on iOS vs Android (Joey answer 3):** Android `WerewolfLayer.Menu` renders a horizontal `quickReactions` strip with the trailing `+` button at the top of the menu. On iOS, SwiftUI `.contextMenu` only accepts `Button`, `Menu`, and `Divider`, so quick reactions are exposed as a `"React"` submenu/items inside `.contextMenu` (with a trailing `+` item) or open a `sm` `WerewolfSheet` of quick reactions + `+` button that presents `WerewolfEmojiPicker` in a `WerewolfSheet` (Joey answer 6), alongside VoiceOver/TalkBack custom accessibility actions.

### 3. Exact v1 deferrals per component

| Component | Kept in v1 | Deferred to v2 / web-only |
| --- | --- | --- |
| `MessageBubble` | `side`, `variant` (`default`, `accent`, `plain`), `author`, `avatar`, `time`, `status`, `onRetry`, `edited`, `pinned`, `forwarded`, `grouped`, `reactions`, `onReactionToggle`, `labels`, `children` | `replyTo`, inline `selection` checkbox, `toolbar` hover slot, `actions` footer slot, `dateTime` |
| `AttachmentPreview` | `name`, `type`, `fileSize`, `progress`, `error`, `onRemove`, `formatSize`, `labels`, app-owned `thumbnail` slot, optional `onPress`/`action` | `src` (replaced by `thumbnail` slot), `href` (replaced by `action`/`onClick`) |
| `ConversationList` | `label`, `labels`, `title`, `preview`, `time`, `avatar`, `unread` (count or dot), `typing`, `active`, `action`/`onClick`, List `leadingActions`/`trailingActions` | `href`, `asChild`, `dateTime` |
| `MessageList` | `label`, `typing`, `typingUsers`, `typingLabel`, `typingAvatar`, `typingVariant`, `stickToBottom`, `labels`, `children` | `selectionMode`, `onSelectionModeChange`, `selected`, `defaultSelected`, `onSelectedChange`, `Shift+click` range selection |
| `Composer` | `label`, `placeholder`, `value`, `defaultValue`, `onValueChange`, `onSubmit`, `canSubmit`, `pending`, `onStop`, `disabled`, `maxRows`, `autoFocus`, `actions`, `attachments`, `replyTo`, `onCancelReply`, `labels` | `name` (web form submission), `submitOnEnter` desktop keybinding (uses soft-keyboard `Send` action), `onTypingChange` / `typingTimeout` (Joey answer 5) |
| `MessageActions` | `onReact`, `quickReactions`, `frequentEmoji`, `onReply`, `onForward`, `pinned`, `onPinnedChange`, `onSelect`, `labels`, `children` (custom items) adapted into `ContextMenu` + VoiceOver/TalkBack custom actions + `+` button opening `EmojiPicker` | Hover/focus floating toolbar |
| `EmojiPicker` | `onEmojiSelect`, `frequent`, `categories` (default 536-emoji set ported from `emoji-data.ts`), `columns`, `labels`, search `Input`, category `nav`, `LazyVGrid`/`LazyVerticalGrid` inside `WerewolfSheet` | `showPreview` hover preview footer, desktop arrow-key grid navigation |

## Joey's answers (2026-11-25)

| # | Question | Answer |
| --- | --- | --- |
| 1 | Build order | Approved: `WerewolfChatRuntime`/vocabulary -> `MessageBubble` + `AttachmentPreview` -> `ConversationList` -> `MessageList` -> `Composer` -> `MessageActions` -> `EmojiPicker`. |
| 2 | `MessageBubble` v1 scope | Keep `reactions` and `onReactionToggle` in v1 (do not defer reactions); message actions go into `ContextMenu` / `MessageActions`. Keep `check-double` (new) + `alert-triangle` (existing) for `status` and text labels for `edited`/`pinned`/`forwarded`. |
| 3 | `MessageActions` quick reactions on iOS | Approved: Android horizontal `quickReactions` strip in `WerewolfLayer.Menu`; iOS `"React"` submenu/items or `sm` `Sheet` inside `.contextMenu` + custom accessibility actions. |
| 4 | Typing dots (`WerewolfTypingDots`) | Approved: keep 3-dot staggered indicator in `WerewolfChatRuntime`, reading `duration-loop` and `WerewolfMotion.reduced` / `rememberReduceMotion()`, without extending `behavior.pulse`. |
| 5 | `Composer` `autoFocus` and `onTypingChange` | Approved: include `autoFocus` in v1; defer `onTypingChange` / `typingTimeout` to v2. |
| 6 | `EmojiPicker` on native | In scope for v1 (do not defer to v2): keep the `+` button at the end of the quick-reactions row to open `WerewolfEmojiPicker` (e.g., in a `WerewolfSheet` with `LazyVGrid`/`LazyVerticalGrid` and ported `emoji-data`). |
