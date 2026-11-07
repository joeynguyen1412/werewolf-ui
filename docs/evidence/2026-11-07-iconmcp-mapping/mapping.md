# IconMCP mapping

Date: 2026-11-07. Step 1 review for Joey. No import has been swapped.

A statement-at-a-time recount of the previous icon import finds **153** icons. **73** of those names are used in `registry/`, **80** only in `apps/docs`. **42** registry files and **41** docs files have that import. `apps/docs/lib/code-samples.ts` names the package in a dependency string and imports no icon. `IconExternalLink` (`registry/werewolf/ui/link.tsx`), `IconMenu2` (`registry/werewolf/ui/navbar.tsx`) and `IconArrowLeft` (`apps/docs/lib/example-scope.ts`) are in this recount and in the manifests (`external-link`, `menu`, `arrow-left`).

12 names end in `Filled`. They collapse onto 141 outline names: 70 generated into `registry/werewolf/lib/icons.json` and 71 into `apps/docs/lib/icons.json`. `star` and `heart` are the only `"fillable": true` entries.

Search used IconMCP `search_icons` by meaning. The IconMCP name below is the one in the manifest.

`eye-off` and `truck` both knock a stroke out of the body with a luminance mask (`defs` and `mask`) painted `#fff` and `#000`. The validator still rejects mask and hex, and nothing was hand-drawn. `report_icon` was sent for both (`reason: other`). Clean replacements: `IconEyeOff` is `eye-closed` (the password hide icon), and `IconTruck` is `delivery-van`.

## Step 2: example strings

These files name icons inside example strings. Step 2 renames the strings in the same pass as the imports. `apps/docs/lib/example-scope.ts` is what renders them: 55 icon entries, all among the 153. The 51 names that appear as `<Icon... />` in the strings below are already in the manifests. `IconTruck` in that scope is `delivery-van`.

Specs (29):

- `components/alert-dialog.spec.json`
- `components/avatar.spec.json`
- `components/badge.spec.json`
- `components/bottom-nav.spec.json`
- `components/button-group.spec.json`
- `components/button.spec.json`
- `components/composer.spec.json`
- `components/context-menu.spec.json`
- `components/data-trend.spec.json`
- `components/dropdown-menu.spec.json`
- `components/emoji-picker.spec.json`
- `components/empty-state.spec.json`
- `components/input.spec.json`
- `components/label.spec.json`
- `components/message-actions.spec.json`
- `components/message-bubble.spec.json`
- `components/message-list.spec.json`
- `components/metadata.spec.json`
- `components/navbar.spec.json`
- `components/popover.spec.json`
- `components/select.spec.json`
- `components/sidebar.spec.json`
- `components/table.spec.json`
- `components/tabs.spec.json`
- `components/timeline.spec.json`
- `components/toggle-group.spec.json`
- `components/toggle.spec.json`
- `components/token.spec.json`
- `components/tooltip.spec.json`

Docs pages:

- `apps/docs/lib/docs/accessibility.ts` (`<IconX size={16} aria-hidden />`)
- `apps/docs/lib/docs/iconography.ts` (`import { IconHome }` and `<IconHome size={20} aria-hidden />`)
- `apps/docs/lib/dictionaries/vi-copy/specs/dropdown-menu.json` (`<IconPencil size={16} />`)
- `apps/docs/lib/example-scope.ts`

## Joey's picks

| Tabler | Picked IconMCP name | Where it lives |
| --- | --- | --- |
| `circle-dot` | `radio-button-checked` | Not imported in this repo. Recorded for the pilot. |
| `timeline` | `line-chart` | Not imported in this repo. Recorded for the pilot. |
| `IconDots` | `more-horizontal` | Kept. |
| `IconSelector` | `chevrons-up-down` | Manifest. `chevron-up-down` has a middle bar. |
| Checklist, completed | `circle-check` | Outline check in a circle. Off state stays `circle-dashed`. |
| `IconForms` | `select-box` | Manifest. |
| `IconPin` | `pushpin` | Manifest. IconMCP `pin` is a map marker. This repo has no `IconMapPin`, so `pin` is not generated. |

## Corner requests

`request_icon` was sent for the four theme-panel corners. The current closest drawing stays until IconMCP draws them. Search again later.

| Tabler | Requested | Kept for now |
| --- | --- | --- |
| `IconBorderCornerSquare` | square corner | `sharp` |
| `IconBorderCornerRounded` | rounded corner | `square-rounded` |
| `IconBorderCornerIos` | squircle corner | `corner-radius` |
| `IconBorderCornerPill` | pill corner | `pill` |

`star` and `heart` are each one closed path, which is why they take `filled`.

## Adjustments worth a look

- `IconAlertTriangle` -> `alert`. Warning triangle. alert is the meaning match.
- `IconArrowsHorizontal` -> `move-horizontal`. The compare-pair arrows. move-horizontal.
- `IconArrowsUpDown` -> `list-sort`. Unsorted table sort. list-sort. chevrons-up-down is the shape cousin.
- `IconChecklist` -> `doc-checklist`. doc-checklist. list-checks is the list form.
- `IconChecks` -> `message-read`. message-read, the double check on a delivered message.
- `IconCircleCheckFilled` -> `circle-check`. Outline circle-check. Checklist completed, not a second icon.
- `IconCircleX` -> `x-circle`. x-circle, the do-not mark. letter-circle-x ranked first for the words x in a circle.
- `IconEyeFilled` -> `eye`. Same outline. The selected state is the control around it.
- `IconFileDescription` -> `policy-document`. policy-document, so it stays distinct from file-text.
- `IconForms` -> `select-box`. Joey picked select-box. lead-form and text-input were the other options.
- `IconH2` -> `heading-2`. heading-2. The query h2 returned hydrogen first.
- `IconHeartFilled` -> `heart`. Same outline as heart. filled paints it.
- `IconHomeFilled` -> `home`. Same outline. The active nav item carries the state.
- `IconInfoCircle` -> `info`. info. A bare circle outranked it on a shorter-name tie.
- `IconLayout` -> `layout-template`. layout-template. layout-columns, layout-rows and layout-template tied.
- `IconLayoutGridFilled` -> `grid`. Same outline. The active nav item carries the state.
- `IconLayoutSidebar` -> `sidebar-left`. sidebar-left, the panel on the toggle. expand-sidebar is the action and ranked just above it.
- `IconLoader2` -> `loading-spinner-ring`. loading-spinner-ring. loader is the shorter name.
- `IconLogin2` -> `log-in`. log-in. Searching the Tabler id login2 returned passkey.
- `IconMailFilled` -> `mail`. Same outline. The active nav item carries the state.
- `IconMoonFilled` -> `moon`. Same outline. The pressed theme control carries the state.
- `IconPinFilled` -> `pushpin`. Same outline as pushpin. IconMCP pin is a map marker.
- `IconSearchFilled` -> `search`. Same outline. The pressed control carries the state.
- `IconSourceCode` -> `code-block`. code-block, the code block button. code-off ranked first and means code hidden.
- `IconStack2` -> `layers`. layers, the overlay group. Searching stack2 returned folders.
- `IconStarFilled` -> `star`. Same outline as star. filled paints it. Rating.
- `IconSunFilled` -> `sun`. Same outline. The pressed theme control carries the state.
- `IconUserFilled` -> `user`. Same outline. The active item carries the state.
- `IconUserQuestion` -> `anonymous-user`. anonymous-user for an unassigned person. question-mark is only the mark.

## Every icon

| Tabler | IconMCP | Where | Note |
| --- | --- | --- | --- |
| `IconAlertCircle` | `alert-circle` | registry |  |
| `IconAlertTriangle` | `alert` | registry, docs | Warning triangle. alert is the meaning match. |
| `IconAlignCenter` | `align-center` | docs |  |
| `IconAlignLeft` | `align-left` | docs |  |
| `IconAlignRight` | `align-right` | docs |  |
| `IconApple` | `apple` | registry |  |
| `IconArrowBackUp` | `undo`, `reply` | registry | Split by meaning. RichTextEditor undo is `undo`; MessageActions reply and the Composer reply banner are `reply`. |
| `IconArrowDown` | `arrow-down` | registry |  |
| `IconArrowForwardUp` | `redo`, `forward` | registry | Split by meaning. RichTextEditor redo is `redo`; MessageActions forward and the MessageBubble forwarded mark are `forward`. |
| `IconArrowLeft` | `arrow-left` | docs |  |
| `IconArrowRight` | `arrow-right` | docs |  |
| `IconArrowUp` | `arrow-up` | registry |  |
| `IconArrowsHorizontal` | `move-horizontal` | docs | The compare-pair arrows. move-horizontal. |
| `IconArrowsUpDown` | `list-sort` | registry | Unsorted table sort. list-sort. chevrons-up-down is the shape cousin. |
| `IconBallFootball` | `soccer` | registry |  |
| `IconBell` | `bell` | docs |  |
| `IconBlockquote` | `quote` | registry |  |
| `IconBold` | `bold` | registry, docs |  |
| `IconBolt` | `bolt` | docs |  |
| `IconBorderCornerIos` | `corner-radius` | docs | Closest until IconMCP draws a squircle corner. Requested. |
| `IconBorderCornerPill` | `pill` | docs | Closest until IconMCP draws a pill corner. Requested. pill is a capsule. |
| `IconBorderCornerRounded` | `square-rounded` | docs | Closest until IconMCP draws a rounded corner. Requested. |
| `IconBorderCornerSquare` | `sharp` | docs | Closest until IconMCP draws a square corner. Requested. sharp is a sharpness mark. |
| `IconBuilding` | `building` | docs |  |
| `IconBuildingPlus` | `house-plus` | docs |  |
| `IconBulb` | `lightbulb` | registry |  |
| `IconCalendar` | `calendar` | registry, docs |  |
| `IconCalendarEvent` | `calendar-event` | docs |  |
| `IconChartBar` | `bar-chart` | docs |  |
| `IconChartLine` | `line-chart` | docs |  |
| `IconCheck` | `check` | registry, docs |  |
| `IconCheckbox` | `checkbox` | registry |  |
| `IconChecklist` | `doc-checklist` | docs | doc-checklist. list-checks is the list form. |
| `IconChecks` | `message-read` | registry | message-read, the double check on a delivered message. |
| `IconChevronDown` | `chevron-down` | registry, docs |  |
| `IconChevronLeft` | `chevron-left` | registry, docs |  |
| `IconChevronRight` | `chevron-right` | registry, docs |  |
| `IconChevronUp` | `chevron-up` | registry |  |
| `IconCircleCheck` | `circle-check` | registry, docs |  |
| `IconCircleCheckFilled` | `circle-check` | registry | Outline circle-check. Checklist completed, not a second icon. |
| `IconCircleDashed` | `circle-dashed` | registry, docs |  |
| `IconCirclePlus` | `plus-circle` | docs |  |
| `IconCircleX` | `x-circle` | docs | x-circle, the do-not mark. letter-circle-x ranked first for the words x in a circle. |
| `IconClick` | `click` | docs |  |
| `IconClock` | `clock` | registry, docs |  |
| `IconCode` | `code` | registry |  |
| `IconCompass` | `compass` | docs |  |
| `IconCopy` | `copy` | registry, docs |  |
| `IconCreditCard` | `credit-card` | docs |  |
| `IconCurrencyDollar` | `dollar` | docs |  |
| `IconDeviceDesktop` | `desktop-computer` | docs |  |
| `IconDeviceFloppy` | `save` | docs |  |
| `IconDots` | `more-horizontal` | registry, docs | Joey kept more-horizontal. page-dots and ellipsis-circle were the other options. |
| `IconDownload` | `download` | docs |  |
| `IconExternalLink` | `external-link` | registry |  |
| `IconEye` | `eye` | registry, docs |  |
| `IconEyeFilled` | `eye` | docs | Same outline. The selected state is the control around it. |
| `IconEyeOff` | `eye-closed` | registry | eye-off uses a luminance mask. eye-closed is the clean hide icon for the password toggle. |
| `IconFile` | `file` | registry |  |
| `IconFileDescription` | `policy-document` | docs | policy-document, so it stays distinct from file-text. |
| `IconFileInvoice` | `invoice` | docs |  |
| `IconFilePlus` | `file-plus` | docs |  |
| `IconFileText` | `file-text` | registry, docs |  |
| `IconFileTypePdf` | `file-pdf` | registry |  |
| `IconFileZip` | `file-zip` | registry |  |
| `IconFilter` | `filter` | docs |  |
| `IconFlag` | `flag` | docs |  |
| `IconFolder` | `folder` | docs |  |
| `IconForbid` | `ban` | docs |  |
| `IconForms` | `select-box` | docs | Joey picked select-box. lead-form and text-input were the other options. |
| `IconGripHorizontal` | `grip-horizontal` | registry |  |
| `IconGripVertical` | `grip-vertical` | registry |  |
| `IconH1` | `heading-1` | registry |  |
| `IconH2` | `heading-2` | registry | heading-2. The query h2 returned hydrogen first. |
| `IconH3` | `heading-3` | registry |  |
| `IconHandStop` | `raised-hand` | registry |  |
| `IconHash` | `hash` | docs |  |
| `IconHeart` | `heart` | registry, docs |  |
| `IconHeartFilled` | `heart` | docs | Same outline as heart. filled paints it. |
| `IconHome` | `home` | docs |  |
| `IconHomeFilled` | `home` | docs | Same outline. The active nav item carries the state. |
| `IconInbox` | `inbox` | docs |  |
| `IconInfoCircle` | `info` | registry | info. A bare circle outranked it on a shorter-name tie. |
| `IconItalic` | `italic` | registry, docs |  |
| `IconLayout` | `layout-template` | docs | layout-template. layout-columns, layout-rows and layout-template tied. |
| `IconLayoutDashboard` | `layout-dashboard` | docs |  |
| `IconLayoutGrid` | `grid` | docs |  |
| `IconLayoutGridFilled` | `grid` | docs | Same outline. The active nav item carries the state. |
| `IconLayoutSidebar` | `sidebar-left` | registry | sidebar-left, the panel on the toggle. expand-sidebar is the action and ranked just above it. |
| `IconLink` | `link` | registry, docs |  |
| `IconLinkOff` | `link-off` | registry |  |
| `IconList` | `list` | registry, docs |  |
| `IconListNumbers` | `list-ordered` | registry |  |
| `IconLoader2` | `loading-spinner-ring` | registry, docs | loading-spinner-ring. loader is the shorter name. |
| `IconLock` | `lock` | docs |  |
| `IconLogin2` | `log-in` | docs | log-in. Searching the Tabler id login2 returned passkey. |
| `IconLogout` | `log-out` | docs |  |
| `IconMail` | `mail` | docs |  |
| `IconMailFilled` | `mail` | docs | Same outline. The active nav item carries the state. |
| `IconMenu2` | `menu` | registry |  |
| `IconMessage` | `message` | docs |  |
| `IconMessages` | `messages` | docs |  |
| `IconMinus` | `minus` | registry, docs |  |
| `IconMoodSmile` | `smile` | registry, docs |  |
| `IconMoon` | `moon` | docs |  |
| `IconMoonFilled` | `moon` | docs | Same outline. The pressed theme control carries the state. |
| `IconMusic` | `music` | registry, docs |  |
| `IconPalette` | `palette` | docs |  |
| `IconPaperclip` | `paperclip` | docs |  |
| `IconPaw` | `paw` | registry |  |
| `IconPencil` | `pencil` | docs |  |
| `IconPhoto` | `image` | registry |  |
| `IconPin` | `pushpin` | registry, docs | Push pin. IconMCP pin is a map marker, and this repo has no IconMapPin. |
| `IconPinFilled` | `pushpin` | registry | Same outline as pushpin. IconMCP pin is a map marker. No IconMapPin in this repo, so pin is not generated. |
| `IconPlane` | `plane` | registry |  |
| `IconPlayerStop` | `stop` | registry |  |
| `IconPlus` | `plus` | registry, docs |  |
| `IconPresentation` | `presentation` | docs |  |
| `IconReceipt` | `receipt` | docs |  |
| `IconRefresh` | `refresh` | registry |  |
| `IconRoute` | `route` | docs |  |
| `IconRuler` | `ruler` | docs |  |
| `IconSearch` | `search` | registry, docs |  |
| `IconSearchFilled` | `search` | docs | Same outline. The pressed control carries the state. |
| `IconSelector` | `chevrons-up-down` | registry | Joey picked chevrons-up-down. chevron-up-down has a middle bar. caret-up-down was the other option. |
| `IconSend` | `send` | registry |  |
| `IconSettings` | `settings` | docs |  |
| `IconShare` | `share` | docs |  |
| `IconShoppingCart` | `cart` | docs |  |
| `IconSourceCode` | `code-block` | registry | code-block, the code block button. code-off ranked first and means code hidden. |
| `IconSparkles` | `sparkles` | docs |  |
| `IconStack2` | `layers` | docs | layers, the overlay group. Searching stack2 returned folders. |
| `IconStar` | `star` | registry |  |
| `IconStarFilled` | `star` | registry, docs | Same outline as star. filled paints it. Rating. |
| `IconStrikethrough` | `strikethrough` | registry |  |
| `IconSun` | `sun` | docs |  |
| `IconSunFilled` | `sun` | docs | Same outline. The pressed theme control carries the state. |
| `IconTag` | `tag` | docs |  |
| `IconTextWrap` | `wrap-text` | registry |  |
| `IconTrash` | `trash` | docs |  |
| `IconTruck` | `delivery-van` | docs | truck uses a luminance mask. delivery-van is the clean delivery vehicle. |
| `IconUnderline` | `underline` | registry, docs |  |
| `IconUpload` | `upload` | registry, docs |  |
| `IconUser` | `user` | docs |  |
| `IconUserCircle` | `user-circle` | docs |  |
| `IconUserFilled` | `user` | docs | Same outline. The active item carries the state. |
| `IconUserPlus` | `user-plus` | docs |  |
| `IconUserQuestion` | `anonymous-user` | docs | anonymous-user for an unassigned person. question-mark is only the mark. |
| `IconUsers` | `users` | docs |  |
| `IconUsersGroup` | `user-group` | docs |  |
| `IconVideo` | `video` | registry |  |
| `IconWorld` | `globe` | docs |  |
| `IconX` | `close` | registry, docs |  |
