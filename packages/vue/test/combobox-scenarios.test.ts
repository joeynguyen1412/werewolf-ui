import { afterEach, beforeAll } from "vitest"
import { h } from "vue"

import { Combobox, ComboboxGroup, ComboboxItem } from "@/registry/werewolf/vue/ui/combobox"
import data from "../../../apps/docs/test/combobox-scenarios.json"
import { comboboxProps, grouped, hear, keepKeys, recordKey, type Item } from "../../../apps/docs/test/helpers/combobox-app"
import { scenarioTests, type Field, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { mountVue } from "./helpers/scenarios"

beforeAll(() => {
  // jsdom has no layout; the floating list only needs these to exist.
  const Observer = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver ??= Observer
  globalThis.IntersectionObserver ??= Observer as unknown as typeof IntersectionObserver
  Element.prototype.scrollIntoView ??= () => {}
})
afterEach(() => {
  document.body.innerHTML = ""
})

// The popup draws the first time the list opens on a real timer, which the runner's fake clock does not move.
const realTimeout = window.setTimeout.bind(window)
function mountDrawn(...args: Parameters<typeof mountVue>): Field {
  const field = mountVue(...args)
  return {
    ...field,
    flush: async run => {
      await field.flush(run)
      await new Promise(resolve => realTimeout(resolve, 20))
    },
  }
}

const option = ({ value, label, text, disabled }: Item) => h(ComboboxItem, { key: value, value, textValue: text, disabled }, () => label)

scenarioTests(data as unknown as ScenarioData, ({ props: initial = {} }) =>
  mountDrawn((held, app) => {
    const { loose, groups } = grouped((held.items as Item[] | undefined) ?? data.items)
    const combobox =
      held.mounted === false
        ? null
        : h(
            Combobox,
            {
              "aria-label": "Fruit",
              emptyText: "No fruit found.",
              ...comboboxProps(held, initial),
              "onUpdate:value": (value: string) => app.change("value", value),
              "onUpdate:open": (open: boolean) => app.change("open", open),
              onKeydown: (event: KeyboardEvent) => keepKeys(held, event),
              onClick: () => hear(held, app, "click"),
              onInput: (event: Event) => hear(held, app, "input", (event.target as HTMLInputElement).value),
            },
            { default: () => [...loose.map(option), ...groups.map(group => h(ComboboxGroup, { key: group.heading, heading: group.heading }, () => group.items.map(option)))] },
          )
    return h("form", { onSubmit: (event: Event) => event.preventDefault(), onKeydown: (event: KeyboardEvent) => recordKey(app, event) }, [
      h("button", { type: "reset" }, "Reset"),
      h("div", { onKeydown: (event: KeyboardEvent) => held.stopKeys === true && event.stopPropagation() }, [combobox]),
      h("button", { type: "button", id: "next" }, "Next"),
      h("p", { id: "outside" }, "Outside"),
    ])
  }, initial),
)
