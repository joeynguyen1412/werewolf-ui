import { expect, test } from "vitest"
import { flushSync } from "svelte"

import { mountSvelte, sv, ui } from "./helpers/parity"

// `let on = $state<boolean>()` is how a Svelte page declares a value it has no answer for yet.
test.each([
  ["Checkbox", "checkbox", "checked", "aria-checked"],
  ["Switch", "switch", "checked", "aria-checked"],
  ["Toggle", "toggle", "pressed", "aria-pressed"],
])("%s fills a bound variable that starts undefined", async (name, folder, prop, aria) => {
  const { host, destroy } = await mountSvelte(sv(ui(folder, name), `<${name} bind:${prop}={on} aria-label="On" /><output>{String(on)}</output>`, `let on = $state<boolean>()`))
  const control = host.querySelector("button")!
  const bound = () => host.querySelector("output")!.textContent
  expect(bound()).toBe("undefined")
  for (const next of ["true", "false"]) {
    control.click()
    flushSync()
    expect(control.getAttribute(aria)).toBe(next)
    expect(bound()).toBe(next)
  }
  destroy()
})
