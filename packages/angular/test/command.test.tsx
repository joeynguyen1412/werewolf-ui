import { IconPlus as RPlus } from "@tabler/icons-react"
import { describe, test } from "vitest"

import * as RC from "@/registry/werewolf/ui/command"
import { sameAsReact, sameOnPage } from "./helpers/from-react"

const reactItems = [
  <RC.CommandGroup key="w" heading="Workspace">
    <RC.CommandItem value="create" keywords={["new", "add"]} shortcut="⌘N" leadingIcon={<RPlus size={16} />}>Create project</RC.CommandItem>
    <RC.CommandItem value="archive" disabled>Archive project</RC.CommandItem>
  </RC.CommandGroup>,
  <RC.CommandSeparator key="s" />,
  <RC.CommandGroup key="a" heading="Account">
    <RC.CommandItem value="profile">Edit profile</RC.CommandItem>
  </RC.CommandGroup>,
  <RC.CommandItem key="h" value="help" textValue="Help">Help center</RC.CommandItem>,
]
const react = (search: string) => (
  <RC.Command label="Find a workspace action" placeholder="Search workspace…" defaultSearch={search} className="max-w-sm">{reactItems}</RC.Command>
)

describe("Command", () => {
  for (const search of ["", "new", "profile", "zzz"]) {
    test(`search "${search}"`, async () => {
      await sameAsReact(react(search))
    })
    test(`search "${search}", in the browser`, async () => {
      await sameOnPage(react(search))
    })
  }

  test("a long list renders only the rows in view, with the highlighted one", async () => {
    const values = Array.from({ length: 150 }, (_, index) => `item ${index}`)
    await sameOnPage(<RC.Command label="Find">
        <RC.CommandGroup heading="Many">{values.map((value) => <RC.CommandItem key={value} value={value}>{value}</RC.CommandItem>)}</RC.CommandGroup>
      </RC.Command>)
  })
})
