# Native chat suite (MessageBubble, AttachmentPreview, ConversationList, MessageList, Composer, MessageActions, EmojiPicker): addendum

Date: 2026-11-19. Status: addendum proposed; Joey answered the five open questions on 2026-11-19 (see [Joey's answers](#joeys-answers-2026-11-19), with the first Pro screen for chat to be picked when scheduling the wave) and this version follows them; pending review. Nothing here is built; this PR changes docs only. Checked against `origin/main` at `dc3f449`. Extends [docs/specs/2026-11-08-native-codegen-design.md](2026-11-08-native-codegen-design.md), [docs/specs/2026-11-16-native-overlays-design.md](2026-11-16-native-overlays-design.md), [docs/specs/2026-11-16-native-list-design.md](2026-11-16-native-list-design.md) and [docs/specs/2026-11-19-native-anchored-overlays-design.md](2026-11-19-native-anchored-overlays-design.md).

## Why now

The chat system consists of seven interdependent components (`MessageBubble`, `AttachmentPreview`, `ConversationList`, `MessageList`, `Composer`, `MessageActions`, `EmojiPicker`) rather than isolated primitives. Because `AvatarStack` (`#449`), `List`, `Sheet`, `Textarea`, `Progress`, `Button` and `Spinner` are now native-stable, and `size-inline-sm` / `size-inline-md` tokens already ship to Swift and Kotlin, we can define the build order, touch replacements for hover toolbars, scroll tracking and minimal vocabulary before generating any chat component.

## Scope

In: dependency order and v1 native architecture for all seven chat components; static vs runtime boundaries (`WerewolfMessageScroll`, typing loop, emoji table option); `check-double` glyph; tests; what is deferred.

Out: any implementation; voice note recording/playback; multi-device keyboard range selection (`Shift+click`); full emoji skin-tone modifiers in v1. Decisions already made in the 2026-11-08, overlay, List and anchored-overlay addenda are not reopened.

## What is true today

- `origin/main` at `dc3f449` generates `Avatar`, `AvatarStack`, `Badge`, `Button`, `Card`, `Checkbox`, `Input`, `List`, `ListItem`, `Progress`, `Sheet`, `Spinner` and `Textarea`.
- `DESIGN.md` 9.9 already defines and exports inline size tokens to Swift and Kotlin: `size-inline-sm` (20pt, `ConversationList` unread pill) and `size-inline-md` (24pt, `MessageBubble` reaction chip).
- `components/spec.schema.json` includes `pulse` behavior and `check` glyph, and lacks a double-check (`check-double`) glyph for `delivered` / `read` status ticks.
- `registry/werewolf/lib/emoji-data.ts` holds 536 common emoji in eight categories as static TypeScript data.
- `MessageActions` depends on `ContextMenu` (`docs/specs/2026-11-19-native-anchored-overlays-design.md`).

## Decisions

Each names the option picked and why. Nothing is carried over from the web unless it is stated.

### 1. Build order across the seven components

The chat wave runs after `Chart`, `Table` and Wave C `ContextMenu` ship, once Joey picks the first Pro mobile screen that needs it (Joey answer 1):

1. **`MessageBubble` (`message-bubble`)** and **`AttachmentPreview` (`attachment-preview`)**: leaf display surfaces with zero overlay dependencies.
2. **`ConversationList` (`conversation-list`)**: composes `WerewolfList` + `WerewolfListItem` + `Avatar` / `GroupAvatar`.
3. **`MessageList` (`message-list`)**: scrolling log around `MessageBubble`s plus typing indicator (`AvatarStack`).
4. **`Composer` (`composer`)**: multiline input field + `AttachmentPreview` row + `Button` send/stop action.
5. **`MessageActions` (`message-actions`)**: depends on Wave C `ContextMenu`.
6. **`EmojiPicker` (`emoji-picker`)**: deferred to v2 (Joey answer 3).

### 2. MessageBubble: static core first + `check-double` glyph

- **v1 scope (Joey answer 2):** `value`, `side` (`start`, `end`), `variant` (`default`, `accent`, `plain`), `author`, `avatar`, `time`, `status` (`sending`, `sent`, `delivered`, `read`, `failed`), `onRetry`, `edited`, `pinned`, `forwarded`, `grouped`, `labels` and `children` content. `reactions`, `replyTo`, inline `selection` checkbox and `toolbar` are deferred to v2.
- **Tokens and layout:** Bubble width caps at 80% of the row (`plain` uses full available width). `default` draws `color-background-surface`, `border-width` `color-border`, `radius-container`; `accent` draws `color-accent` with `color-text-on-accent`; `plain` has no fill or border. `grouped` hides visible `author` and `avatar` while keeping the avatar gutter width so bubbles align vertically.
- **Status ticks:** `sending` draws `Spinner` (`sm`) or `clock` glyph; `sent` uses existing `WerewolfIcons.check`; `delivered` and `read` use a new `check-double` glyph (`color-icon-secondary` for delivered, `color-accent` for read, always paired with localized `labels` words for screen readers); `failed` renders `labels.failed` in `color-text-danger` with a `Retry` text button (`onRetry`).
- **Accessibility:** Combines `author`, message text, `time` and localized status words into one VoiceOver / TalkBack reading order (`author` first even when `grouped` hides the visual label), hiding decorative status icons from assistive technology.

### 3. AttachmentPreview: composed tile with app-owned thumbnails

- **Composition:** Static tile (`color-background-surface`, `border-width` `color-border`, `radius-container`, `padding: spacing-sm`, max width 256pt/dp; `color-border-danger` when `error` is set) holding a 40pt `radius-inner` `color-background-sunken` thumbnail slot (`thumbnail`: app renders local/network image view, or a decorative file-type glyph fallback), `name` + `meta` (`fileSize` formatted by `formatSize` or default decimal formatter) / `Progress(variant: .bar, size: .sm)` / `error` text, and a trailing `ghost` `sm` remove `Button` (`size-target-min` hit area, named `"Remove {name}"`).
- **No image fetch in generated code:** Matches the `Image` policy: the app supplies any image view inside the thumbnail slot.

### 4. ConversationList: built directly on List and ListItem

- **Composition:** Wraps `WerewolfList` (`label`) where each row is a `WerewolfListItem` (`leading`: `Avatar` / `GroupAvatar`, `title`, `supporting`: single-line preview or animated typing dots, `trailing`: `time` + `size-inline-sm` `20pt` solid `color-accent` `color-text-on-accent` unread count pill or 8pt dot, plus `leadingActions` / `trailingActions` from the List swipe runtime).
- **Active split-pane highlight:** `active: true` maps to `WerewolfListItem(selected: true)` (`color-accent-muted` fill + `color-text-on-muted` + selected trait) for iPad and tablet split views.
- **Accessibility:** Unread dot/badge is hidden visually from the combined label and replaced by `labels.unread` ("3 unread messages", "Unread") at the end of the row announcement; `typing` swaps preview words for `labels.typing`. Zero new vocabulary.

### 5. MessageList: handwritten scroll helper + typing loop

- **Scroll tracking in runtime (`WerewolfMessageScroll`, Joey answer 4):** `stickToBottom` auto-scrolling while at the bottom edge (including streaming AI tokens in `plain` replies), preserving scroll position when scrolled up, and surfacing the floating `jump` secondary icon button (`Jump to latest`) when offset past a threshold live in a handwritten runtime container (`WerewolfMessageScroll`), not in spec grammar.
- **Typing indicator:** Reuses the existing `pulse` behavior for three 6pt `color-icon-secondary` dots pulsing sequentially over `duration-loop` (holding completely still under `WerewolfMotion.reduced` / `rememberReduceMotion()`), paired with optional `Avatar` / `AvatarStack` (`typingUsers`) and a single polite announcement region outside the log.
- **Selection mode:** Shares `selectionMode` / `selected` / `onSelectedChange` state down to `MessageBubble`s via environment / composition local (like `WerewolfList`); `Shift+click` range selection stays web/keyboard only.

### 6. Composer: multiline field + OS keyboard avoidance

- **Layout:** Raised `Textarea`-styled box (`color-background-raised`, `color-border-strong`, `radius-container`, `gap: spacing-sm`) stacking optional `replyTo` bar (with cancel `x` button), wrapping `attachments` slot, multiline input field growing up to `maxRows` (default 8) then scrolling, and bottom toolbar with leading `actions` slot (`sm` ghost icon buttons) and trailing `send` (`solid` `sm` icon button) / `stop` (`secondary` `sm` button while `pending` and `onStop` is set).
- **Keyboard handling:** Uses native platform text input growth (`TextField(..., axis: .vertical).lineLimit(1...maxRows)` on iOS 16; `BasicTextField` `maxLines = maxRows` on Android) and leaves keyboard avoidance to the enclosing screen / `WindowInsets.ime` without installing custom inset observers that could conflict with the host app or `WerewolfSheet`.

### 7. MessageActions and EmojiPicker: touch long-press menu vs hover toolbar

- **`MessageActions` on phones (Joey answer 5):** Phones have no hover toolbar. On native, message actions open through Wave C `ContextMenu` (long press on the bubble + custom accessibility actions on every message) with a horizontal strip of `quickReactions` buttons (`size-target-min` targets) at the top of the menu above `Reply`, `Forward`, `Pin`/`Unpin`, `Select` and custom items. Hover reveal stays web only.
- **`EmojiPicker` deferred to v2 (Joey answer 3):** Full 536-emoji custom grids stay deferred on phones in v1; quick-reaction chips handle one-tap reactions, and tapping `"More..."` (or typing in `Composer`) uses the OS system emoji keyboard, avoiding 536-entry bundle data and custom grid maintenance. If a later v2 screen adds custom workspace reactions, a codegen script will export `registry/werewolf/lib/emoji-data.ts` into `LazyVGrid` / `LazyVerticalGrid` tables.

### 8. Reduce motion, right to left, dark and light, largest text

- **Reduce motion:** Typing dots hold still under `WerewolfMotion.reduced` / `rememberReduceMotion()`; `jump` button and `MessageBubble` selection transitions drop scale/movement; direct scroll stays 1:1.
- **Right to left:** `MessageBubble` `side: .start` / `.end` flips automatically via layout direction; `reply` start accent/border edge uses `padding-inline-start` / `border-inline-start`; `ConversationList` swipe actions mirror per List rules.
- **Dark and light:** All bubble variants (`surface`, `accent`, `plain`), `color-accent-muted` selection fill, `color-text-danger` failed text and `check-double` read tint read `WerewolfTokens` dynamically.
- **Largest text:** `MessageBubble` text, author, timestamps and `Composer` fields scale cleanly in `pt`/`sp`; reaction chips and `AttachmentPreview` remove buttons keep `size-target-min` hit areas; `ConversationList` drops line truncation under `werewolfLargeText` / `rememberLargeText()`.

## Vocabulary: the smallest addition

1. **One new glyph (`check-double`):** Added to `components/spec.schema.json` and `WerewolfIcons.swift` / `WerewolfIcons.kt` (two offset stroked check paths on Android, dual checkmark composition or symbol on iOS) in a vocabulary commit first.
2. **Reuse existing kinds and behaviors:** `pulse` (typing dots), `field` (`Composer`), `list` (`ConversationList`), `progress` (`AttachmentPreview`) and `present` (`MessageActions` via `ContextMenu`) already exist.
3. **Runtime files:** `WerewolfMessageScroll.swift/.kt` (stick-to-bottom scroll tracking, jump threshold, streaming autoscroll). Zero third-party dependencies.

## Interfaces this addendum produces

| Piece | iOS | Android |
| --- | --- | --- |
| MessageBubble | `WerewolfMessageBubble(side: WerewolfMessageSide = .start, variant: WerewolfMessageVariant = .default, author: String? = nil, time: String? = nil, status: WerewolfMessageStatus? = nil, edited: Bool = false, pinned: Bool = false, forwarded: Bool = false, grouped: Bool = false, selected: Bool = false, onRetry: (() -> Void)? = nil, avatar: (() -> AnyView)? = nil, content: () -> Content)` | `@Composable WerewolfMessageBubble(modifier: Modifier = Modifier, side: WerewolfMessageSide = WerewolfMessageSide.Start, variant: WerewolfMessageVariant = WerewolfMessageVariant.Default, author: String? = null, time: String? = null, status: WerewolfMessageStatus? = null, edited: Boolean = false, pinned: Boolean = false, forwarded: Boolean = false, grouped: Boolean = false, selected: Boolean = false, onRetry: (() -> Unit)? = null, avatar: (@Composable () -> Unit)? = null, content: @Composable () -> Unit)` |
| AttachmentPreview | `WerewolfAttachmentPreview(name: String, fileSize: Int? = nil, progress: Double? = nil, error: String? = nil, onRemove: (() -> Void)? = nil, thumbnail: (() -> AnyView)? = nil)` | `@Composable WerewolfAttachmentPreview(name: String, modifier: Modifier = Modifier, fileSize: Long? = null, progress: Float? = null, error: String? = null, onRemove: (() -> Unit)? = null, thumbnail: (@Composable () -> Unit)? = null)` |
| ConversationList | `WerewolfConversationList(label: String) { rows }` + `WerewolfConversationItem(title:, preview:, time:, unread:, typing:, active:, leadingActions:, trailingActions:, action:, avatar:)` | `@Composable WerewolfConversationList(label: String, ...)` + `WerewolfConversationItem(...)` |
| MessageList | `WerewolfMessageList(label: String, typing: Bool = false, typingLabel: String? = nil, stickToBottom: Bool = true, content: () -> Content)` | `@Composable WerewolfMessageList(label: String, modifier: Modifier = Modifier, typing: Boolean = false, typingLabel: String? = null, stickToBottom: Boolean = true, content: @Composable () -> Unit)` |
| Composer | `WerewolfComposer(label: String, value: Binding<String>, onSubmit: (String) -> Void, placeholder: String? = nil, pending: Bool = false, onStop: (() -> Void)? = nil, maxRows: Int = 8, attachments: (() -> AnyView)? = nil, actions: (() -> AnyView)? = nil)` | `@Composable WerewolfComposer(label: String, value: String, onValueChange: (String) -> Unit, onSubmit: (String) -> Unit, modifier: Modifier = Modifier, placeholder: String? = null, pending: Boolean = false, onStop: (() -> Unit)? = null, maxRows: Int = 8, enabled: Boolean = true, attachments: (@Composable () -> Unit)? = null, actions: (@Composable () -> Unit)? = null)` |
| MessageActions | `WerewolfMessageActions(quickReactions: [String] = ..., onReact: ((String) -> Void)? = nil, onReply: (() -> Void)? = nil, onForward: (() -> Void)? = nil, pinned: Bool = false, onPinnedChange: ((Bool) -> Void)? = nil, onSelect: (() -> Void)? = nil, content: () -> Content)` | `@Composable WerewolfMessageActions(...)` wrapping `WerewolfContextMenu` |

## What each platform keeps and drops

| Web prop or behavior | Native |
| --- | --- |
| `MessageBubble` core (`side`, `variant`, `author`, `avatar`, `time`, `status`, `onRetry`, `edited`, `pinned`, `forwarded`, `grouped`, `labels`) | Kept (`reactions`, `replyTo`, `selection` deferred to v2) |
| `AttachmentPreview` (`name`, `type`, `fileSize`, `progress`, `error`, `onRemove`, `formatSize`, `labels`) | Kept (`src` becomes app-owned `thumbnail` slot; `href` becomes row tap action) |
| `ConversationList` (`label`, `title`, `preview`, `time`, `avatar`, `unread`, `typing`, `active`, `labels`) | Kept via `WerewolfList` (`href`/`asChild` replaced by `action`/`onClick`, List swipe actions added) |
| `MessageList` (`label`, `typing`, `typingUsers`, `typingLabel`, `typingAvatar`, `typingVariant`, `stickToBottom`, `labels`) | Kept (`selectionMode` / `selected` deferred to v2 with bubble selection) |
| `Composer` (`label`, `placeholder`, `value`, `onValueChange`, `onSubmit`, `canSubmit`, `pending`, `onStop`, `disabled`, `maxRows`, `actions`, `attachments`, `replyTo`, `onCancelReply`, `onTypingChange`, `typingTimeout`, `labels`) | Kept (`submitOnEnter` defaults to soft keyboard action `Send`; `name` web form input deferred) |
| `MessageActions` (`onReact`, `quickReactions`, `onReply`, `onForward`, `pinned`, `onPinnedChange`, `onSelect`, `labels`) | Adapted into Wave C `ContextMenu` + quick-reaction header row; hover toolbar deferred |
| `EmojiPicker` (full 536-emoji search grid) | Deferred to v2; uses quick reactions + OS emoji keyboard |

## Testing

1. **Spec and vocabulary.** Validate `check-double` glyph across both `WerewolfIcons` runtimes; validate `ConversationList` `native.requires: ["list", "avatar", "group-avatar"]` and `AttachmentPreview` `native.requires: ["progress", "button"]`.
2. **Goldens and structural lint.** Goldens for each generated component on both platforms; verify `size-inline-sm` (20pt) unread badge, `check-double` read vs delivered tint tokens, `werewolfHitArea()` on action buttons, and zero Compose component-library imports.
3. **Runtime tests.** Verify `WerewolfMessageScroll` pins at bottom when `stickToBottom` is true, pauses autoscroll when user scrolls up, and stops typing dot animation when `WerewolfMotion.reduced` / `rememberReduceMotion()` is active.
4. **Manual gate.** On devices (iOS 16+, Android API 24+): streaming assistant `plain` reply with `stickToBottom` + manual scroll-up interruption; `Composer` growing up to `maxRows` above soft keyboard inside safe area; `MessageBubble` status ticks in both modes; `MessageActions` long-press menu + VoiceOver/TalkBack custom actions; `ConversationList` swipe actions + unread badge at Dynamic Type 2.0.

## Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| Streaming AI responses cause scroll jitter on Android `LazyColumn` or iOS `ScrollView` | Viewport jumps or drops frame rate while typing | Throttle autoscroll updates inside `WerewolfMessageScroll` and pause immediately on user drag |
| `Composer` inside a screen with `BottomNav` + IME collides with bottom insets | Input hidden behind soft keyboard or double bottom padding | Rely solely on `WindowInsets.ime` / `.safeAreaInset(edge: .bottom)` and test IME transitions in manual gate |
| `EmojiPicker` deferred in v1 | Full in-app search across 536 emoji waits for v2 | `quickReactions` in `MessageActions` + OS emoji keyboard cover common phone reactions cleanly |

## Joey's answers (2026-11-19)

| # | Question | Answer |
| --- | --- | --- |
| 1 | Target screens and priority | Chat wave waits until after `Chart`, `Table` and Wave C `ContextMenu`. Joey will choose which Pro mobile screen needs chat first when scheduling the wave. |
| 2 | `MessageBubble` v1 scope | Confirmed: static core + `check-double` glyph in v1; `reactions`, `replyTo` and inline bubble `selection` deferred to v2. |
| 3 | `EmojiPicker` on native | Confirmed: defer the full 536-emoji picker to v2 and use `quickReactions` + the OS emoji keyboard. |
| 4 | `MessageList` scroll runtime | Confirmed: put `stickToBottom` tracking and `Jump to latest` state in handwritten `WerewolfMessageScroll`. |
| 5 | `MessageActions` interaction | Confirmed: replace the hover toolbar with Wave C `ContextMenu` (long-press menu with a top quick-reactions row + VoiceOver/TalkBack custom actions). |

## Suggested order of work

Starts after `Chart`, `Table`, Wave C `ContextMenu` and Joey's choice of first Pro chat screen. In order: (a) `check-double` glyph commit + tests; (b) `WerewolfMessageBubble` + `WerewolfAttachmentPreview`; (c) `WerewolfConversationList`; (d) `WerewolfMessageScroll` runtime + `WerewolfMessageList`; (e) `WerewolfComposer`; (f) `WerewolfMessageActions`; (g) docs platform mode updates and `docs/release.md` manual gate items.

## What this changes in the repository

Only `docs/specs/2026-11-19-native-chat-design.md` and an entry in `docs/DECISIONS.md` in this PR. Later implementation touches `components/spec.schema.json`, the seven `components/*.spec.json` files, `packages/core/src/native/`, `packages/cli/consumers/native/`, docs pages and `docs/release.md`.
