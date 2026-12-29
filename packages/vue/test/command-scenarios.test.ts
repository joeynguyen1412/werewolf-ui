import { afterEach, beforeAll } from "vitest"
import { h } from "vue"

import { Command, CommandDialog, CommandGroup, CommandItem, CommandSeparator } from "@/registry/werewolf/vue/ui/command"
import data from "../../../apps/docs/test/command-scenarios.json"
import { commandProps, dialogProps, grouped, keepKeys, recordKey, type CommandItemData } from "../../../apps/docs/test/helpers/command-app"
import { scenarioTests, type Field, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { mountVue } from "./helpers/scenarios"

beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => {}
})
afterEach(() => {
  document.body.innerHTML = ""
})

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

scenarioTests(data as unknown as ScenarioData, ({ props: initial = {} }) => {
  let field!: Field
  field = mountDrawn((held, app) => {
    const { loose, groups } = grouped((held.items as CommandItemData[] | undefined) ?? data.items)
    const option = ({ value, label, text, keywords, shortcut, disabled }: CommandItemData) =>
      h(
        CommandItem,
        { key: value, value, textValue: text, keywords, shortcut, disabled, onSelect: (picked: string) => app.change("value", picked) },
        () => label,
      )
    const command = h(
      Command,
      {
        label: "Actions",
        emptyText: "No results found.",
        ...commandProps(held, initial),
        "onUpdate:search": (value: string) => app.change("search", value),
        onKeydown: (event: KeyboardEvent) => keepKeys(held, event),
      },
      {
        default: () => [
          ...loose.map(option),
          ...groups.flatMap((group, index) => [
            ...(index > 0 ? [h(CommandSeparator, { key: `sep-${group.heading}` })] : []),
            h(CommandGroup, { key: group.heading, heading: group.heading }, () => group.items.map(option)),
          ]),
        ],
      },
    )
    const body =
      held.dialog === true
        ? [
            h("button", { type: "button", id: "opener", onClick: () => field.set({ open: true }) }, "Open"),
            h(
              CommandDialog,
              {
                title: "Workspace actions",
                ...dialogProps(held, initial),
                "onUpdate:open": (open: boolean) => app.change("open", open),
              },
              () => command,
            ),
          ]
        : [command]
    return h("div", { onKeydown: (event: KeyboardEvent) => recordKey(app, event) }, [
      ...body,
      h("button", { type: "button", id: "next" }, "Next"),
      h("p", { id: "outside" }, "Outside"),
    ])
  }, initial)
  return field
})
