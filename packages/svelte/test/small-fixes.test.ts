import { expect, test } from "vitest"
import { flushSync } from "svelte"

import { mountSvelte, sv, ui } from "./helpers/parity"

const wait = () => new Promise((resolve) => setTimeout(resolve, 20))

const menu = (props: string, inside = `<DropdownMenuItem>One</DropdownMenuItem>`) =>
  sv(
    ui("dropdown-menu", "DropdownMenu", "DropdownMenuTrigger", "DropdownMenuContent", "DropdownMenuItem", "DropdownMenuCheckboxItem", "DropdownMenuSub", "DropdownMenuSubTrigger"),
    `<DropdownMenu open ${props}><DropdownMenuTrigger>Menu</DropdownMenuTrigger><DropdownMenuContent>${inside}</DropdownMenuContent></DropdownMenu>`,
    `let on = $state<any>()`,
  )

test("a DropdownMenu that is not modal leaves the page usable", async () => {
  const modal = await mountSvelte(menu(""))
  await wait()
  expect(document.body.style.overflow).toBe("hidden")
  modal.destroy()
  await wait()
  const { destroy } = await mountSvelte(menu("modal={false}"))
  await wait()
  expect(document.querySelector('[role="menu"]')).not.toBeNull()
  expect(document.body.style.overflow).not.toBe("hidden")
  expect(document.body.style.pointerEvents).not.toBe("none")
  destroy()
})

test("menu parts take a bound variable that starts undefined", async () => {
  const { destroy } = await mountSvelte(
    menu("", `<DropdownMenuCheckboxItem bind:checked={on}>Check</DropdownMenuCheckboxItem><DropdownMenuSub bind:open={on}><DropdownMenuSubTrigger>More</DropdownMenuSubTrigger></DropdownMenuSub>`),
  )
  await wait()
  expect(document.querySelector('[role="menuitemcheckbox"]')!.getAttribute("aria-checked")).toBe("false")
  destroy()
})

test("MessageList takes a bound variable that starts undefined", async () => {
  const { host, destroy } = await mountSvelte(
    sv(ui("message-list", "MessageList"), `<MessageList label="Chat" bind:selectionMode={on}>Hello</MessageList>`, `let on = $state<boolean>()`),
  )
  expect(host.textContent).toContain("Hello")
  destroy()
})

test("Tokenizer draws the same text twice and removes the one that is pressed", async () => {
  const { host, destroy } = await mountSvelte(
    sv(ui("tokenizer", "Tokenizer"), `<Tokenizer bind:value name="t" aria-label="t" /><output>{value.join()}</output>`, `let value = $state(["a", "b", "a"])`),
  )
  const tokens = () => [...host.querySelectorAll('[data-slot="token"]')].map((token) => token.textContent!.trim())
  expect(tokens()).toEqual(["a", "b", "a"])
  host.querySelectorAll<HTMLElement>('[data-slot="token"] button')[2].click()
  flushSync()
  expect(tokens()).toEqual(["a", "b"])
  expect(host.querySelector("output")!.textContent).toBe("a,b")
  destroy()
})

test("Slider commits a press only when it changed the value", async () => {
  const commits: number[][] = []
  const { host, destroy } = await mountSvelte(
    sv(ui("slider", "Slider"), `<Slider defaultValue={[50]} onValueCommit={commit} aria-label="s" />`, `let { commit } = $props()`),
    { commit: (value: number[]) => commits.push([...value]) },
  )
  const slider = host.querySelector<HTMLElement>('[data-slot="slider"]')!
  slider.getBoundingClientRect = () => ({ left: 0, top: 0, right: 100, bottom: 10, width: 100, height: 10 }) as DOMRect
  const press = (x: number) => {
    slider.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true, clientX: x, clientY: 5 }))
    flushSync()
    document.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }))
    flushSync()
  }
  press(50)
  expect(commits).toEqual([])
  press(80)
  expect(commits).toEqual([[80]])
  destroy()
})

test("the AlertDialog buttons keep the id they are given", async () => {
  const { destroy } = await mountSvelte(
    sv(
      ui("alert-dialog", "AlertDialog", "AlertDialogContent", "AlertDialogTitle", "AlertDialogCancel", "AlertDialogAction"),
      `<AlertDialog open><AlertDialogContent><AlertDialogTitle>Delete?</AlertDialogTitle><AlertDialogCancel id="keep">Keep</AlertDialogCancel><AlertDialogAction id="delete">Delete</AlertDialogAction></AlertDialogContent></AlertDialog>`,
    ),
  )
  await wait()
  expect(document.getElementById("keep")?.textContent?.trim()).toBe("Keep")
  expect(document.getElementById("delete")?.textContent?.trim()).toBe("Delete")
  destroy()
})
