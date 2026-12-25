# State machines for Werewolf UI

Proposed roadmap, based on `cc24ea6c`. Start here before taking a component. Only the [NumberInput step button experiment](2026-12-25-number-input-machine.md) is commissioned for implementation. Joey reviews its evidence before any expansion. Estimates are engineering days including QA, with one engineer working sequentially. Re-estimate after the first two components.

## Goal and boundaries

Make complex interaction rules consistent across web frameworks while keeping installed source small and editable. Reuse a machine when multiple adapters repeat an event sequence with timing, cancellation, rollback or several mutually exclusive modes. Prefer a shared calculation when ordering does not matter. Keep static components, CSS hover and focus, styling, simple toggles and platform conventions as they are.

Before claiming a task, read AGENTS.md, DESIGN.md, the component spec, current tests, the matching framework folders and shared behaviors. Check open work for overlap. Use a worktree per branch from current main. Link the predecessor, name the owned interaction and list affected files in the draft PR. Keep one component per PR unless a tested helper is an independent prerequisite. Coordinate generated registry changes by regenerating on the latest base. Follow the repository approval rules for publication and merge. Never mark a task complete based on this plan alone.

## Architecture and ownership

- Keep one domain-specific TypeScript module in `registry/werewolf/lib/<name>-machine.ts` for each component that passes the audit. Include it in that component's registry files. Check both framework generators before editing them. Import only the code needed by the installed component. Keep existing consumer props, events, snippets, slots, form behavior and DOM attributes.
- Describe mutually exclusive modes with a discriminated union. Keep values, draft strings, active IDs and pointer IDs in context. Separate independent concerns such as validation and dragging. Derive flags from authoritative data. Write down ignored events and what happens when props change during a gesture.
- A pure transition takes a snapshot and a typed event and returns the next snapshot and any requested work. Guards and calculations must be deterministic. A local owner executes timers, invalidates stale work and disposes resources on teardown. No mutable global instance, browser reads at import time or effects during render. Extract common infrastructure only after two migrations show the same need.
- Adapters own framework reactivity, latest callbacks, controlled updates, DOM focus, composition, pointer capture, animation and ARIA bindings. Send user intents through the same guards for pointer, keyboard and agent actions. In controlled mode the parent owns the committed value. A request can be ignored or delayed. Test both outcomes.
- Inventory existing focus, selection, popup, presence and pointer helpers first. Assign each responsibility to one owner. Keep dismissal, focus trapping and keyboard handling with existing primitives where they already work. Exclude high-frequency geometry from reactive snapshots unless measurements justify it.
- Keep visual `states` and `tokens.states` in `components/spec.schema.json` unchanged. Start with executable TypeScript and shared scenario fixtures. Avoid a second hand-maintained transition table in production. No new runtime package, global interpreter, public event API or schema version in the pilot.

## Work queue and dependencies

Each row is a handoff. Begin with the first approved row whose prerequisites have landed. Each row needs the review evidence below. A skip with documented evidence is a valid audit outcome.

| ID | Requires | Deliverable and completion case | Days |
| --- | --- | --- | ---: |
| A | Baseline | [NumberInput press and hold](2026-12-25-number-input-machine.md). Compare all three builds, tests, installs and interactions. Stop for review. | 3–5 |
| B1 | A accepted | Finish NumberInput editing and validation. Cover localized drafts, clear once, blur vs Enter, invalid values and parent updates. | 2–4 |
| B2 | B1 | Isolate scrubbing. Test Escape restores draft, pointer cancellation keeps the new value, RTL, bounds, modifiers and read-only mid-drag. | 3–5 |
| B3 | A accepted | Establish reusable scenario runner, measurement instructions and adapter conventions from evidence. Verify clean installs, SSR and teardown. | 2–3 |
| C1 | B1–B3 | Combobox query, highlighted ID and committed selection. Check composition, filtering, Escape and controlled open with popup focus ownership unchanged. | 3–5 |
| C2 | C1 | Command navigation and filtering. Cover empty results, disabled rows, repeated keys and immediate opening. | 2–3 |
| C3 | B3 | OTPInput focus, paste, deletion and one completion callback. | 1–2 |
| C4 | B3 | Tokenizer draft, creation, selection and removal. Test composition and two consecutive Backspaces. | 2–3 |
| C5 | B3 | SortableList reorder. Cover pointer cancellation, keyboard rollback and children changing during drag. | 2–3 |
| C6 | C5 | ResizablePanels constraints, keyboard steps and pointer cleanup. Reuse only proven shared drag rules. | 2–3 |
| C7 | B2, B3 | ColorPicker draft and drag synchronization. Check invalid text, committed color and pointer throughput. | 3–4 |
| D | Review of C | Audit second wave below. Rank by actual defects and duplicated transitions. Migrate only approved candidates. | 20–35 |
| E | Two accepted C components | Evaluate scenario tooling, optional behavior metadata, docs and agent integration. | 10–17 |
| F | E contract review | Native feasibility spike and cost estimate for a single portable rule. | 5–8 |

A through C total 25–40 days. D through F add 35–60 days if approved. A full native generator is outside these estimates. Independent rows may proceed separately after approval. Keep shared infrastructure and schema edits with a single owner at a time.

### Second wave audit

| Candidates | Inspect before scheduling |
| --- | --- |
| Sheet, Sidebar, DropdownMenu, Toast | Gesture interruption, nested dismissal, queue or exit timing. Skip rules already owned by primitives. |
| Carousel, MessageList | Pause and resume, user scroll intent, unread state and incoming items. Keep layout measurement local. |
| FileUpload, Composer | Drop validation, cancellation, composition and action availability. Leave network policy to consumers. |
| Tree, DatePicker, TimePicker | Selection anchors, draft vs commit, range boundaries and keyboard focus. |

Defer Dialog, Popover, Tooltip, Select, Tabs, Slider, Accordion, Switch and Checkbox until a concrete gap appears. Exclude presentational elements such as Badge, Card, Label and Skeleton.

## Tooling and platform milestones

1. **E1, scenarios.** Keep fixtures in test code. Each trace names initial props, events, elapsed time, expected callbacks, visible values, focus and ARIA. Run against the core and each adapter. Track reachable edges and both outcomes of guards. Bound loops with representative values. Add generated paths only when they find cases missing from the manual suite.
2. **E2, specs and docs.** Prototype a diagram from the same executable model or validated traces. Label partial diagrams. If machine-readable metadata is justified, propose a separate optional versioned behavior field, schema validation, backward compatibility tests, catalog packaging, EN and VI documentation and sitemap updates. Reject drift in CI before publishing metadata. Seek approval for public changes.
3. **E3, agent integration.** Audit `agent-core.ts`, the framework controls and `packages/mcp/`. Expose only approved semantic actions and safe observable state. Never export raw drafts, private user data, timer handles or direct state mutation. Test disabled, stale and unauthorized requests, and parity with a user gesture. Keep existing clients working when metadata is absent.
4. **F, native.** Select a component already generated for both platforms. Compare a portable selection or validation trace in SwiftUI and Compose with web. Keep native focus, gestures, haptics and accessibility local. Verify native fixtures, compiles and snapshots. Report gaps and propose a separate decision before changing code generation.

## Evidence required for each component

- Record the base SHA, tool versions, entry points, current ownership, event table and observed defects. Run identical measurements on both revisions with the same lockfile. Report raw and gzip bytes per framework, installed files, transitive dependency counts and duplicated rules removed. For continuous gestures measure render counts and frame times under the same input trace. Never infer runtime speed from bundle size or unit test duration.
- Exercise controlled, uncontrolled and external updates, interrupted gestures, repeated use, multiple instances and unmount. Check keyboard, touch, focus, assistive semantics and reduced motion where relevant. Capture newly exposed failures against the base. Preserve existing checks and document any intentional behavior change.
- Regenerate with `npm run registry -w @werewolf-ui/vue` and the Svelte equivalent. Run `npm run check:comments`, `npm run verify` and the relevant browser and fresh-install routes in `.claude/skills/verify/SKILL.md`. Record exact counts, limitations and links to reproducible evidence.
- Require zero new runtime dependencies, no regression in public behavior, a working installed import graph and at most 1,024 additional gzip bytes per framework per pilot component. Stop if the same interaction has two owners, the adapter grows harder to maintain or a gate fails. Compare a shared function or fixture-only approach before expanding.
- For rollback, revert the component change with its registry files, regenerate and rerun the same traces. Keep independent regression tests. Document recovery for already installed copies before release. Update the handoff with PR, commit, measured deltas, unresolved risks and next approved ID. Record approved design decisions in the private decision log following AGENTS.md.
