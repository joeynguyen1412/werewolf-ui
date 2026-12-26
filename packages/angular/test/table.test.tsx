import { describe, test } from "vitest"

import * as RT from "@/registry/werewolf/ui/table"
import { TableRowSelect as RRowSelect, TableSelectAll as RAll, TableSelection as RSelection, TableSelectionBar as RBar } from "@/registry/werewolf/ui/table-selection"
import { sameAsReact, sameOnPage } from "./helpers/from-react"

describe("Table", () => {
  for (const pending of [false, true])
    for (const sortDirection of ["ascending", "none"] as const)
      test(`${pending ? "pending, " : ""}sorted ${sortDirection}`, async () => {
        await sameAsReact(<>
            <RT.TableToolbar><span>Search</span><RT.TableActions>Export</RT.TableActions></RT.TableToolbar>
            <RT.Table pending={pending} className="min-w-96">
              <RT.TableCaption>Members</RT.TableCaption>
              <RT.TableHeader>
                <RT.TableRow>
                  <RT.TableHead sortDirection={sortDirection} onSort={() => {}}>Name</RT.TableHead>
                  <RT.TableHead numeric>Seats</RT.TableHead>
                  <RT.TableHead fit align="center">Actions</RT.TableHead>
                </RT.TableRow>
              </RT.TableHeader>
              <RT.TableBody>
                <RT.TableRow selected><RT.TableCell>Linh</RT.TableCell><RT.TableCell numeric>3</RT.TableCell><RT.TableCell fit>Edit</RT.TableCell></RT.TableRow>
                <RT.TableEmpty colSpan={3}>No members match your search.</RT.TableEmpty>
              </RT.TableBody>
              <RT.TableFooter><RT.TableRow><RT.TableCell>Total</RT.TableCell></RT.TableRow></RT.TableFooter>
            </RT.Table>
          </>)
      })
})

const people = [
  { id: "a", name: "Linh" },
  { id: "b", name: "An" },
  { id: "c", name: "Minh" },
  { id: "d", name: "Hoa" },
  { id: "e", name: "Tuan" },
]
const react = (defaultValue: string[]) => (
  <RSelection defaultValue={defaultValue}>
    <RBar max={2}>
      <button type="button">Archive</button>
    </RBar>
    <RT.Table>
      <RT.TableBody>
        <RT.TableRow><RT.TableCell><RAll /></RT.TableCell></RT.TableRow>
        {people.map((p) => (
          <RT.TableRow key={p.id}><RT.TableCell><RRowSelect value={p.id} label={p.name} /></RT.TableCell></RT.TableRow>
        ))}
      </RT.TableBody>
    </RT.Table>
  </RSelection>
)
const content = `<TableSelectionBar max={2}><button type="button">Archive</button></TableSelectionBar>
<Table><TableBody>
  <TableRow><TableCell><TableSelectAll /></TableCell></TableRow>
  {#each p.people as person (person.id)}<TableRow><TableCell><TableRowSelect value={person.id} label={person.name} /></TableCell></TableRow>{/each}
</TableBody></Table>`

describe("TableSelection", () => {
  // The rows register once they are on the page, so the bar shows only in the browser, as in React.
  test("in the browser: one picked row", async () => {
    await sameOnPage(react(["a"]), { ignore: /^data-initial$/ })
  })

  test("in the browser: bar with names and +N, partly on", async () => {
    await sameOnPage(react(["c", "a", "d"]), { ignore: /^data-initial$/ })
  })

  test("in the browser: all picked hides Select all", async () => {
    const all = people.map((p) => p.id)
    await sameOnPage(react(all), { ignore: /^data-initial$/ })
  })
})
