# @werewolf-ui/svelte

Private workspace that type checks and tests the Svelte components in `registry/werewolf/svelte/`. It is not published: like the React components, the Svelte ones are copied into an app.

The components are written for Svelte 5 with runes (`$props`, `$state`, `$derived`, `$bindable`). Svelte 4 is not supported.

## How a Svelte component is laid out

- One folder per component under `registry/werewolf/svelte/ui/<name>/`, named like the React file (`ui/button.tsx` becomes `svelte/ui/button/`).
- `index.ts` exports every part (`Button`, `CardHeader`), its class recipes (`buttonVariants`, `cardHeaderClassName`) and its prop types. The classes are the React component's classes, copied with their comments. Each part is one `.svelte` file (`Button.svelte`, `CardHeader.svelte`) that imports them from `.`.
- `cn` and the field classes come from `registry/werewolf/lib/utils.ts` and `lib/field-surface.ts`, which import no framework, so React, Vue and Svelte share them.
- `svelte/lib/` holds what several Svelte parts share: `presence.svelte.ts` keeps a part mounted while its exit animation runs and marks what was on at the first render (`data-initial`), `indicator.svelte.ts` measures the item that the sliding seat of Tabs and ToggleGroup sits on, and `roving-focus.ts` moves focus between the items of a group with the arrow keys.
- Parts of one component talk through Svelte context, with a `Symbol` key exported from its `index.ts` (`tabsKey`, `buttonGroupKey`). The context holds getters, so a part reads the root's current props.
- Focus, ARIA, portals, positioning and dismissal for overlays (Tooltip, Dialog, AlertDialog, Popover) come from the `bits-ui` primitives, as the React parts use their own primitives. Where the primitive renders other markup than React's, the part renders its own element from the primitive's `child` snippet (DialogTitle is an `<h2>`, DialogDescription a `<p>`). Toggles and groups (Checkbox, Switch, Toggle, Tabs, RadioGroup, ToggleGroup, Accordion, Collapsible) are plain elements with the same roles, states and keys.
- Icons are Tabler's Svelte 5 icons, imported one file each (`import IconX from "@tabler/icons-svelte-runes/icons/x"`), so an app compiles only the icons it uses.

## The Svelte API follows the React one

- Props keep the React names and values (`variant`, `size`, `iconOnly`, `loadingText`). `className` is `class`; it merges through `cn`, so a class passed in replaces the conflicting default instead of stacking.
- A React prop that takes a node (`leadingIcon`, `title`, `description`, `action`) is a snippet prop with the same name: `{#snippet leadingIcon()}<IconPlus size={16} />{/snippet}`. Where React also takes plain text (`title`, `label`, `description`, `content`), the prop takes a string or a snippet. `children` is the default content, as in Svelte.
- Controlled state is a bindable prop with the React name: `bind:checked` (Switch, Checkbox), `bind:pressed` (Toggle), `bind:open` (Tooltip, Dialog, AlertDialog, Popover, Collapsible, ToolCall), `bind:value` (Input, Textarea, Tabs, RadioGroup, ToggleGroup, Accordion, Tokenizer, OtpInput, Rating, Counter, TimePicker, Checklist). The React `default<Prop>` props stay (`defaultChecked`), and so do the React callbacks (`onCheckedChange`, `onPressedChange`, `onValueChange`, `onOpenChange`).
- A callback prop keeps its React name: `onDismiss` (Alert), `onClear` (Input), `onRemove` (Token), `onCopy` (CopyButton), `onPageChange` (Pagination, with `bind:page`), `onComplete` (OtpInput). DOM events are Svelte's own attributes (`onclick`), passed to the element that takes them.
- Attributes (`aria-label`, `aria-describedby`, `id`, `name`, `placeholder`) pass through to the element React puts them on: the `<input>` for Input, the button for Checkbox and Switch.
- A React prop that takes a list of elements takes a list of props instead: AvatarStack gets `avatars={[{ name, src }]}`, with an optional `avatar` snippet to draw each one. ButtonGroup passes its `variant` and `size` to the Buttons inside through context, as the React one does.
- Checklist takes each task's action as a snippet in its item: `{#snippet invite()}<Button size="sm">Invite</Button>{/snippet}` and `items={[{ id: "invite", label: "Invite your team", action: invite }]}`. BottomNavItem's `icon` and `activeIcon`, ConversationListItem's `avatar` and TimelineItem's `icon` and `avatar` are snippet props.
- Timeline can't count its children before they render, so each TimelineItem finds out it is the last once it is on the page. Set `last` on the final item yourself when the page is rendered on the server, so it draws no line from the start.
- MarkSwap (`svelte/lib/mark-swap.svelte`) keeps every mark it has shown mounted and draws each one again from its name: `<MarkSwap mark={status}>{#snippet children(mark)}…{/snippet}</MarkSwap>`, so the old icon fades out as the new one fades in.
- FieldControl hands the field's id, name, state and messages to its control through a `child` snippet: `<FieldControl>{#snippet child({ props })}<Input {...props} />{/snippet}</FieldControl>`. A snippet can't be read before it renders, so FieldDescription and FieldError check their text once mounted: with no text (`{error}` while `error` is `""`) they render nothing, as in React. On the server they render, so a message the server knows shows before the page runs.
- Select's list opens below its trigger (the Svelte primitive has no list laid over the trigger), and SelectValue shows the chosen option's words once the list has drawn it; before that it shows the value, so give options values that read as their words, or a `textValue`.
- SheetContent can't read its children apart, so the header and the footer that stay put are snippet props: `{#snippet header()}<SheetHeader>…</SheetHeader>{/snippet}` and `{#snippet footer()}…{/snippet}`; the children are the body, which scrolls.
- Slider and the Toolbar's arrow keys are written here, with no primitive: the thumbs sit in positioned wrappers as in React, and a ToggleGroup inside a Toolbar leaves the keys and the Tab stop to the toolbar (`svelte/lib/composite-focus.svelte.ts`).
- React's `asChild` is a `child` snippet that gets the attributes to spread on its own element: `{#snippet child({ props })}<a href="/docs" {...props}>Docs</a>{/snippet}` on Button, Link, BreadcrumbLink, HoverCardTrigger and the triggers and closes of Dialog, AlertDialog and Popover. A Tooltip wraps its trigger the same way. SvelteKit routes a plain `<a href>`, so a route link needs no `child`.

## Tests

`npm test -w @werewolf-ui/svelte` runs `svelte-check` and Vitest. A test writes the Svelte code an app would write, `sv(ui("button", "Button"), '<Button variant="secondary">Save</Button>')`, which `test/helpers/parity.ts` compiles from `test/.generated/` and mounts in jsdom. It renders the React component with the same props and compares every element that has a `data-slot`: its tag, its classes, its ARIA and data attributes, and the text. Ids differ by design, so `aria-labelledby` and `aria-describedby` are compared by the part they point at. The empty marks a primitive puts on its parts (`data-tooltip-trigger`) are hooks, not state, and are left out. A change to a React component's classes fails here until the Svelte copy matches.

`apps/docs/test/registry-classes.test.ts` checks the Svelte folders like the React files: every class resolves against the Werewolf Tailwind theme, and spacing, opacity and z-index come only from their tokens.
