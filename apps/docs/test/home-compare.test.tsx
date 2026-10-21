// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { describe, expect, test } from "vitest"

import { CompareSlider } from "@/components/home/compare-slider"
import { GenericScreen, WerewolfScreen } from "@/components/home/compare-screens"
import { homeCopy } from "@/lib/docs/home"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const c = homeCopy("en")

describe("compare slider", () => {
  test("a labelled range moves the split, both sides are rendered markup", async () => {
    const container = document.createElement("div")
    document.body.append(container)
    const root = createRoot(container)
    await act(async () =>
      root.render(
        <CompareSlider
          before={<GenericScreen copy={c.demoUi.card} />}
          after={<WerewolfScreen copy={c.demoUi.card} />}
          labels={c.intro}
        />,
      ),
    )
    const range = container.querySelector<HTMLInputElement>('input[type="range"]')!
    expect(range.getAttribute("aria-label")).toBe("Compare the two screens")
    expect(range.value).toBe("50")
    const frame = container.querySelector<HTMLElement>('[data-slot="compare"]')!
    expect(frame.style.getPropertyValue("--split")).toBe("50%")
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(range, "20")
      range.dispatchEvent(new Event("input", { bubbles: true }))
    })
    expect(frame.style.getPropertyValue("--split")).toBe("20%")
    expect(range.getAttribute("aria-valuetext")).toBe("20% Default AI, 80% With Werewolf")
    expect(container.querySelectorAll('[inert][aria-hidden="true"]').length).toBe(2)
    expect(container.textContent).toContain("Default AI")
    expect(container.textContent).toContain("With Werewolf")
    expect(container.querySelector('[data-slot="card"]')).not.toBeNull()
    await act(async () => root.unmount())
  })
})
