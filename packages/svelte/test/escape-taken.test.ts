// A Dialog, Sheet or AlertDialog leaves alone an Escape that an earlier handler of the app already took.
import { flushSync } from "svelte"
import { afterEach, describe, expect, test } from "vitest"

import { mountSvelte, sv, ui } from "./helpers/parity"

let destroy: () => void
afterEach(() => {
  destroy()
  document.body.innerHTML = ""
})

const tick = () => new Promise((resolve) => setTimeout(resolve, 30))
const open = () => document.querySelectorAll('[role="dialog"]:not([data-state="closed"]), [role="alertdialog"]:not([data-state="closed"])').length
const escape = async () => {
  ;(document.querySelector<HTMLElement>("[data-field]") ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
  flushSync()
  await tick()
}

describe("an Escape the app took first", () => {
  for (const name of ["Dialog", "Sheet", "AlertDialog"]) {
    const folder = name === "AlertDialog" ? "alert-dialog" : name.toLowerCase()
    for (const by of ["on the window", "on a field inside"]) {
      test(`${name}, taken ${by}: it stays open, and the next Escape closes it`, async () => {
        const heard: boolean[] = []
        let take = true
        const handler = (event: KeyboardEvent) => {
          if (take && event.key === "Escape") event.preventDefault()
        }
        destroy = (
          await mountSvelte(
            sv(
              [ui(folder, name, `${name}Content`, `${name}Title`)],
              `<${name} open={true}><${name}Content aria-describedby={undefined} onEscapeKeydown={heard}><${name}Title>First</${name}Title><input data-field onkeydown={field} /></${name}Content></${name}>`,
              `let { heard, field } = $props()`,
            ),
            { heard: (event: KeyboardEvent) => heard.push(event.defaultPrevented), field: by === "on a field inside" ? handler : () => {} },
          )
        ).destroy
        if (by === "on the window") window.addEventListener("keydown", handler, true)
        flushSync()
        await tick()
        await escape()
        expect(open()).toBe(1)
        take = false
        await escape()
        expect(open()).toBe(0)
        // The app's own handler hears both, and can tell them apart.
        expect(heard).toEqual([true, false])
        window.removeEventListener("keydown", handler, true)
      })
    }
  }
})
