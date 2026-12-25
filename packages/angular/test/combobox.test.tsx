import { describe, test } from "vitest"

import { Combobox as RCombobox, ComboboxGroup as RGroup, ComboboxItem as RItem } from "@/registry/werewolf/ui/combobox"
import { sameAsReact, sameOnPage } from "./helpers/from-react"

const reactItems = [
  <RItem key="vn" value="vn">Vietnam</RItem>,
  <RGroup key="eu" heading="Europe">
    <RItem value="de">Germany</RItem>
    <RItem value="fr" disabled>France</RItem>
  </RGroup>,
]
const IGNORE = /^(?:dir|aria-controls|aria-activedescendant|data-state|style|data-side|data-align|data-dismissable-layer|id|tabindex|data-starting-style)$/

describe("Combobox", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`closed, ${size}, a picked value, a form name`, async () => {
      await sameAsReact(<RCombobox size={size} defaultValue="de" emptyText="No country" name="country" aria-label="Country">{reactItems}</RCombobox>, { ignore: IGNORE })
    })

  test("invalid and disabled", async () => {
    await sameAsReact(<RCombobox invalid disabled emptyText="None">{reactItems}</RCombobox>, { ignore: IGNORE })
  })

  test("open: groups, the check on the picked option", async () => {
    await sameOnPage(<RCombobox defaultOpen defaultValue="vn" emptyText="None">{reactItems}</RCombobox>, { ignore: IGNORE })
  })
})
