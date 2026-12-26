import { expect, test } from "vitest"
import { flushSync, tick } from "svelte"

import { mountSvelte, sv, ui } from "./helpers/parity"

const script = `let { items } = $props()`
const lists = [
  ["Combobox", sv(ui("combobox", "Combobox", "ComboboxItem"), `<Combobox open aria-label="c">{#each items as item (item)}<ComboboxItem value={item} textValue={item} />{/each}</Combobox>`, script), '[role="option"]'],
  ["Command", sv(ui("command", "Command", "CommandItem"), `<Command label="c">{#each items as item (item)}<CommandItem value={item} textValue={item} />{/each}</Command>`, script), '[role="option"]'],
  [
    "a CommandGroup",
    sv(ui("command", "Command", "CommandGroup", "CommandItem"), `<Command label="c"><CommandGroup heading="g">{#each items as item (item)}<CommandItem value={item} textValue={item} />{/each}</CommandGroup></Command>`, script),
    '[role="option"]',
  ],
  ["Tree", sv(ui("tree", "Tree", "TreeItem"), `<Tree aria-label="t">{#each items as item (item)}<TreeItem value={item} label={item} />{/each}</Tree>`, script), '[role="treeitem"]'],
  [
    "a TreeItem",
    sv(ui("tree", "Tree", "TreeItem"), `<Tree aria-label="t" defaultExpanded={["top"]}><TreeItem value="top" label="">{#each items as item (item)}<TreeItem value={item} label={item} />{/each}</TreeItem></Tree>`, script),
    '[role="treeitem"][aria-level="2"]',
  ],
] as const

/** Mounts with a prop that can change, and lets the page settle after each change. */
async function mountItems(source: string, first: string[]) {
  const { default: Holder } = await import("./helpers/items.svelte")
  const { svelteComponent } = await import("./helpers/parity")
  const { mount, unmount } = await import("svelte")
  const host = document.body.appendChild(document.createElement("div"))
  const holder = mount(Holder, { target: host, props: { component: await svelteComponent(source), first } }) as { set(next: string[]): void }
  flushSync()
  return {
    host,
    async set(next: string[]) {
      holder.set(next)
      flushSync()
      await tick()
      await new Promise((resolve) => setTimeout(resolve))
      flushSync()
    },
    destroy() {
      unmount(holder)
      host.remove()
    },
  }
}

test.each(lists)("%s follows the order of its parts", async (_, source, selector) => {
  const { set, destroy } = await mountItems(source, ["b", "c"])
  const shown = () => [...document.querySelectorAll(selector)].map((option) => option.textContent!.trim())
  expect(shown()).toEqual(["b", "c"])
  await set(["a", "b", "c"])
  expect(shown()).toEqual(["a", "b", "c"])
  await set(["c", "b", "a"])
  expect(shown()).toEqual(["c", "b", "a"])
  await set(["c", "a"])
  expect(shown()).toEqual(["c", "a"])
  // Parts that leave in the same change as others arrive, as when an app replaces the list with a search result.
  await set(["x", "y"])
  expect(shown()).toEqual(["x", "y"])
  await set(["y", "z"])
  expect(shown()).toEqual(["y", "z"])
  destroy()
})

test("ResizablePanelGroup places a panel added in front", async () => {
  const source = sv(
    ui("resizable-panels", "ResizablePanelGroup", "ResizablePanel", "ResizableHandle"),
    `<ResizablePanelGroup>{#each items as item, i (item)}{#if i > 0}<ResizableHandle label={item} />{/if}<ResizablePanel id={item} minSize={item === "a" ? 5 : 10}>{item}</ResizablePanel>{/each}</ResizablePanelGroup>`,
    script,
  )
  const { host, set, destroy } = await mountItems(source, ["b", "c"])
  await set(["a", "b", "c", "d"])
  const handles = [...host.querySelectorAll('[role="separator"]')]
  expect(handles.map((handle) => handle.getAttribute("aria-controls"))).toEqual(["a", "b", "c"])
  expect(handles.map((handle) => handle.getAttribute("aria-valuemin"))).toEqual(["5", "10", "10"])
  handles[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }))
  flushSync()
  expect([...host.querySelectorAll<HTMLElement>('[data-slot="resizable-panel"]')].map((panel) => panel.style.flexGrow)).toEqual(["30", "20", "25", "25"])
  destroy()
})

test("a ResizableHandle with no panel after it still throws", async () => {
  const source = sv(ui("resizable-panels", "ResizablePanelGroup", "ResizablePanel", "ResizableHandle"), `<ResizablePanelGroup><ResizablePanel>a</ResizablePanel><ResizableHandle label="h" /></ResizablePanelGroup>`)
  await expect(mountSvelte(source)).rejects.toThrow("ResizableHandle must sit between two ResizablePanels")
})
