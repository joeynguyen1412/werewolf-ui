import { describe, expect, test } from "vitest"

import { Checkbox } from "@/registry/werewolf/angular/ui/checkbox"
import { Input } from "@/registry/werewolf/angular/ui/input"
import { Switch } from "@/registry/werewolf/angular/ui/switch"
import { Textarea } from "@/registry/werewolf/angular/ui/textarea"
import { $, show, type } from "./helpers/act"

const imports = [Checkbox, Switch, Input, Textarea]
const submitted = (host: HTMLElement) => Object.fromEntries(new FormData($<HTMLFormElement>(host, "form")))

/** What the form submits and what a person sees in it. They have to agree. */
const state = (host: HTMLElement) => ({
  data: submitted(host),
  shown: { checkbox: $(host, '[role="checkbox"]').ariaChecked, switch: $(host, '[role="switch"]').ariaChecked },
})

function change(host: HTMLElement) {
  $(host, '[role="checkbox"]').click()
  $(host, '[role="switch"]').click()
  type($(host, 'input[name="in"]'), "typed")
  type($(host, 'textarea[name="ta"]'), "typed")
}

test("a pick fires input and change on the form, with the new value already in it", async () => {
  const seen: string[] = []
  const heard = (event: Event) => {
    const field = event.target as HTMLInputElement
    seen.push(`${event.type} ${field.name}=${new FormData(field.form!).get(field.name)}`)
  }
  const { host, fixture } = show(imports, '<form (input)="heard($event)" (change)="heard($event)"><ww-checkbox name="cb" aria-label="cb" /><ww-switch name="sw" aria-label="sw" /></form>', { heard })
  for (const role of ["checkbox", "switch"]) {
    $(host, `[role="${role}"]`).click()
    await fixture.whenStable()
  }
  expect(seen).toEqual(["input cb=on", "change cb=on", "input sw=on", "change sw=on"])
})

describe("a form reset", () => {
  const defaults = `<form (reset)="heard($event)">
    <ww-checkbox name="cb" [checked]="true" aria-label="cb" />
    <ww-switch name="sw" [checked]="true" aria-label="sw" />
    <ww-input name="in" value="first" aria-label="in" />
    <ww-textarea name="ta" value="first" aria-label="ta" />
    <button type="reset">Reset</button>
  </form>`
  const first = { data: { cb: "on", sw: "on", in: "first", ta: "first" }, shown: { checkbox: "true", switch: "true" } }
  const reset = (host: HTMLElement) => $(host, '[type="reset"]').click()

  test("goes back to the first values, on screen and in what is submitted", () => {
    const { host, draw } = show(imports, defaults, { heard: () => {} })
    expect(state(host)).toEqual(first)
    reset(host)
    draw()
    expect(state(host)).toEqual(first)
    change(host)
    draw()
    expect(state(host).data).toEqual({ in: "typed", ta: "typed" })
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
      <ww-input name="in" [(value)]="text" aria-label="in" /><ww-textarea name="ta" [(value)]="long" aria-label="ta" /><button type="reset">Reset</button></form>`,
      { cb: false, sw: false, text: "x", long: "y" },
    )
    change(host)
    draw()
    expect(fields).toMatchObject({ cb: true, sw: true, text: "typed", long: "typed" })
    reset(host)
    draw()
    expect(fields).toMatchObject({ cb: false, sw: false, text: "x", long: "y" })
  })
})
