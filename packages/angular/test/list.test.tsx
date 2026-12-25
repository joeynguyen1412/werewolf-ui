import { IconTrash as RTrash, IconUser as RUser } from "@tabler/icons-react"
import { describe, expect, test, vi } from "vitest"

import { Badge as RBadge } from "@/registry/werewolf/ui/badge"
import { List as RList, ListItem as RItem } from "@/registry/werewolf/ui/list"
import { sameAsReact } from "./helpers/from-react"

const noop = () => {}

describe("List", () => {
  for (const variant of ["grouped", "cards"] as const)
    test(`${variant}: link, button, static, disabled, chevron`, async () => {
      await sameAsReact(<RList label="Customers" variant={variant}>
          <RItem href="/a" title="Acme" supporting="12 orders" leading={<RUser />} trailing={<RBadge>New</RBadge>} chevron selected />
          <RItem onPress={noop} title="Globex" />
          <RItem title="Initech" supporting="Static" />
          <RItem href="/d" title="Disabled link" disabled />
          <RItem onPress={noop} title="Disabled button" disabled />
        </RList>, { ignore: /^aria-labelledby$/ })
    })

  test("selection mode", async () => {
    await sameAsReact(<RList label="Pick" selectionMode>
        <RItem title="One" selected onSelectedChange={noop} chevron />
        <RItem title="Two" disabled />
      </RList>)
  })

  test("swipe actions", async () => {
    await sameAsReact(<RList label="Mail">
        <RItem onPress={noop} title="Hello" leadingActions={[{ label: "Read", onPress: noop }]} trailingActions={[{ label: "Delete", tone: "danger", icon: <RTrash />, onPress: noop }]} />
      </RList>)
  })
})
