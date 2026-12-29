import { afterEach, describe, expect, test, vi } from "vitest"
import { flushSync } from "svelte"

import { mountSvelte, sv, ui } from "./helpers/parity"

const otp = sv(ui("otp-input", "OtpInput"), `<OtpInput {...p} />`, "let p = $props()")

function pasteText(input: HTMLInputElement, text: string) {
  const event = new Event("paste", { bubbles: true, cancelable: true }) as ClipboardEvent
  Object.defineProperty(event, "clipboardData", {
    value: { getData: (type: string) => (type === "text" || type === "text/plain" ? text : "") },
  })
  input.dispatchEvent(event)
  flushSync()
  return event
}

describe("OtpInput interactions (Svelte)", () => {
  let destroy: (() => void) | undefined

  afterEach(() => {
    destroy?.()
    destroy = undefined
    document.body.innerHTML = ""
  })

  const input = () => document.querySelector<HTMLInputElement>('input[data-slot="otp-input-input"]')!
  const slots = () => [...document.querySelectorAll<HTMLElement>('[data-slot="otp-input-slot"]')]
  const slotText = () => slots().map((s) => s.textContent)
  const typeText = (val: string) => {
    input().value = val
    input().dispatchEvent(new Event("input", { bubbles: true }))
    flushSync()
  }

  test("[pin-input.paste] formatted and unformatted paste from start, middle, and selection preserves preceding slots and stops at capacity", async () => {
    const changes: string[] = []
    const completes: string[] = []
    let mounted = await mountSvelte(otp, { length: 6, onValueChange: (v: string) => changes.push(v), onComplete: (v: string) => completes.push(v) })
    destroy = mounted.destroy
    pasteText(input(), "12-34-56")
    expect(slotText()).toEqual(["1", "2", "3", "4", "5", "6"])
    expect(changes).toEqual(["123456"])
    expect(completes).toEqual(["123456"])

    destroy()
    mounted = await mountSvelte(otp, { length: 6 })
    destroy = mounted.destroy
    const cleanPaste = pasteText(input(), "987654321")
    expect(cleanPaste.defaultPrevented).toBe(false)
    typeText("987654321")
    expect(input().value).toBe("987654")
    expect(slotText()).toEqual(["9", "8", "7", "6", "5", "4"])

    destroy()
    mounted = await mountSvelte(otp, { length: 6, defaultValue: "1234" })
    destroy = mounted.destroy
    input().focus()
    input().setSelectionRange(2, 2)
    pasteText(input(), "9-8-7-6")
    expect(input().value).toBe("129834")

    destroy()
    mounted = await mountSvelte(otp, { variant: "split", pattern: "alphanumeric", defaultValue: "ab" })
    destroy = mounted.destroy
    input().focus()
    input().setSelectionRange(2, 2)
    pasteText(input(), "12-cd-34-ef-56")
    expect(input().value).toBe("ab12cd34")

    destroy()
    mounted = await mountSvelte(otp, { length: 4, defaultValue: "1234" })
    destroy = mounted.destroy
    input().focus()
    input().setSelectionRange(1, 3)
    pasteText(input(), "abc-!")
    expect(input().value).toBe("1234")
  })

  test("[pin-input.paste] readOnly field ignores paste", async () => {
    const changes: string[] = []
    const mounted = await mountSvelte(otp, { length: 4, defaultValue: "12", readonly: true, onValueChange: (v: string) => changes.push(v) })
    destroy = mounted.destroy
    pasteText(input(), "3456")
    expect(input().value).toBe("12")
    expect(changes).toEqual([])
  })

  test("[pin-input.edit] repeated characters and overflow capping keep one character per slot", async () => {
    let mounted = await mountSvelte(otp, { length: 4, defaultValue: "123456" })
    destroy = mounted.destroy
    expect(input().value).toBe("1234")

    destroy()
    const changes: string[] = []
    mounted = await mountSvelte(otp, { length: 4, onValueChange: (v: string) => changes.push(v) })
    destroy = mounted.destroy
    typeText("1")
    typeText("11")
    typeText("111")
    typeText("1111")
    typeText("11119")
    expect(changes).toEqual(["1", "11", "111", "1111"])
    expect(input().value).toBe("1111")
  })

  test("[pin-input.filter] invalid characters in numeric and alphanumeric modes neither advance nor complete", async () => {
    const changes: string[] = []
    const completes: string[] = []
    let mounted = await mountSvelte(otp, { length: 4, defaultValue: "123", onValueChange: (v: string) => changes.push(v), onComplete: (v: string) => completes.push(v) })
    destroy = mounted.destroy
    input().dispatchEvent(new FocusEvent("focus"))
    flushSync()
    typeText("123x")
    expect(input().value).toBe("123")
    typeText("123-")
    expect(changes).toEqual([])
    expect(completes).toEqual([])
    expect(slots()[3].hasAttribute("data-active")).toBe(true)

    destroy()
    mounted = await mountSvelte(otp, { length: 4, pattern: "alphanumeric", defaultValue: "a1B", onValueChange: (v: string) => changes.push(v), onComplete: (v: string) => completes.push(v) })
    destroy = mounted.destroy
    typeText("a1B-")
    expect(completes).toEqual([])
    typeText("a1B2")
    expect(completes).toEqual(["a1B2"])
  })

  test("[pin-input.remove] backspace and middle deletion compact without holes or underflow", async () => {
    const mounted = await mountSvelte(otp, { length: 4, defaultValue: "1234" })
    destroy = mounted.destroy
    typeText("134")
    expect(slotText()).toEqual(["1", "3", "4", ""])
    typeText("")
    typeText("")
    expect(slotText()).toEqual(["", "", "", ""])
  })

  test("[pin-input.sync] controlled updates, reset, and rejection keep DOM value and slots aligned", async () => {
    const calls: string[] = []
    const completes: string[] = []
    const source = sv(
      ui("otp-input", "OtpInput"),
      `<OtpInput length={4} bind:value={() => held, () => {}} onValueChange={(next) => { calls.push(next); if (!reject) held = next }} onComplete={(code) => completes.push(code)} /><button id="clear" onclick={() => (held = "")}>clear</button>`,
      `let { calls, completes } = $props()\nlet held = $state("12")\nlet reject = true`,
    )
    const mounted = await mountSvelte(source, { calls, completes })
    destroy = mounted.destroy
    typeText("123")
    await Promise.resolve()
    expect(calls).toEqual(["123"])
    expect(input().value).toBe("12")
    expect(slotText()).toEqual(["1", "2", "", ""])
    expect(completes).toEqual([])
  })

  test("[pin-input.edit] [pin-input.paste] onComplete is idempotent across mount, rerenders, overflow, and invalid input", async () => {
    const completes: string[] = []
    const source = sv(
      ui("otp-input", "OtpInput"),
      `<OtpInput length={4} defaultValue="123" data-tick={tick} onComplete={(code) => completes.push(code)} /><button id="tick" onclick={() => tick++}>tick</button>`,
      `let { completes } = $props()\nlet tick = $state(0)`,
    )
    let mounted = await mountSvelte(source, { completes })
    destroy = mounted.destroy
    input().setSelectionRange(0, 3)
    pasteText(input(), "12-34-56")
    expect(completes).toEqual(["1234"])

    document.querySelector<HTMLButtonElement>("#tick")!.click()
    flushSync()
    typeText("1234x")
    typeText("12345")
    pasteText(input(), "99-99")
    expect(completes).toEqual(["1234"])

    typeText("123")
    typeText("1234")
    expect(completes).toEqual(["1234", "1234"])

    destroy()
    const onMountComplete = vi.fn()
    mounted = await mountSvelte(otp, { length: 4, defaultValue: "7777", onComplete: onMountComplete })
    destroy = mounted.destroy
    expect(onMountComplete).not.toHaveBeenCalled()
  })
})
