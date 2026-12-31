# Interaction scenarios

A scenario is a short script a person could follow (press, wait, type, change a prop) with what they should see. A component's scenarios are data. The React, Vue and Svelte unit suites play them in jsdom, and the playground plays them again in Chromium with a real pointer and keyboard, also in CI (see [In CI](#in-ci)). NumberInput is the worked example.

## Add scenarios for a component

`<name>` is the registry name, such as `combobox`.

1. **Data:** `apps/docs/test/<name>-scenarios.json`.
2. **Unit suites:** one thin test per framework. Each mounts the component inside an app and calls `scenarioTests(data, mount)`:
   - `apps/docs/test/number-input-hold.test.tsx` uses `mountReact` (`apps/docs/test/helpers/mount-react.tsx`). The file starts with `// @vitest-environment jsdom`.
   - `packages/vue/test/number-input-hold.test.ts` uses `mountVue` (`packages/vue/test/helpers/scenarios.ts`).
   - `packages/svelte/test/number-input-hold.test.ts` uses `mountScenarios` (`packages/svelte/test/helpers/scenarios.ts`).
3. **Browser:** in `playground/examples/`, one scene per framework (`<name>.tsx`, `.vue`, `.svelte`) and `<name>.mjs`, which calls `runScenarios({ data, files })`. Copy the `number-input` files.
4. **Run them on the current code before changing it**, and record the result:
   ```sh
   node .claude/skills/verify/playground/examples/<name>.mjs
   (cd apps/docs && npx vitest run test/<name>)
   (cd packages/vue && npx vitest run test/<name>)
   (cd packages/svelte && npx vitest run test/<name>)
   ```
   The first needs `npm ci` and `npm run build:tokens`.
5. **CI:** add `<name>` to a group in `.github/workflows/interaction-checks.yml`.

## In CI

The **Interaction checks** workflow runs the scenario lists and the layer and page checks in `playground/examples/` in Chromium, for React, Vue and Svelte, when something they depend on changes (its `paths`), and by hand. Angular plays `number-input`, `sortable-list`, `combobox` and `menu-dialog` there, the scripts with a `.ts` scene. The `*-cost.mjs` measurements and `home-combobox.mjs` (pictures) are not part of it.

- A script there exits with a failure when a check fails, and its log names the framework, the check, and the expected and actual values. No check is run a second time.
- Put a new script in one group of the workflow; `packages/cli/test/interaction-workflow.test.mjs` fails until you do. Keep a job around five minutes.
- `menu-dialog.mjs` runs `WW_CONCURRENCY` checks at a time, one by default and three in CI. To repeat a CI failure that does not show on its own, set it to 3.

## The app

The component talks to an app (`apps/docs/test/helpers/scenario-app.ts`). Wire every change callback to `app.change("<prop>", value)`, and draw the props the app holds. The app records each request and stores it, unless a scenario told it to `hold`.

- Vue: pass the value and `"onUpdate:<prop>"`, not `v-model`.
- Svelte: bind with a getter and an empty setter, `bind:value={() => held.value, () => {}}`, so only the app stores a value.
- To play an app that caps a number, pass the limit as `app.change`'s third argument. The mounts and scenes of NumberInput take it from a `cap` prop.
- A scene reads its first props from `window.scenarioProps` and sets `window.scenarioApp` and `window.set`. Do not use `window.app`: the page already has an element with that id.

## Data

```json
{
  "targets": { "increase": "button[aria-label=\"Increase\"]" },
  "target": "increase",
  "scenarios": [{ "name": "a tap steps once", "touch": true, "steps": [["press"], ["release"], ["expect", 1]] }]
}
```

A target is a short name in `targets` or any CSS selector, and the first match counts. `target` is the default. A scenario may also set `on` (its own default target), `touch` (a phone with touch), `dir` (`rtl` on the document) and `props` (what the app holds at mount). Prefer roles and names in selectors, as a person finds controls.

## Steps

`?` marks an argument that may be left out.

| Step | What happens |
| --- | --- |
| `["press", target?, {"button", "shiftKey", "altKey"}?]` | The pointer goes down and stays down. `button` 2 is the right button |
| `["release"]` | The pointer lifts where it is. A press and release on one element clicks it |
| `["move", {"x", "y", "shiftKey", "altKey"}]` | Moves to an offset in pixels from where the press was |
| `["move", target]` | Moves over another element, or hovers it when nothing is pressed |
| `["leave"]`, `["return"]` | Off the pressed element, and back |
| `["cancel"]` | The browser cancels the pointer |
| `["tap", target]` | A second finger taps the target while the first stays down. Touch scenarios with a press only |
| `["activate", target?]` | A click with no pointer, as a screen reader sends |
| `["focus", target?]`, `["blur"]` | |
| `["key", name, {"shiftKey", "altKey", "ctrlKey", "metaKey"}?]` | One key press on the focused element. Enter and Space click a button and Tab moves focus. It types no text |
| `["type", target, text]` | Types key by key at the end of the text |
| `["keys", text]` | Types key by key into the focused field, where its caret or selection is |
| `["fill", target, text]` | Replaces the whole text. `""` clears it |
| `["compose", target, text]`, `["commit", target, text]` | An input method's composition, and its end. Keys pressed between the two are marked as composing |
| `["wait", ms]` | Moves the frozen clock |
| `["set", {prop: value}]` | The app changes props on its own. A scene decides what a prop means, such as a list of items or `mounted` |
| `["hold"]`, `["accept"]` | The app stops storing requests, then stores the latest one. Never accepting is a rejection; accepting after a `wait` is a delay |

| Check | Passes when |
| --- | --- |
| `["expect", value, ...]` | These are all the values asked of `onValueChange`, in order |
| `["called", prop, value, ...]` | The same for another prop, such as `open` |
| `["shows", target, text, ...]` | Every match shows these, in order: a field's value, or an element's text. No text means no match |
| `["focused", target]` | It has focus |
| `["selected", target, text]` | This is the text selected in the field, `""` for none |
| `["attr", target, name, value]` | The attribute has this value. `null` means absent |
| `["refers", target, name, text]` | The elements the attribute names by id have this text, for `aria-activedescendant` and `aria-describedby` |

Every unit scenario ends by unmounting and expecting no timer, so a scenario that stops in the middle of a press or a wait covers unmount.

## What the two runs cannot do alike

jsdom has no layout and runs no default actions.

- Every element is at 0,0 with no size. A test that needs positions, such as a drag over rows, stubs `Element.prototype.getBoundingClientRect` in its mount.
- Chromium gives a disabled element pointer events, and the unit runner gives it none. Test a guard against a press on a disabled control on its own, as the SortableList suites do.
- A move by offset does not change which element the pointer is over. Use `leave` or `move` to a target for that, and check clicks after a drag in Chromium.
- Some components need `ResizeObserver`, `IntersectionObserver` or `scrollIntoView` stubbed in the test.
- Chromium blurs a focused field that is removed or turns disabled, and jsdom does not. Check what such a blur does in Chromium.
- React decides when to draw, and it can differ between jsdom and Chromium. A check that depends on it can give different values in the two.

In Chromium the clock is frozen, so anything that waits for a frame or a timer needs a `wait`.

The runner itself is tested in `apps/docs/test/scenario-runner.test.ts`. Add a step there first, then to both runners: `apps/docs/test/helpers/scenarios.ts` and `playground/scenarios.mjs`.

## Size

`node scripts/measure-component.mjs <name> ...` prints the minified and gzip bytes of a component's entry in each framework. Run it before and after a change.
