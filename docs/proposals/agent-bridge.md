# Agent bridge

Status: Built 2026-11-25 at Joey's request (expanded 2026-11-29 to all ten initial controls: Input, Textarea, Select, Switch, Checkbox, RadioGroup, Slider, Tabs, Combobox, DatePicker; 2026-12-11 Button, Toggle and ToggleGroup, then Dialog, AlertDialog, Sheet, DropdownMenu, Toast, Stepper, Rating, Accordion and Command, then NumberInput, Counter, TimePicker, Composer and Tokenizer, then ContextMenu, Collapsible, Tree, SortableList and navigation links, then more links and buttons, `data-agent-control`, `data-agent-risk`, CSS-hidden elements and a busy wait in `operate_page`, see [DECISIONS](../DECISIONS.md)), pending review. Written 2026-11-14 with the shared keyboard behaviors work ([spec](../specs/2026-11-14-shared-behaviors-design.md)). The code is `registry/werewolf/lib/agent-bridge.ts`, `registry/werewolf/lib/agent-control.ts`, `packages/cli/src/page-bridge.mjs` and the MCP tool `operate_page`; where it differs from this proposal is listed in [DECISIONS](../DECISIONS.md) under 2026-11-25.

Question: should interactive Werewolf components describe themselves to an agent that is working on a running page, so the agent reads state and acts through the components instead of through screenshots and clicks?

## Problem

An agent that works on a Werewolf UI today reads the page through a screenshot or the accessibility tree and then clicks, types and presses keys. That is slow, it costs many tokens per step and it is fragile: a moved button, a list that scrolls or a layer that closes on blur breaks the plan. The component already knows its name, its kind, its value and what can be done to it, and none of that reaches the agent in a stable form.

## Idea

Interactive components register themselves with an optional page-level bridge, the `WerewolfAgentBridge` provider.

Each registered component reports:

- a stable name, taken from its accessible label;
- the component kind (Input, Switch, Select, Tabs and so on);
- the current state: value, checked, open, selected, disabled, invalid;
- the named actions it accepts: `setValue`, `toggle`, `open`, `close`, `select`.

The bridge exposes two calls:

- `snapshot()` returns the registered components as JSON, in page order.
- `invoke(name, action, args)` runs the action through the component's normal change handler, so controlled state, validation and `onValueChange` all run exactly as they do for a person. There is no second code path that skips the app's logic.

Where two components share a label, the name gets a stable suffix from its position in the snapshot, and the snapshot says so.

## Safety

- The app passes `allow(request)` to the provider and approves or refuses each action. With no `allow`, the bridge is read-only (`snapshot()` works, `invoke` refuses).
- Change handlers receive `source: "agent"` next to the usual arguments and can cancel the change.
- Nothing is exposed unless the provider is mounted. No provider, no registration, no snapshot.
- Password, payment and one-time-code fields are never registered, whatever the app passes. A field marked as sensitive by the app is left out the same way.
- Every call, allowed or refused, goes to an `onRequest` callback so the app can log it.

## Surfaces

- **MCP.** A new tool in `packages/mcp` reads the snapshot of a page on loopback and invokes actions on it, the way `check_page` opens loopback pages today. It would be the eighth tool. Loopback only, with the same guard as `check_page`.
- **Browser agent API.** The same snapshot and actions could be registered with the browser's own agent interface once that standard settles. The bridge is written so that adapter is a thin layer over `snapshot()` and `invoke()`.

## Cost

- Per component: a small registration call (name, kind, state, actions) wired to the component's existing change handler. First components: Input, Textarea, Select, Switch, Checkbox, RadioGroup, Slider, Tabs, Combobox, DatePicker (all ten now register through helpers in `registry/werewolf/lib/agent-control.ts` inside `@werewolf/utils`, keeping every component within the registry ceiling of 9).
  - `select` (SelectTrigger button): state `{ value, placeholder?, invalid, required, options }`, action `select({ value })`.
  - `slider` (primary thumb or range group): state `{ value: number[], min, max, step, orientation }`, actions `setValue({ value })`, `stepUp({ value? })`, `stepDown({ value? })`.
  - `combobox` (Combobox `<input>`): state `{ value, placeholder?, invalid, options }`, actions `select({ value })`, `clear()`.
  - `datepicker` (trigger button): state `{ mode: "single" | "range", value: YYYY-MM-DD | { from, to } | null, placeholder?, invalid }`, actions `setValue({ value })`, `clear()`.
- Bundle size when the provider is absent: zero beyond one context read. A test measures it and fails if a component pulls more.
- Tests: a snapshot test per component, an `invoke` test that goes through the change handler, a test that sensitive fields never register, and a test that a refused action changes nothing.
- Docs: one page, a section in the AI agents and MCP page, and a line in the design skill.
- Registry: the bridge is one new `registry:lib` item. Each component that adopts it adds that one item, so the registry ceiling of 9 in `packages/core/src/dependency-count.mjs` must be checked per component before it adopts.

## Open questions for Joey

1. Free core or Pro?
2. Which components first? The list above is a guess based on forms, which are the most common agent task.
3. Does the MCP tool ship in the next beta, or after the first components have adopted the bridge?
