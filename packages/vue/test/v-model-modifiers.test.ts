import { describe, expect, test } from "vitest"
import { defineComponent, h, nextTick, ref, type Component } from "vue"
import { mount } from "@vue/test-utils"

import { Input } from "@/registry/werewolf/vue/ui/input"
import { Textarea } from "@/registry/werewolf/vue/ui/textarea"

/** A parent with v-model on the component, as a template compiles it. */
function mountModel(component: Component, prop: "modelValue" | "value", modifiers: { trim?: boolean; number?: boolean }) {
  const model = ref<unknown>("")
  const modifierProp = prop === "value" ? "valueModifiers" : "modelModifiers"
  const wrapper = mount(
    defineComponent({
      setup: () => () => h(component as never, { [prop]: model.value, [`onUpdate:${prop}`]: (next: unknown) => (model.value = next), [modifierProp]: modifiers } as never),
    }),
  )
  const field = wrapper.find<HTMLInputElement>("input, textarea")
  /** Types one character at a time, as a person does. */
  const type = async (text: string) => {
    for (const character of text) {
      field.element.value += character
      await field.trigger("input")
      await nextTick()
    }
  }
  return { model, field, type }
}

for (const [name, component] of [["Input", Input], ["Textarea", Textarea]] as const)
  describe(`${name} with v-model modifiers`, () => {
    for (const prop of ["modelValue", "value"] as const) {
      test(`${prop}.trim keeps a space while typing and drops it on leaving`, async () => {
        const { model, field, type } = mountModel(component, prop, { trim: true })
        await type("hello world ")
        expect(field.element.value).toBe("hello world ")
        expect(model.value).toBe("hello world")
        await field.trigger("change")
        expect(field.element.value).toBe("hello world")
      })
      test(`${prop}.number keeps a decimal point while typing`, async () => {
        const { model, field, type } = mountModel(component, prop, { number: true })
        await type("1.50")
        expect(field.element.value).toBe("1.50")
        expect(model.value).toBe(1.5)
      })
    }
    test("a new value from the parent replaces what was typed", async () => {
      const { model, field, type } = mountModel(component, "modelValue", { trim: true })
      await type("abc ")
      model.value = "xyz"
      await nextTick()
      expect(field.element.value).toBe("xyz")
    })
    test("the modifiers stay out of the DOM", () => {
      const { field } = mountModel(component, "modelValue", { trim: true })
      expect(field.attributes("modelmodifiers")).toBeUndefined()
    })
  })
