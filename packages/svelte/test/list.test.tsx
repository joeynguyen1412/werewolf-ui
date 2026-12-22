import { IconTrash as RTrash, IconUser as RUser } from "@tabler/icons-react"
import { describe, expect, test, vi } from "vitest"
import { flushSync } from "svelte"

import { Badge as RBadge } from "@/registry/werewolf/ui/badge"
import { List as RList, ListItem as RItem } from "@/registry/werewolf/ui/list"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const noop = () => {}
const imports = [ui("list", "List", "ListItem"), ui("badge", "Badge"), `import IconUser from "@tabler/icons-svelte-runes/icons/user"`, `import IconTrash from "@tabler/icons-svelte-runes/icons/trash"`]

describe("List", () => {
  for (const variant of ["grouped", "cards"] as const)
    test(`${variant}: link, button, static, disabled, chevron`, async () => {
      await expectParity(
        <RList label="Customers" variant={variant}>
          <RItem href="/a" title="Acme" supporting="12 orders" leading={<RUser />} trailing={<RBadge>New</RBadge>} chevron selected />
          <RItem onPress={noop} title="Globex" />
          <RItem title="Initech" supporting="Static" />
          <RItem href="/d" title="Disabled link" disabled />
          <RItem onPress={noop} title="Disabled button" disabled />
        </RList>,
        sv(
          imports,
          `<List label="Customers" variant={p.variant}>
  <ListItem href="/a" title="Acme" supporting="12 orders" chevron selected>
    {#snippet leading()}<IconUser />{/snippet}
    {#snippet trailing()}<Badge>New</Badge>{/snippet}
  </ListItem>
  <ListItem onPress={() => {}} title="Globex" />
  <ListItem title="Initech" supporting="Static" />
  <ListItem href="/d" title="Disabled link" disabled />
  <ListItem onPress={() => {}} title="Disabled button" disabled />
</List>`,
          "let p = $props()",
        ),
        { props: { variant }, ignore: /^aria-labelledby$/ },
      )
    })

  test("selection mode", async () => {
    await expectParity(
      <RList label="Pick" selectionMode>
        <RItem title="One" selected onSelectedChange={noop} chevron />
        <RItem title="Two" disabled />
      </RList>,
      sv(imports, `<List label="Pick" selectionMode><ListItem title="One" selected chevron /><ListItem title="Two" disabled /></List>`),
    )
  })

  test("swipe actions", async () => {
    await expectParity(
      <RList label="Mail">
        <RItem onPress={noop} title="Hello" leadingActions={[{ label: "Read", onPress: noop }]} trailingActions={[{ label: "Delete", tone: "danger", icon: <RTrash />, onPress: noop }]} />
      </RList>,
      sv(
        imports,
        `{#snippet trash()}<IconTrash />{/snippet}
<List label="Mail"><ListItem onPress={() => {}} title="Hello" leadingActions={[{ label: "Read", onPress: () => {} }]} trailingActions={[{ label: "Delete", tone: "danger", icon: trash, onPress: () => {} }]} /></List>`,
      ),
    )
  })

  test("the row and its checkbox toggle selection once", async () => {
    const { host, destroy } = await mountSvelte(sv(imports, `<List label="Pick" selectionMode><ListItem title="One" bind:selected /></List><output>{String(selected)}</output>`, "let selected = $state(false)"))
    host.querySelector<HTMLElement>('[data-slot="list-item"]')!.click()
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("true")
    host.querySelector<HTMLElement>('[data-slot="checkbox"]')!.click()
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("false")
    expect(host.querySelector('[data-slot="checkbox"]')!.getAttribute("aria-labelledby")).toBe(host.querySelector('[data-slot="list-title"]')!.id)
    destroy()
  })

  test("a swipe opens the trailing actions and a press closes the row", async () => {
    const remove = vi.fn()
    const press = vi.fn()
    const { host, destroy } = await mountSvelte(
      sv(imports, `<List label="Mail"><ListItem onPress={p.press} title="Hello" trailingActions={[{ label: "Delete", onPress: p.remove }]} /></List>`, "let p = $props()"),
      { press, remove },
    )
    const fg = host.querySelector<HTMLElement>('[data-slot="list-swipe-foreground"]')!
    const pointer = (type: string, clientX: number) => {
      const event = new MouseEvent(type, { bubbles: true, clientX, clientY: 0, button: 0 })
      Object.assign(event, { pointerId: 1, isPrimary: true })
      fg.dispatchEvent(event)
      flushSync()
    }
    pointer("pointerdown", 200)
    pointer("pointermove", 100)
    pointer("pointerup", 100)
    expect(fg.getAttribute("style")).toContain("translate3d(-76px")
    // The click that ends the drag, then a press on the open row, close it without pressing it.
    host.querySelector<HTMLElement>('[data-slot="list-item"]')!.click()
    host.querySelector<HTMLElement>('[data-slot="list-item"]')!.click()
    flushSync()
    expect(press).not.toHaveBeenCalled()
    expect(fg.getAttribute("style") ?? "").not.toContain("translate3d")
    host.querySelector<HTMLButtonElement>('[data-slot="list-swipe-action"]')!.click()
    expect(remove).toHaveBeenCalledOnce()
    destroy()
  })
})
