# @werewolf-ui/vue

Private workspace that type checks and tests the Vue components in `registry/werewolf/vue/`. It is not published: like the React components, the Vue ones are copied into an app.

## How a Vue component is laid out

- One folder per component under `registry/werewolf/vue/ui/<name>/`, named like the React file (`ui/button.tsx` becomes `vue/ui/button/`).
- `index.ts` exports every part (`Button`, `CardHeader`), its class recipes (`buttonVariants`, `cardHeaderClassName`) and its prop types. The classes are the React component's classes, copied with their comments. Each part is one `.vue` file (`Button.vue`, `CardHeader.vue`) that imports them from `.`.
- `cn` and the field classes come from `registry/werewolf/lib/utils.ts` and `lib/field-surface.ts`, which import no framework, so React and Vue share them.
- Focus, ARIA, portals and dismissal for interactive parts come from the `reka-ui` primitives, as the React parts use their own primitives.
- Chart draws with the React chart code. `npm run chart-lib -w @werewolf-ui/vue` writes `registry/werewolf/vue/lib/chart/` from `registry/werewolf/lib/chart/`: JSX becomes `createElement` calls, which `vue/lib/chart/h.ts` turns into Vue nodes, and React types become Vue types. Edit the React files and run it again; the tests fail while the Vue copy is out of date.

## The Vue API follows the React one

- Props keep the React names and values (`variant`, `size`, `iconOnly`, `loadingText`), written in kebab case in templates. The spec in `components/<name>.spec.json` and the props table on the docs page describe both.
- `className` is `class`. It merges through `cn`, so a class passed in replaces the conflicting default instead of stacking. A class prop for an inner part drops the `Name` too: `overlayClass` (Dialog), `contentClass` (RichTextEditor). RichTextEditor takes `maxlength` and `autofocus` under their HTML names, as Textarea takes `maxlength`.
- A React prop that takes a node (`leadingIcon`, `title`, `description`, `action`) is a slot with the same name in kebab case (`#leading-icon`, `#title`). When React also takes plain text there (`title`, `label`, `description`), the Vue component takes it as a string prop too.
- Controlled state uses `v-model:<prop>` with the React prop name: `v-model:checked` (Switch, Checkbox, DropdownMenuCheckboxItem), `v-model:pressed` (Toggle), `v-model:open` (Tooltip, Dialog, AlertDialog, Popover, Collapsible, HoverCard, Sheet, Select, ToolCall, Combobox, DropdownMenu, DropdownMenuSub, CommandDialog, Toast, SidebarGroup, ColorPicker), `v-model:collapsed` (SidebarProvider), `v-model:hiddenSeries` (Chart), `v-model:search` (Command), `v-model:value` (Tabs, RadioGroup, ToggleGroup, Accordion, Select, Slider, Checklist, Rating, Counter, OtpInput, Tokenizer, Composer, TableSelection, FileUpload, TimePicker, SortableList, Combobox, NumberInput, DropdownMenuRadioGroup, Tree, PhoneInput, SidebarProvider, ColorPicker, Calendar, DatePicker, RichTextEditor), `v-model:expanded` (Tree), `v-model:country` (PhoneInput), `v-model:index` (Carousel), `v-model:selected` (MessageList, ListItem), `v-model:selection-mode` (MessageList), `v-model:wrap` (CodeBlock), `v-model:page` (Pagination). The React `default<Prop>` props stay (`default-checked`). Input and Textarea also take a plain `v-model`, as Vue forms expect.
- A callback prop is an event: `onDismiss` is `@dismiss`, `onClear` is `@clear`, `onCopy` is `@copy`. Token shows its remove button when it has a `remove-label`, and emits `@remove`; AttachmentPreview shows its remove button when something listens to `@remove`; OtpInput emits `@complete`; ColorPicker emits `@commit` on release, as React calls `onValueCommit`; `toast()` takes its action as a render function, `action: () => h(ToastAction, { altText }, () => "Undo")`; a MessageBubble shows Retry when something listens to `@retry` and makes its reactions toggle buttons when something listens to `@reaction-toggle`; a completed Stepper step is a button that emits `@step-select`; a ListItem is a button when something listens to `@press`; CodeBlock emits `@copy`; EmojiPicker emits `@emoji-select`; FileUpload emits `@files-add` and `@remove`, and shows retry buttons when something listens to `@retry`; ResizablePanelGroup emits `@layout`; each MessageActions button shows when something listens to its event (`@react`, `@reply`, `@forward`, `@pinned-change`, `@select`); Composer emits `@submit` and `@typing-change`, shows its stop button when something listens to `@stop` and its cancel-reply button when something listens to `@cancel-reply`; a TableHead with `sortable` is a button that emits `@sort`; a DropdownMenu item emits `@select` when chosen (`event.preventDefault()` keeps the menu open); ContextMenu emits `@update:open`; Tree emits `@action` on Enter or a double click. A node a React item array carries (a Checklist task's `action`, a Stepper step's `icon`) is a scoped slot that gets the item (`#action="{ item }"`). BottomNavItem takes its two icons as `#icon` and `#active-icon`, and a DropdownMenuItem or DropdownMenuSubTrigger its icon as `#leading-icon`. Combobox reads its options from ComboboxItem and ComboboxGroup in its default slot, as React reads its children, Tree reads its nested TreeItems the same way, Command reads CommandItem, CommandGroup and CommandSeparator (a CommandItem emits `@select`, takes its icon as `#leading-icon` and its shortcut as a prop or `#shortcut`), and NavbarMenu puts its NavbarLinks in the submenu and anything else (an icon) in its trigger; a TreeItem takes its icon as `#icon`, and its `label` and `trailing` as props or slots. MessageList draws each typing user's avatar with `#typing-user-avatar="{ user }"`, and a List swipe action takes its icon as a component (`icon: IconTrash`).
- `aria-label`, `aria-labelledby` and `aria-describedby` work as attributes, as in React.

## Tests

`npm test -w @werewolf-ui/vue` runs `vue-tsc` and Vitest. Each test renders the React component and the Vue one with the same props on the server and compares every element that has a `data-slot`: its tag, its classes, its ARIA and data attributes, and the text. Ids differ by design, so `aria-labelledby` and `aria-describedby` are compared by the part they point at, and a generated id on an element with no `data-slot` counts as the same on both sides. A change to a React component's classes fails here until the Vue copy matches.

`apps/docs/test/registry-classes.test.ts` checks the Vue folders like the React files: every class resolves against the Werewolf Tailwind theme, and spacing, opacity and z-index come only from their tokens.

## On the docs pages

The Code tab of a component page prints the Vue code from the same tree as the React code (`apps/docs/lib/vue-code.ts`), using the part names in `registry/werewolf/vue/parts.json`, which `npm run registry` writes beside `registry.json`. A cell that needs a script of its own (state, handlers) shows React. Chart sample data is declared in the script, as the React code declares it. `test/docs-code.test.ts` renders every printed cell with the real Vue components and compares it with the React render.

## Installing

`npx werewolf-ui add <name>` in a Vue 3 or Nuxt app installs the Vue folder and the shared files it needs, with imports rewritten to the app's aliases. `npm run registry -w @werewolf-ui/vue` rebuilds `registry/werewolf/vue/registry.json` from the folders; the tests fail while it is out of date.

## Not in Vue yet

- AgentBridge registration (the React components register through `lib/agent-control.ts`).
- `asChild` on BottomNavItem and ConversationListItem, which React uses for router links. In Vue they render a plain `a` with `href`.
