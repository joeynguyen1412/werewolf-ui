import { IconFile as RFile, IconFolder as RFolder } from "@tabler/icons-react"
import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import * as RT from "@/registry/werewolf/ui/tree"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const imports = [ui("tree", "Tree", "TreeItem"), `import IconFile from "@tabler/icons-svelte-runes/icons/file"`, `import IconFolder from "@tabler/icons-svelte-runes/icons/folder"`]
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
      await expectParity(
        <RT.Tree aria-label="Project files" size={size} defaultExpanded={["src"]} defaultValue={["src/app.tsx"]} className="w-64">{reactFiles}</RT.Tree>,
        sv(imports, `<Tree aria-label="Project files" size="${size}" defaultExpanded={["src"]} defaultValue={["src/app.tsx"]} class="w-64">${files}</Tree>`),
      )
    })

  for (const mode of ["none", "multiple"] as const)
    test(`selection mode ${mode}, all open`, async () => {
      await expectParity(
        <RT.Tree aria-label="Project files" selectionMode={mode} defaultExpanded={["src", "src/lib"]} value={["src/lib/utils.ts", "src"]}>{reactFiles}</RT.Tree>,
        sv(imports, `<Tree aria-label="Project files" selectionMode="${mode}" defaultExpanded={["src", "src/lib"]} value={["src/lib/utils.ts", "src"]}>${files}</Tree>`),
      )
    })

  test("check boxes: checked, mixed and a trailing count", async () => {
    await expectParity(
      <RT.Tree aria-label="Permissions" checkboxes defaultExpanded={["billing"]} defaultValue={["billing.view", "members.invite", "members"]}>{reactPermissions}</RT.Tree>,
      sv(imports, `<Tree aria-label="Permissions" checkboxes defaultExpanded={["billing"]} defaultValue={["billing.view", "members.invite", "members"]}>${permissions}</Tree>`),
    )
  })

  test("arrow keys open, close and move; Space and a click select; Enter runs onAction", async () => {
    const actions: string[] = []
    const { host, destroy } = await mountSvelte(
      sv(
        imports,
        `<Tree aria-label="Project files" bind:value={selected} bind:expanded onAction={(v) => p.actions.push(v)}>${files}</Tree><output>{selected.join(",")}|{expanded.join(",")}</output>`,
        `let p = $props()\nlet selected = $state([])\nlet expanded = $state([])`,
      ),
      { actions },
      document.body.appendChild(document.createElement("div")),
    )
    const state = () => host.querySelector("output")!.textContent!.split("|")
    const row = (value: string) => document.querySelector<HTMLElement>(`[data-value="${value}"]`)!
    const key = (value: string, name: string) => {
      row(value).dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }))
      flushSync()
    }
    expect(row("src").tabIndex).toBe(0)
    key("src", "ArrowRight")
    expect(state()[1]).toBe("src")
    key("src", "ArrowRight")
    expect(document.activeElement).toBe(row("src/app.tsx"))
    key("src/app.tsx", "ArrowDown")
    expect(document.activeElement).toBe(row("src/lib"))
    key("src/lib", " ")
    expect(state()[0]).toBe("src/lib")
    expect(row("src/lib").getAttribute("aria-selected")).toBe("true")
    key("src/lib", "ArrowLeft")
    expect(document.activeElement).toBe(row("src"))
    // The disabled package.json is skipped.
    key("src", "End")
    expect(document.activeElement).toBe(row("src/lib"))
    row("src/app.tsx").click()
    flushSync()
    expect(state()[0]).toBe("src/app.tsx")
    key("src/app.tsx", "Enter")
    expect(actions).toEqual(["src/app.tsx"])
    key("src/app.tsx", "l")
    expect(document.activeElement).toBe(row("src/lib"))
    row("src").querySelector<HTMLElement>("[data-slot=tree-toggle]")!.click()
    flushSync()
    expect(state()[1]).toBe("")
    destroy()
    document.body.innerHTML = ""
  })

  test("check boxes check everything under a branch, uncontrolled", async () => {
    const changes: string[][] = []
    const { destroy } = await mountSvelte(
      sv(imports, `<Tree aria-label="Permissions" checkboxes defaultExpanded={["billing"]} onValueChange={(v) => p.changes.push(v)}>${permissions}</Tree>`, `let p = $props()`),
      { changes },
    )
    const row = (value: string) => document.querySelector<HTMLElement>(`[data-value="${value}"]`)!
    row("billing.view").click()
    flushSync()
    expect(row("billing").getAttribute("aria-checked")).toBe("mixed")
    row("billing").click()
    flushSync()
    expect(changes.at(-1)).toEqual(["billing", "billing.view", "billing.pay"])
    expect(row("billing").getAttribute("aria-checked")).toBe("true")
    destroy()
  })
})
