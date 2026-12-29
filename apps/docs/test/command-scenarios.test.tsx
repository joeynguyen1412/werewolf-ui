// @vitest-environment jsdom
// Plays the Command scenarios against React. The same data runs in Vue, Svelte, Angular and Chromium.
import * as React from "react"
import { afterEach, beforeAll } from "vitest"

import data from "./command-scenarios.json"
import { commandProps, dialogProps, grouped, keepKeys, recordKey, type CommandItemData } from "./helpers/command-app"
import { mountReact } from "./helpers/mount-react"
import { scenarioTests, type ScenarioData } from "./helpers/scenarios"
import { Command, CommandDialog, CommandGroup, CommandItem, CommandSeparator } from "@/registry/werewolf/ui/command"

beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => {}
})
afterEach(() => {
  document.body.innerHTML = ""
})

scenarioTests(data as unknown as ScenarioData, ({ props: initial = {} }) => {
  let field!: ReturnType<typeof mountReact<Record<string, unknown>>>
  field = mountReact<Record<string, unknown>>((held, app) => {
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
        {held.dialog === true ? (
          <>
            <button type="button" id="opener" onClick={() => field.set({ open: true })}>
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
        <p id="outside">Outside</p>
      </div>
    )
  }, initial)
  return field
})
