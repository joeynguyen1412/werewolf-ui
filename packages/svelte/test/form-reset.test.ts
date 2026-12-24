import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { mountSvelte, sv, ui } from "./helpers/parity"

const imports = [
  ui("checkbox", "Checkbox"),
  ui("switch", "Switch"),
  ui("radio-group", "RadioGroup", "RadioGroupItem"),
  ui("rating", "Rating"),
  ui("input", "Input"),
  ui("textarea", "Textarea"),
]
const radios = `<RadioGroupItem value="a" aria-label="A" /><RadioGroupItem value="b" aria-label="B" />`
const $ = <T extends HTMLElement>(host: HTMLElement, selector: string) => host.querySelector<T>(selector)!
const type = (field: HTMLInputElement | HTMLTextAreaElement, text: string) => {
  field.value = text
  field.dispatchEvent(new Event("input", { bubbles: true }))
}
const submitted = (host: HTMLElement) => Object.fromEntries(new FormData($<HTMLFormElement>(host, "form")))
/** What the form submits and what a person sees in it. They have to agree. */
function state(host: HTMLElement) {
  const shown = {
    checkbox: $(host, '[role="checkbox"]').ariaChecked,
    switch: $(host, '[role="switch"]').ariaChecked,
    radio: host.querySelector<HTMLButtonElement>('[data-slot="radio-group-item"][aria-checked="true"]')?.value,
    rating: host.querySelector<HTMLButtonElement>('[data-slot="rating-option"][aria-checked="true"]')?.value,
  }
  return { data: submitted(host), shown }
}
function change(host: HTMLElement) {
  $(host, '[role="checkbox"]').click()
  $(host, '[role="switch"]').click()
  $(host, '[data-slot="radio-group-item"][aria-checked="false"]').click()
  host.querySelectorAll<HTMLButtonElement>('[data-slot="rating-option"]')[4].click()
  type($(host, 'input[name="in"]'), "typed")
  type($(host, 'textarea[name="ta"]'), "typed")
  flushSync()
}
const reset = (host: HTMLElement) => {
  $(host, '[type="reset"]').click()
  flushSync()
}

describe("a form reset", () => {
  const defaults = sv(
    imports,
    `<form onreset={(event) => { if (cancel) event.preventDefault() }}>
  <Checkbox name="cb" defaultChecked aria-label="cb" />
  <Switch name="sw" defaultChecked aria-label="sw" />
  <RadioGroup name="rg" defaultValue="a" aria-label="rg">${radios}</RadioGroup>
  <Rating name="ra" defaultValue={2} aria-label="ra" />
  <Input name="in" defaultValue="first" aria-label="in" />
  <Textarea name="ta" defaultValue="first" aria-label="ta" />
  <button type="reset">Reset</button>
</form>`,
    `let { cancel = false } = $props()`,
  )
  const first = {
    data: { cb: "on", sw: "on", rg: "a", ra: "2", in: "first", ta: "first" },
    shown: { checkbox: "true", switch: "true", radio: "a", rating: "2" },
  }

  test("goes back to the defaults, on screen and in what is submitted", async () => {
    const { host, destroy } = await mountSvelte(defaults)
    expect(state(host)).toEqual(first)
    change(host)
    expect(state(host).data).toEqual({ rg: "b", ra: "5", in: "typed", ta: "typed" })
    reset(host)
    expect(state(host)).toEqual(first)
    destroy()
  })

  test("leaves an untouched form as it was", async () => {
    const { host, destroy } = await mountSvelte(defaults)
    reset(host)
    expect(state(host)).toEqual(first)
    destroy()
  })

  test("that the form cancels changes nothing", async () => {
    const { host, destroy } = await mountSvelte(defaults, { cancel: true })
    change(host)
    const before = state(host)
    reset(host)
    expect(state(host)).toEqual(before)
    destroy()
  })

  test("reaches bound variables and the change callbacks", async () => {
    const calls: unknown[] = []
    const { host, destroy } = await mountSvelte(
      sv(
        imports,
        `<form>
  <Checkbox bind:checked={cb} onCheckedChange={call} name="cb" aria-label="cb" />
  <Switch bind:checked={sw} onCheckedChange={call} name="sw" aria-label="sw" />
  <RadioGroup bind:value={rg} onValueChange={call} name="rg" aria-label="rg">${radios}</RadioGroup>
  <Rating bind:value={ra} onValueChange={call} name="ra" aria-label="ra" />
  <Input bind:value={inp} onValueChange={call} name="in" aria-label="in" />
  <Textarea bind:value={ta} onValueChange={call} name="ta" aria-label="ta" />
  <button type="reset">Reset</button>
</form>
<output>{JSON.stringify([cb, sw, rg, ra, inp, ta])}</output>`,
        `let { call } = $props()
let cb = $state(false), sw = $state(false), rg = $state(""), ra = $state(0), inp = $state("x"), ta = $state("y")`,
      ),
      { call: (value: unknown) => calls.push(value) },
    )
    change(host)
    expect($(host, "output").textContent).toBe('[true,true,"a",5,"typed","typed"]')
    calls.length = 0
    reset(host)
    expect($(host, "output").textContent).toBe('[false,false,"",0,"x","y"]')
    expect(calls).toEqual([false, false, "", 0, "x", "y"])
    expect(state(host).data).toEqual({ in: "x", ta: "y" })
    destroy()
  })

  test("keeps the text of the fields that keep their value", async () => {
    const { host, destroy } = await mountSvelte(
      sv(
        [
          ui("number-input", "NumberInput"),
          ui("counter", "Counter"),
          ui("phone-input", "PhoneInput"),
          ui("combobox", "Combobox", "ComboboxItem"),
          ui("composer", "Composer"),
          ui("otp-input", "OtpInput"),
        ],
        `<form>
  <NumberInput name="n" defaultValue={3} aria-label="n" />
  <Counter name="c" defaultValue={2} aria-label="c" />
  <PhoneInput name="p" defaultValue="912345678" aria-label="p" />
  <Combobox name="b" defaultValue="a" aria-label="b"><ComboboxItem value="a" textValue="Apple">Apple</ComboboxItem></Combobox>
  <Composer name="m" defaultValue="Hello" label="m" />
  <OtpInput name="o" defaultValue="1234" aria-label="o" />
  <button type="reset">Reset</button>
</form>`,
      ),
    )
    const fields = () => [...host.querySelectorAll<HTMLInputElement>('input:not([type="hidden"]), textarea')].map((field) => field.value)
    const before = [fields(), submitted(host)]
    expect(before[0]).toEqual(expect.arrayContaining(["3", "2", "912345678", "Apple", "Hello", "1234"]))
    reset(host)
    expect([fields(), submitted(host)]).toEqual(before)
    destroy()
  })
})
