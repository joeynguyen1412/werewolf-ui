# Shared interaction logic for Werewolf UI

Status: complete (2026-12-25). Evidence: [NumberInput press and hold](../evidence/number-input-machine.md), [editing](../evidence/number-input-editing.md), [scrubbing](../evidence/number-input-scrubbing.md), [SortableList](../evidence/sortable-list-reordering.md), [Combobox](../evidence/combobox-selection.md).

Roadmap, based on `cc24ea6c` and revised with the results of the NumberInput pilot. [Phase A](2026-12-25-number-input-machine.md) is accepted and merged ([#715](https://github.com/joeynguyen1412/werewolf-ui/pull/715)). On 2026-12-25 Joey commissioned the remaining rows of the queue, in the order B3, B1, B2, C5, C1. B3 is done. All rows are done, and so are the [C5 follow-up](../evidence/sortable-list-reordering.md#follow-up), accepted and merged ([#738](https://github.com/joeynguyen1412/werewolf-ui/pull/738)), the [C1 follow-up](../evidence/combobox-selection.md#follow-up), accepted and merged ([#739](https://github.com/joeynguyen1412/werewolf-ui/pull/739)), and [Escape in a Dialog](../evidence/sortable-list-reordering.md#escape-in-a-dialog).

## Goal

Complex interactions should behave the same in React, Vue and Svelte, and the installed source should stay small and easy to edit. A state machine is one way to get there, not the goal.

## What the pilot showed

- Running shared scenarios on the old code found defects in all three frameworks that no existing test covered. That was worth more than the shared code itself.
- The first version was a state machine. It added the same new defect to all three frameworks, because the behavior table missed a case. Shared logic shares its mistakes, so the scenarios have to come first.
- A plain helper passed the same scenarios as the corrected state machine, with fewer lines and about half the added size.
- One difference between frameworks sits outside the shared file, in how each adapter computes the next value.

So the main deliverable of this roadmap is a set of scenarios that all three frameworks run. Shared code follows only where the scenarios show a need, and a state machine only where a plain helper falls short.

## How each component is handled

1. **Write scenarios.** List starting state, events, elapsed time, expected callbacks, visible value, focus and ARIA. Include interruptions: cancel, leave and return, unmount, and `disabled`, `readOnly` or `value` changing halfway. Cover an app that accepts, rejects and delays a change.
2. **Run them on the current code** in all three frameworks, in the unit suites and in the browser playground. Record every result before editing.
3. **List what they show:** defects, and differences between frameworks. Mark each as intended, a defect or a decision for Joey.
4. **Choose the smallest fix.** In order of preference: fix the adapter in place, share a calculation, share a small helper, share a state machine. A state machine is justified only when several modes and their order matter and the simpler options fail a scenario or read worse.
5. **Stop if there is nothing to fix.** The scenarios stay as regression tests. That is a complete result.

## Work queue

| ID | Requires | Deliverable | Days |
| --- | --- | --- | ---: |
| A | None | [NumberInput press and hold](2026-12-25-number-input-machine.md). Accepted and merged. | 3–5 |
| B3 | A accepted | Done: [scenario runner and size measurement](../../.claude/skills/verify/interaction-scenarios.md) for any component, in all three frameworks. | 2–3 |
| B1 | B3 | Done: [NumberInput editing and validation](../evidence/number-input-editing.md). Accepted and merged ([#720](https://github.com/joeynguyen1412/werewolf-ui/pull/720)). | 2–4 |
| B2 | B1 | Done: [NumberInput scrubbing](../evidence/number-input-scrubbing.md). Fixed in the three adapters, with no new shared file. Accepted and merged ([#724](https://github.com/joeynguyen1412/werewolf-ui/pull/724)). | 3–5 |
| C5 | B3 | Done: [SortableList reordering](../evidence/sortable-list-reordering.md). Fixed in the three adapters, with no new shared file. Accepted and merged ([#728](https://github.com/joeynguyen1412/werewolf-ui/pull/728)). What it left is in [its follow-up](../evidence/sortable-list-reordering.md#follow-up), accepted and merged ([#738](https://github.com/joeynguyen1412/werewolf-ui/pull/738)). | 2–3 |
| C1 | B3 | Done: [Combobox query, highlight and selection](../evidence/combobox-selection.md). Fixed in the adapters, Angular included, with no new shared file. Accepted and merged ([#736](https://github.com/joeynguyen1412/werewolf-ui/pull/736)). | 3–5 |

Days are rough engineering estimates including QA, for one engineer working in order. They assume a fix is needed, so a row that stops at step 5 costs less. B and C together are 12 to 20 days if every row goes the whole way. Re-estimate after A and again after C5.

### What all the rows showed

- Every row that ran scenarios on existing code found real defects that no test covered: the pilot, B1, B2, C5 and C1.
- Only the pilot needed a shared file, and a plain helper was enough there. B1, B2, C5 and C1 were fixed in the adapters. No row needed a state machine.
- Frameworks often shared a defect. Differences between them came from how each one holds state and reads its children, which shared logic would not have removed.
- Unit suites miss what only a browser does: blur of a removed or disabled field, scrolling, pointer events on disabled elements, popup layers and microtasks between two listeners.
- The 300 byte limit can bind (C5 ended 1 byte under it in Vue) and did not in C1.

### Open

No approved item is open. [Escape in a Dialog](../evidence/sortable-list-reordering.md#escape-in-a-dialog), the last one, is done. The [C1 follow-up](../evidence/combobox-selection.md#follow-up) carried out Joey's answers to [the C1 questions](../evidence/combobox-selection.md#decisions-for-joey) and installs one version of the React popup layer package.

Found on the way and not part of this roadmap: [what the C1 follow-up left](../evidence/combobox-selection.md#left-open) and the other [C1 follow-ups](../evidence/combobox-selection.md#found-and-left-for-follow-up).

IDs match the first version of this roadmap, so existing references still work.

### Not scheduled

| Components | Why they wait |
| --- | --- |
| Command, ResizablePanels, ColorPicker | Likely to have order-dependent rules. None is commissioned. |
| OTPInput, Tokenizer | They look simple enough for tests alone. Write scenarios if a defect is reported. |
| Sheet, Sidebar, DropdownMenu, Toast, Carousel, MessageList, FileUpload, Composer, Tree, DatePicker, TimePicker | No evidence of a shared problem yet. Audit one when a defect or a difference between frameworks is found. |
| Everything else | Out of scope. Static components, simple toggles and CSS hover or focus do not need this. |

Generated diagrams, behavior metadata in specs, new agent actions and shared rules for native code are also not scheduled, and have no estimate. Review them after C, with the evidence collected by then. Each needs its own proposal.

## Rules for shared code

- Put it in `registry/werewolf/lib/`, named after the component, and list it in that component's files in `registry.json`. Regenerate the Vue and Svelte registries. Add no runtime dependency, global instance or public event API.
- Give every interaction one owner. Check the existing focus, selection, popup, presence and pointer helpers first, and leave alone what they already handle well.
- The shared part decides what happens. The adapters keep framework state, callbacks, DOM focus, pointer capture, animation and ARIA.
- Pointer, keyboard and agent actions go through the same checks.
- Stop timers and listeners on unmount and when a prop makes the control unavailable. Read nothing from the browser at import time.
- Keep props, events, slots, snippets, form behavior and DOM attributes as they are. Leave visual `states` and `tokens.states` in `components/spec.schema.json` unchanged.
- Extract infrastructure common to several components only after two of them need the same thing.

## Evidence and gates

Each row records the base commit, tool versions, the scenario results before and after, and what was not tested. A change moves to review when:

- All scenarios pass in all three frameworks, or a remaining difference is listed and accepted by Joey.
- It fixes at least one recorded defect or removes at least one unintended difference, and adds none. Fewer lines alone is not enough.
- Each framework grows by at most 300 gzip bytes over its own base. A larger increase needs a stated reason and Joey's approval.
- The simpler options from step 4 were considered, and the record says why they were not enough.
- A fresh app in each framework installs and builds the component, with no new dependency.
- Existing tests are kept, `npm run check:comments` and `npm run verify` pass, and the matching routes in `.claude/skills/verify/SKILL.md` were run.

For continuous gestures, also compare render counts and frame times under the same input. Never infer runtime speed from bundle size.

Stop and report when a gate fails, two owners handle the same interaction, or an adapter becomes harder to read than before.

## Working on a row

Follow AGENTS.md for worktrees, approvals and merging. Keep one component per PR, link the row and the evidence, and check open PRs for overlap first. To roll back, revert the component together with its registry files, regenerate, and keep the scenarios. Approved decisions go in the private decision log.
