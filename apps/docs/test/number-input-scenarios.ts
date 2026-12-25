import { expect, vi } from "vitest"
import list from "./number-input-scenarios.json"

export type Scenario = { name: string; button?: string; touch?: boolean; props?: Record<string, unknown>; steps: unknown[][] }
export const scenarios = list as Scenario[]

export type Field = {
  root: ParentNode
  /** Every value the field asked its app to store, in order. The app stores each one. */
  calls: unknown[]
  set: (props: Record<string, unknown>) => unknown
  /** Runs something that changes the field and waits until the framework has drawn it. */
  flush: (run: () => unknown) => unknown
}

/**
 * Plays one scenario on a mounted field. jsdom sends no leave and no click of its own, so this sends the events Chromium
 * sends; .claude/skills/verify/playground/examples/number-input.mjs plays the same list with a real mouse and touch.
 */
export async function playScenario({ button = "Increase", touch = false, steps }: Scenario, field: Field) {
  const find = (label: string) => field.root.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)
  const other = button === "Increase" ? "Decrease" : "Increase"
  let pressed: HTMLButtonElement | null = null
  let mouseButton = 0
  let over: string | null = button
  let entered = true

  const send = (target: Element, type: string) =>
    field.flush(() => target.dispatchEvent(new MouseEvent(type, { bubbles: type !== "pointerleave", cancelable: true, button: mouseButton, relatedTarget: type === "pointerout" ? document.body : null })))
  // React listens to pointerout, Vue and Svelte to pointerleave.
  const leave = async (target: Element) => {
    entered = false
    await send(target, "pointerout")
    await send(target, "pointerleave")
  }

  for (const [step, ...args] of steps) {
    if (step === "press") {
      pressed = find(button)!
      mouseButton = (args[0] as number | undefined) ?? 0
      over = button
      entered = true
      await send(pressed, "pointerdown")
    } else if (step === "wait") await field.flush(() => vi.advanceTimersByTime(args[0] as number))
    else if (step === "leave" || step === "slide") {
      if (entered) await leave(pressed!)
      over = step === "slide" ? other : null
    } else if (step === "return") {
      over = button
      entered = true
    } else if (step === "cancel") await send(pressed!, "pointercancel")
    else if (step === "set") await field.set(args[0] as Record<string, unknown>)
    else if (step === "activate") await field.flush(() => find(button)!.click())
    else if (step === "release") {
      const target = over && find(over)
      if (target && !target.disabled) {
        await send(target, "pointerup")
        if (touch) await leave(target)
        // A click needs the press and the release on the same element, and the primary button.
        if (target === pressed && mouseButton === 0) await field.flush(() => target.click())
      }
      pressed = null
    } else if (step === "expect") expect(field.calls).toEqual(args)
    else throw new Error(`Unknown step ${String(step)}`)
    // A button that turns disabled ignores the pointer, which the browser reports as a leave.
    if (pressed?.isConnected && pressed.disabled && entered) await leave(pressed)
  }
}
