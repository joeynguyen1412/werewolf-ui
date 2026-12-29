import { describe, expect, test, vi } from "vitest"

import { TimePicker } from "@/registry/werewolf/angular/ui/time-picker"
import { TimePicker as RTimePicker } from "@/registry/werewolf/ui/time-picker"
import { $, key, show } from "./helpers/act"
import { sameAsReact } from "./helpers/from-react"

const IGNORE = /^(?:aria-controls|aria-expanded|aria-haspopup|data-state)$/

describe("TimePicker", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`placeholder, ${size}`, async () => {
      await sameAsReact(<RTimePicker size={size} />, { ignore: IGNORE })
    })

  test("disabled", async () => {
    await sameAsReact(<RTimePicker disabled placeholder="Giờ" />, { ignore: IGNORE })
  })

  test("time-picker.wrap: ArrowUp at 00 and ArrowDown at 23 or 55 clamp without wrapping or carrying", async () => {
    const { host, draw, destroy } = show([TimePicker], "<ww-time-picker />")
    $<HTMLButtonElement>(host, '[data-slot="time-picker-trigger"]').click()
    draw()
    const options = (part: string) => [...document.querySelectorAll<HTMLButtonElement>(`[data-slot="${part}"] [role="option"]`)]
    await vi.waitFor(() => expect(document.activeElement).toBe(options("hour")[0]))
    const hours = options("hour")
    const minutes = options("minute")
    expect(hours[0].textContent!.trim()).toBe("00")
    expect(hours[23].textContent!.trim()).toBe("23")
    expect(minutes[0].textContent!.trim()).toBe("00")
    expect(minutes[11].textContent!.trim()).toBe("55")

    key(hours[0], "ArrowUp")
    expect(document.activeElement).toBe(hours[0])
    key(hours[0], "End")
    expect(document.activeElement).toBe(hours[23])
    key(hours[23], "ArrowDown")
    expect(document.activeElement).toBe(hours[23])

    minutes[0].focus()
    key(minutes[0], "ArrowUp")
    expect(document.activeElement).toBe(minutes[0])
    key(minutes[0], "End")
    expect(document.activeElement).toBe(minutes[11])
    key(minutes[11], "ArrowDown")
    expect(document.activeElement).toBe(minutes[11])
    destroy()
  })
})
