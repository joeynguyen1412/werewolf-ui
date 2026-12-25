import { describe, test } from "vitest"

import { SortableList as RList, SortableListItem as RItem } from "@/registry/werewolf/ui/sortable-list"
import { sameAsReact } from "./helpers/from-react"

describe("SortableList", () => {
  for (const size of ["sm", "md"] as const)
    test(`${size}, a saved order, a disabled item`, async () => {
      await sameAsReact(<RList label="Widgets" size={size} defaultValue={["c", "a"]}>
          <RItem value="a" label="Revenue" />
          <RItem value="b" label="Visitors" disabled />
          <RItem value="c" label="Errors">
            <strong>Errors</strong>
          </RItem>
        </RList>, { ignore: /^aria-describedby$/ })
    })

  test("a row takes its own attributes and class", async () => {
    await sameAsReact(<RList label="Widgets" className="max-w-sm">
        <RItem value="a" label="Revenue" className="font-medium" title="Total" />
      </RList>, { ignore: /^aria-describedby$/ })
  })
})
