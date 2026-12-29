import * as React from "react"
import { useState } from "react"
import { Command, CommandDialog, CommandGroup, CommandItem, CommandSeparator } from "@/registry/werewolf/ui/command"
import data from "../../../../../apps/docs/test/command-scenarios.json"
import { commandProps, dialogProps, grouped, keepKeys, recordKey, type CommandItemData } from "../../../../../apps/docs/test/helpers/command-app"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

export default function Scene() {
  const scene = window as unknown as { scenarioProps?: Record<string, unknown>; scenarioApp?: ReturnType<typeof createScenarioApp>; set: (props: object) => void }
  const [initial] = useState(() => scene.scenarioProps ?? {})
  const [held, setHeld] = useState<Record<string, unknown>>(initial)
  scene.set = next => setHeld(current => ({ ...current, ...next }))
  const app = (scene.scenarioApp ??= createScenarioApp(next => scene.set(next)))
  const { loose, groups } = grouped((held.items as CommandItemData[] | undefined) ?? data.items)
  const option = ({ value, label, text, keywords, shortcut, disabled }: CommandItemData) => (
    <CommandItem
      key={value}
      value={value}
      textValue={text}
      keywords={keywords}
      shortcut={shortcut}
      disabled={disabled}
      onSelect={picked => app.change("value", picked)}
    >
      {label}
    </CommandItem>
  )
  const command = (
    <Command
      label="Actions"
      emptyText="No results found."
      {...commandProps(held, initial)}
      onSearchChange={value => app.change("search", value)}
      onKeyDown={event => keepKeys(held, event)}
    >
      {loose.map(option)}
      {groups.map((group, index) => (
        <React.Fragment key={group.heading}>
          {index > 0 && <CommandSeparator />}
          <CommandGroup heading={group.heading}>{group.items.map(option)}</CommandGroup>
        </React.Fragment>
      ))}
    </Command>
  )
  return (
    <div onKeyDown={event => recordKey(app, event)}>
      <style>{'[data-slot="dialog-content"], [data-slot="dialog-overlay"] { animation: none !important; transition: none !important }'}</style>
      {held.dialog === true ? (
        <>
          <button type="button" id="opener" onClick={() => scene.set({ open: true })}>
            Open
          </button>
          <CommandDialog title="Workspace actions" {...dialogProps(held, initial)} onOpenChange={open => app.change("open", open)}>
            {command}
          </CommandDialog>
        </>
      ) : (
        command
      )}
      <button type="button" id="next">Next</button>
      <p id="outside" style={{ marginTop: 320 }}>Outside</p>
    </div>
  )
}
