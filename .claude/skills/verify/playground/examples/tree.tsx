import * as React from "react"
import { useState } from "react"
import { Tree, TreeItem } from "@/registry/werewolf/ui/tree"
import data from "../../../../../apps/docs/test/tree-scenarios.json"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"
import { treeProps, type TreeItemData } from "../../../../../apps/docs/test/helpers/tree-app"

function renderItems(items: readonly TreeItemData[]): React.ReactNode {
  return items.map((item) => (
    <TreeItem
      key={item.value}
      value={item.value}
      label={item.label}
      textValue={item.textValue}
      trailing={item.trailing}
      disabled={item.disabled}
    >
      {item.children ? renderItems(item.children) : null}
    </TreeItem>
  ))
}

export default function Scene() {
  const scene = window as unknown as { scenarioProps?: Record<string, unknown>; scenarioApp?: ReturnType<typeof createScenarioApp>; set: (props: object) => void }
  const [initial] = useState(() => scene.scenarioProps ?? {})
  const [held, setHeld] = useState<Record<string, unknown>>(initial)
  scene.set = (next) => setHeld((current) => ({ ...current, ...next }))
  const app = (scene.scenarioApp ??= createScenarioApp((next) => scene.set(next)))
  const items = (held.items as TreeItemData[] | undefined) ?? data.items

  return (
    <div>
      <style>{'[data-slot="tree-group"] { animation: none !important; transition: none !important }'}</style>
      <button type="button" id="prev">Prev</button>
      <Tree
        aria-label="Files"
        {...treeProps(held, initial)}
        onValueChange={(value) => app.change("value", value)}
        onExpandedChange={(expanded) => app.change("expanded", expanded)}
        onAction={(value) => app.change("action", value)}
      >
        {renderItems(items)}
      </Tree>
      <button type="button" id="next">Next</button>
      <p id="outside" style={{ marginTop: 800 }}>Outside</p>
    </div>
  )
}
