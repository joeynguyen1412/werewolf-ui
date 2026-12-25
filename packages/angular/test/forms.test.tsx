import { describe, expect, test } from "vitest"

import { Checkbox } from "@/registry/werewolf/angular/ui/checkbox"
import { Input } from "@/registry/werewolf/angular/ui/input"
import { RadioGroup, RadioGroupItem } from "@/registry/werewolf/angular/ui/radio-group"
import { Rating } from "@/registry/werewolf/angular/ui/rating"
import { Switch } from "@/registry/werewolf/angular/ui/switch"
import { Textarea } from "@/registry/werewolf/angular/ui/textarea"
import { $, show, type } from "./helpers/act"

const imports = [Checkbox, Switch, Input, Textarea, RadioGroup, RadioGroupItem, Rating]
const radios = '<ww-radio-group-item value="a" aria-label="A" /><ww-radio-group-item value="b" aria-label="B" />'
const submitted = (host: HTMLElement) => Object.fromEntries(new FormData($<HTMLFormElement>(host, "form")))

/** What the form submits and what a person sees in it. They have to agree. */
const state = (host: HTMLElement) => ({
  data: submitted(host),
  shown: {
    checkbox: $(host, '[role="checkbox"]').ariaChecked,
    switch: $(host, '[role="switch"]').ariaChecked,
    radio: host.querySelector<HTMLButtonElement>('[data-slot="radio-group-item"][aria-checked="true"]')?.value,
    rating: host.querySelector<HTMLButtonElement>('[data-slot="rating-option"][aria-checked="true"]')?.value,
  },
})

function change(host: HTMLElement) {
  $(host, '[role="checkbox"]').click()
  $(host, '[role="switch"]').click()
  $(host, '[data-slot="radio-group-item"][aria-checked="false"]').click()
  host.querySelectorAll<HTMLButtonElement>('[data-slot="rating-option"]')[4].click()
  type($(host, 'input[name="in"]'), "typed")
  type($(host, 'textarea[name="ta"]'), "typed")
}

test("a pick fires input and change on the form, with the new value already in it", async () => {
  const seen: string[] = []
  const heard = (event: Event) => {
    const field = event.target as HTMLInputElement
    seen.push(`${event.type} ${field.name}=${new FormData(field.form!).get(field.name)}`)
  }
  const { host, fixture } = show(imports, '<form (input)="heard($event)" (change)="heard($event)"><ww-checkbox name="cb" aria-label="cb" /><ww-switch name="sw" aria-label="sw" /><ww-radio-group name="rg" aria-label="rg">' + radios + '</ww-radio-group><ww-rating name="ra" aria-label="ra" /></form>', { heard })
  for (const selector of ['[role="checkbox"]', '[role="switch"]', '[data-slot="radio-group-item"][value="b"]', '[data-slot="rating-option"][value="3"]']) {
    $(host, selector).click()
    await fixture.whenStable()
  }
  expect(seen).toEqual(["cb=on", "sw=on", "rg=b", "ra=3"].flatMap((entry) => [`input ${entry}`, `change ${entry}`]))
})

describe("a form reset", () => {
  const defaults = `<form (reset)="heard($event)">
    <ww-checkbox name="cb" [checked]="true" aria-label="cb" />
    <ww-switch name="sw" [checked]="true" aria-label="sw" />
    <ww-radio-group name="rg" value="a" aria-label="rg">${radios}</ww-radio-group>
    <ww-rating name="ra" [value]="2" aria-label="ra" />
    <ww-input name="in" value="first" aria-label="in" />
    <ww-textarea name="ta" value="first" aria-label="ta" />
    <button type="reset">Reset</button>
  </form>`
  const first = { data: { cb: "on", sw: "on", rg: "a", ra: "2", in: "first", ta: "first" }, shown: { checkbox: "true", switch: "true", radio: "a", rating: "2" } }
  const reset = (host: HTMLElement) => $(host, '[type="reset"]').click()

  test("goes back to the first values, on screen and in what is submitted", () => {
    const { host, draw } = show(imports, defaults, { heard: () => {} })
    expect(state(host)).toEqual(first)
    reset(host)
    draw()
    expect(state(host)).toEqual(first)
    change(host)
    draw()
    expect(state(host).data).toEqual({ rg: "b", ra: "5", in: "typed", ta: "typed" })
    reset(host)
    draw()
    expect(state(host)).toEqual(first)
  })

  test("that the form cancels changes nothing", () => {
    const { host, draw } = show(imports, defaults, { heard: (event: Event) => event.preventDefault() })
    change(host)
    draw()
    const before = state(host)
    reset(host)
    draw()
    expect(state(host)).toEqual(before)
  })

  test("reaches bound fields", () => {
    const { host, state: fields, draw } = show(
      imports,
      `<form><ww-checkbox name="cb" [(checked)]="cb" aria-label="cb" /><ww-switch name="sw" [(checked)]="sw" aria-label="sw" />
      <ww-radio-group name="rg" [(value)]="rg" aria-label="rg">${radios}</ww-radio-group><ww-rating name="ra" [(value)]="ra" aria-label="ra" />
      <ww-input name="in" [(value)]="text" aria-label="in" /><ww-textarea name="ta" [(value)]="long" aria-label="ta" /><button type="reset">Reset</button></form>`,
      { cb: false, sw: false, rg: "", ra: 0, text: "x", long: "y" },
    )
    change(host)
    draw()
    expect(fields).toMatchObject({ cb: true, sw: true, rg: "a", ra: 5, text: "typed", long: "typed" })
    reset(host)
    draw()
    expect(fields).toMatchObject({ cb: false, sw: false, rg: "", ra: 0, text: "x", long: "y" })
  })
})
