import { afterEach } from "vitest"
import { h, nextTick, type VNode } from "vue"

import { Tree, TreeItem } from "@/registry/werewolf/vue/ui/tree"
import data from "../../../apps/docs/test/tree-scenarios.json"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { stubTreeDirection, treeProps, type TreeItemData } from "../../../apps/docs/test/helpers/tree-app"
import { mountVue } from "./helpers/scenarios"

afterEach(() => {
  document.body.innerHTML = ""
})

function renderItems(items: readonly TreeItemData[]): VNode[] {
  return items.map((item) =>
    h(
      TreeItem,
      {
        key: item.value,
        value: item.value,
        label: item.label,
        textValue: item.textValue,
        trailing: item.trailing,
        disabled: item.disabled,
      },
      item.children ? { default: () => renderItems(item.children!) } : undefined,
    ),
  )
}

scenarioTests(data as unknown as ScenarioData, ({ props: initial = {} }) => {
  const restore = stubTreeDirection()
  const field = mountVue((held, app) => {
    const items = (held.items as TreeItemData[] | undefined) ?? data.items
    return h("div", [
      h("button", { type: "button", id: "prev" }, "Prev"),
      h(
        Tree,
        {
          "aria-label": "Files",
          ...treeProps(held, initial),
          "onUpdate:value": (value: string[]) => app.change("value", value),
          "onUpdate:expanded": (expanded: string[]) => app.change("expanded", expanded),
          onAction: (value: string) => app.change("action", value),
        },
        { default: () => renderItems(items) },
      ),
      h("button", { type: "button", id: "next" }, "Next"),
      h("p", { id: "outside" }, "Outside"),
    ])
  }, initial)
  return {
    ...field,
    flush: async (run) => {
      await field.flush(run)
      await nextTick()
    },
    destroy: () => {
      field.destroy()
      restore()
    },
  }
})
