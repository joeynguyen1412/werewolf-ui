// @vitest-environment jsdom
// Plays the Combobox scenarios against React. The same data runs in Vue, Svelte, Angular and Chromium.
import { afterEach, beforeAll } from "vitest"

import data from "./combobox-scenarios.json"
import { comboboxProps, grouped, hear, keepKeys, recordKey, type Item } from "./helpers/combobox-app"
import { mountReact } from "./helpers/mount-react"
import { scenarioTests, type ScenarioData } from "./helpers/scenarios"
import { Combobox, ComboboxGroup, ComboboxItem } from "@/registry/werewolf/ui/combobox"

beforeAll(() => {
  // jsdom has no layout; the floating list only needs these to exist.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Element.prototype.scrollIntoView ??= () => {}
})
afterEach(() => {
  document.body.innerHTML = ""
})

const option = ({ value, label, text, disabled }: Item) => (
  <ComboboxItem key={value} value={value} textValue={text} disabled={disabled}>
    {label}
  </ComboboxItem>
)

scenarioTests(data as unknown as ScenarioData, ({ props: initial = {} }) =>
  mountReact<Record<string, unknown>>((held, app) => {
    const { loose, groups } = grouped((held.items as Item[] | undefined) ?? data.items)
    return (
      <form onSubmit={event => event.preventDefault()} onKeyDown={event => recordKey(app, event)}>
        <button type="reset">Reset</button>
        <div onKeyDown={event => held.stopKeys === true && event.stopPropagation()}>
        {held.mounted !== false && (
          <Combobox
            aria-label="Fruit"
            emptyText="No fruit found."
            {...comboboxProps(held, initial)}
            onValueChange={value => app.change("value", value)}
            onOpenChange={open => app.change("open", open)}
            onKeyDown={event => keepKeys(held, event)}
            // Only when asked for, so every other scenario mounts the component without them.
            {...(held.listen === true && {
              onClick: () => hear(held, app, "click"),
              onInput: (event: { currentTarget: HTMLInputElement }) => hear(held, app, "input", event.currentTarget.value),
            })}
          >
            {loose.map(option)}
            {groups.map(group => (
              <ComboboxGroup key={group.heading} heading={group.heading}>
                {group.items.map(option)}
              </ComboboxGroup>
            ))}
          </Combobox>
        )}
        </div>
        <button type="button" id="next">Next</button>
        <p id="outside">Outside</p>
      </form>
    )
  }, initial),
)
