import { IconFile as RFile, IconFolder as RFolder } from "@tabler/icons-react"
import { describe, test } from "vitest"

import * as RT from "@/registry/werewolf/ui/tree"
import { sameAsReact } from "./helpers/from-react"
const folder = `{#snippet icon()}<IconFolder size={16} />{/snippet}`
const file = `{#snippet icon()}<IconFile size={16} />{/snippet}`
const files = `<TreeItem value="src" label="src">${folder}
  <TreeItem value="src/app.tsx" label="app.tsx">${file}</TreeItem>
  <TreeItem value="src/lib" label="lib">${folder}<TreeItem value="src/lib/utils.ts" label="utils.ts">${file}</TreeItem></TreeItem>
</TreeItem>
<TreeItem value="package.json" label="package.json" disabled>${file}</TreeItem>`

// React reads its items from the children array, so the shared items are an array, not a fragment.
const reactFiles = [
  <RT.TreeItem key="src" value="src" label="src" icon={<RFolder size={16} />}>
    <RT.TreeItem value="src/app.tsx" label="app.tsx" icon={<RFile size={16} />} />
    <RT.TreeItem value="src/lib" label="lib" icon={<RFolder size={16} />}>
      <RT.TreeItem value="src/lib/utils.ts" label="utils.ts" icon={<RFile size={16} />} />
    </RT.TreeItem>
  </RT.TreeItem>,
  <RT.TreeItem key="package.json" value="package.json" label="package.json" icon={<RFile size={16} />} disabled />,
]

const permissions = `<TreeItem value="billing" label="Billing"><TreeItem value="billing.view" label="View invoices" /><TreeItem value="billing.pay" label="Pay invoices" /></TreeItem>
<TreeItem value="members" label="Members" trailing="2"><TreeItem value="members.invite" label="Invite" /></TreeItem>`
const reactPermissions = [
  <RT.TreeItem key="billing" value="billing" label="Billing">
    <RT.TreeItem value="billing.view" label="View invoices" />
    <RT.TreeItem value="billing.pay" label="Pay invoices" />
  </RT.TreeItem>,
  <RT.TreeItem key="members" value="members" label="Members" trailing="2">
    <RT.TreeItem value="members.invite" label="Invite" />
  </RT.TreeItem>,
]

describe("Tree", () => {
  for (const size of ["sm", "md"] as const)
    test(`files, ${size}, one branch open and an item selected`, async () => {
      await sameAsReact(<RT.Tree aria-label="Project files" size={size} defaultExpanded={["src"]} defaultValue={["src/app.tsx"]} className="w-64">{reactFiles}</RT.Tree>)
    })

  for (const mode of ["none", "multiple"] as const)
    test(`selection mode ${mode}, all open`, async () => {
      await sameAsReact(<RT.Tree aria-label="Project files" selectionMode={mode} defaultExpanded={["src", "src/lib"]} value={["src/lib/utils.ts", "src"]}>{reactFiles}</RT.Tree>)
    })

  test("check boxes: checked, mixed and a trailing count", async () => {
    await sameAsReact(<RT.Tree aria-label="Permissions" checkboxes defaultExpanded={["billing"]} defaultValue={["billing.view", "members.invite", "members"]}>{reactPermissions}</RT.Tree>)
  })
})
