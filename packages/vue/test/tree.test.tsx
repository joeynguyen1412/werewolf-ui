import { describe, expect, test } from "vitest"
import { h, nextTick, ref } from "vue"
import { mount } from "@vue/test-utils"
import { IconFile as RFile, IconFolder as RFolder } from "@tabler/icons-react"
import { IconFile as VFile, IconFolder as VFolder } from "@tabler/icons-vue"

import * as RT from "@/registry/werewolf/ui/tree"
import * as VT from "@/registry/werewolf/vue/ui/tree"
import { expectParity } from "./helpers/parity"

const files = () => [
  h(VT.TreeItem, { value: "src", label: "src" }, {
    icon: () => h(VFolder, { size: 16 }),
    default: () => [
      h(VT.TreeItem, { value: "src/app.tsx", label: "app.tsx" }, { icon: () => h(VFile, { size: 16 }) }),
      h(VT.TreeItem, { value: "src/lib", label: "lib" }, {
        icon: () => h(VFolder, { size: 16 }),
        default: () => h(VT.TreeItem, { value: "src/lib/utils.ts", label: "utils.ts" }, { icon: () => h(VFile, { size: 16 }) }),
      }),
    ],
  }),
  h(VT.TreeItem, { value: "package.json", label: "package.json", disabled: true }, { icon: () => h(VFile, { size: 16 }) }),
]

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

const permissions = () => [
  h(VT.TreeItem, { value: "billing", label: "Billing" }, () => [
    h(VT.TreeItem, { value: "billing.view", label: "View invoices" }),
    h(VT.TreeItem, { value: "billing.pay", label: "Pay invoices" }),
  ]),
  h(VT.TreeItem, { value: "members", label: "Members", trailing: "2" }, () => [h(VT.TreeItem, { value: "members.invite", label: "Invite" })]),
]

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
        VT.Tree,
        { "aria-label": "Project files", size, defaultExpanded: ["src"], defaultValue: ["src/app.tsx"], class: "w-64" },
        { default: files },
      )
    })

  for (const mode of ["none", "multiple"] as const)
    test(`selection mode ${mode}, all open`, async () => {
      await expectParity(
        <RT.Tree aria-label="Project files" selectionMode={mode} defaultExpanded={["src", "src/lib"]} value={["src/lib/utils.ts", "src"]}>{reactFiles}</RT.Tree>,
        VT.Tree,
        { "aria-label": "Project files", selectionMode: mode, defaultExpanded: ["src", "src/lib"], value: ["src/lib/utils.ts", "src"] },
        { default: files },
      )
    })

  test("check boxes: checked, mixed and a trailing count", async () => {
    await expectParity(
      <RT.Tree aria-label="Permissions" checkboxes defaultExpanded={["billing"]} defaultValue={["billing.view", "members.invite", "members"]}>{reactPermissions}</RT.Tree>,
      VT.Tree,
      { "aria-label": "Permissions", checkboxes: true, defaultExpanded: ["billing"], defaultValue: ["billing.view", "members.invite", "members"] },
      { default: permissions },
    )
  })

  test("arrow keys open, close and move; Space and a click select; Enter emits action", async () => {
    const selected = ref<string[]>([])
    const expanded = ref<string[]>([])
    const actions: string[] = []
    const wrapper = mount(
      {
        render: () =>
          h(
            VT.Tree,
            {
              "aria-label": "Project files",
              value: selected.value,
              "onUpdate:value": (next: string[]) => (selected.value = next),
              expanded: expanded.value,
              "onUpdate:expanded": (next: string[]) => (expanded.value = next),
              onAction: (value: string) => actions.push(value),
            },
            { default: files },
          ),
      },
      { attachTo: document.body },
    )
    const row = (value: string) => document.querySelector<HTMLElement>(`[data-value="${value}"]`)!
    const key = (value: string, name: string, init: KeyboardEventInit = {}) =>
      row(value).dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init }))

    expect(row("src").tabIndex).toBe(0)
    key("src", "ArrowRight")
    await nextTick()
    expect(expanded.value).toEqual(["src"])
    key("src", "ArrowRight")
    await nextTick()
    expect(document.activeElement).toBe(row("src/app.tsx"))
    key("src/app.tsx", "ArrowDown")
    await nextTick()
    expect(document.activeElement).toBe(row("src/lib"))
    key("src/lib", " ")
    await nextTick()
    expect(selected.value).toEqual(["src/lib"])
    expect(row("src/lib").getAttribute("aria-selected")).toBe("true")
    key("src/lib", "ArrowLeft")
    await nextTick()
    expect(document.activeElement).toBe(row("src"))
    // The disabled package.json is skipped.
    key("src", "End")
    await nextTick()
    expect(document.activeElement).toBe(row("src/lib"))
    row("src/app.tsx").click()
    await nextTick()
    expect(selected.value).toEqual(["src/app.tsx"])
    key("src/app.tsx", "Enter")
    expect(actions).toEqual(["src/app.tsx"])
    key("src/app.tsx", "l")
    await nextTick()
    expect(document.activeElement).toBe(row("src/lib"))
    row("src").querySelector<HTMLElement>("[data-slot=tree-toggle]")!.click()
    await nextTick()
    expect(expanded.value).toEqual([])
    wrapper.unmount()
    document.body.innerHTML = ""
  })

  test("check boxes check everything under a branch, uncontrolled", async () => {
    const changes: string[][] = []
    const wrapper = mount(VT.Tree, {
      attachTo: document.body,
      props: { "aria-label": "Permissions", checkboxes: true, defaultExpanded: ["billing"], "onUpdate:value": (next: string[]) => changes.push(next) },
      slots: { default: permissions },
    })
    const row = (value: string) => document.querySelector<HTMLElement>(`[data-value="${value}"]`)!
    row("billing.view").click()
    await nextTick()
    expect(row("billing").getAttribute("aria-checked")).toBe("mixed")
    row("billing").click()
    await nextTick()
    expect(changes.at(-1)).toEqual(["billing", "billing.view", "billing.pay"])
    expect(row("billing").getAttribute("aria-checked")).toBe("true")
    wrapper.unmount()
    document.body.innerHTML = ""
  })
})
