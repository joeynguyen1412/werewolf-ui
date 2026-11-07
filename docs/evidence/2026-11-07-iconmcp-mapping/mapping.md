# IconMCP mapping

Date: 2026-11-07. Step 1 review for Joey. No import has been swapped.

A statement-at-a-time recount of `import { ... } from "@tabler/icons-react"` finds **153** icons. **73** of those names are used in `registry/`, **80** only in `apps/docs`. **42** registry files and **41** docs files have that import. `apps/docs/lib/code-samples.ts` names the package in a dependency string and imports no icon. `IconExternalLink` (`registry/werewolf/ui/link.tsx`), `IconMenu2` (`registry/werewolf/ui/navbar.tsx`) and `IconArrowLeft` (`apps/docs/lib/example-scope.ts`) are in this recount and in the manifests (`external-link`, `menu`, `arrow-left`).

12 names end in `Filled`. They collapse onto 141 outline names: 69 generated into `registry/werewolf/lib/icons.json` and 70 into `apps/docs/lib/icons.json`. `eye-off` and `truck` are the two names with no drawing yet. `star` and `heart` are the only `"fillable": true` entries.

Search used IconMCP `search_icons` by meaning. The IconMCP name below is the one in the manifest. A note flags a poor or adjusted match.

`eye-off` and `truck` are not in the generated files. Both drawings knock a stroke out of the body with a luminance mask (`defs` and `mask`) painted `#fff` and `#000`. The generator's allow list has no mask and no hex color, and a failed drawing with nothing committed is left out rather than redrawn. The comparison sheet still shows IconMCP's original SVG.

## Step 2: example strings

These files name icons inside example strings. Step 2 renames the strings in the same pass as the imports. `apps/docs/lib/example-scope.ts` is what renders them: 55 icon entries, all among the 153. The 51 names that appear as `<Icon... />` in the strings below are already in the manifests, so this pass adds no new drawing. `IconTruck` is one of the 55 scope entries and is the truck drawing the validator rejected.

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

## Poor matches

These stay on the closest drawing. The options sheet shows two or three alternatives at 16px and 20px, in dark and light.

| Tabler | In the manifest | Options on the sheet | Why it is poor |
| --- | --- | --- | --- |
| `circle-dot` | not imported in this repo | `radio-button`, `radio-button-checked`, `arrow-right-circle-dot` | `radio-button` is an empty circle. `radio-button-checked` is the circle with a dot. |
| `timeline` | not imported in this repo | `timeline`, `line-chart`, `strategy-timeline` | `timeline` is a list with dots, not a line over time. |
| `IconDots` | `more-horizontal` | `more-horizontal`, `page-dots`, `ellipsis-circle` | Three dots, faint at a 1.25px stroke. |
| `IconSelector` | `chevron-up-down` | `chevron-up-down`, `chevrons-up-down`, `caret-up-down` | `chevron-up-down` has a middle bar. |
| `IconBorderCornerSquare` | `sharp` | `sharp`, `corner-up-right` | No square-corner icon. `sharp` is a sharpness mark. |
| `IconBorderCornerRounded` | `square-rounded` | `square-rounded`, `corner-radius` | A rounded square, not the corner control on the radius picker. |
| `IconBorderCornerIos` | `corner-radius` | `corner-radius`, `square-rounded` | No squircle. The search is weak. |
| `IconBorderCornerPill` | `pill` | `pill`, `corner-radius` | A capsule, not a corner. |
| `IconForms` | `lead-form` | `lead-form`, `text-input`, `select-box` | Weak hit. The category icon wants a generic form. |

## Checklist and MessageActions

| Place | Off | On, in the manifest | Other option |
| --- | --- | --- | --- |
| Checklist, completed | `circle-dashed` (`IconCircleDashed`) | `circle-check` (`IconCircleCheck`) | `check` |
| MessageActions, pinned | `pin` | `pin`, with the pinned label | `pushpin`, `message-pin` |

`pin` is two shapes, so it cannot join the fill list: filling it would paint the inner detail. `pushpin` is also two shapes. `star` and `heart` are each one closed path, which is why they take `filled`.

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
- `IconForms` -> `lead-form`. Weak. lead-form is the top hit for form. Options: text-input, select-box.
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
- `IconPinFilled` -> `pin`. Outline pin, plus the pinned label. pin is two shapes, so it cannot join the fill list.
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
| `IconArrowBackUp` | `undo` | registry |  |
| `IconArrowDown` | `arrow-down` | registry |  |
| `IconArrowForwardUp` | `redo` | registry |  |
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
| `IconBorderCornerIos` | `corner-radius` | docs | Poor. No squircle corner. corner-radius is the only radius icon, and the search is weak. |
| `IconBorderCornerPill` | `pill` | docs | Poor. pill is a capsule, not a corner. |
| `IconBorderCornerRounded` | `square-rounded` | docs | Poor. square-rounded is one rounded square, not a corner control. |
| `IconBorderCornerSquare` | `sharp` | docs | Poor. sharp is a sharpness mark, not a square corner. |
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
| `IconDots` | `more-horizontal` | registry, docs | Poor. more-horizontal is three dots and reads faint at 1.25. Options: page-dots, ellipsis-circle. |
| `IconDownload` | `download` | docs |  |
| `IconExternalLink` | `external-link` | registry |  |
| `IconEye` | `eye` | registry, docs |  |
| `IconEyeFilled` | `eye` | docs | Same outline. The selected state is the control around it. |
| `IconEyeOff` | `eye-off` | registry | Not generated. Luminance mask with `#fff` and `#000`, which the validator rejects. |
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
| `IconForms` | `lead-form` | docs | Weak. lead-form is the top hit for form. Options: text-input, select-box. |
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
| `IconPin` | `pin` | registry, docs |  |
| `IconPinFilled` | `pin` | registry | Outline pin, plus the pinned label. pin is two shapes, so it cannot join the fill list. |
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
| `IconSelector` | `chevron-up-down` | registry | Poor. chevron-up-down has a middle bar. Options: chevrons-up-down, caret-up-down. |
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
| `IconTruck` | `truck` | docs | Not generated. Same mask as eye-off: the wheels are knocked out of the body with a luminance mask the validator cannot keep. |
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
