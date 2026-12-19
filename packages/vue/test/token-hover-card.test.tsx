import { afterEach, describe, expect, test, vi } from "vitest"
import { h, nextTick } from "vue"
import { mount } from "@vue/test-utils"

import * as RH from "@/registry/werewolf/ui/hover-card"
import { Token as RToken } from "@/registry/werewolf/ui/token"
import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import * as VH from "@/registry/werewolf/vue/ui/hover-card"
import { Token as VToken } from "@/registry/werewolf/vue/ui/token"
import { Avatar as VAvatar } from "@/registry/werewolf/vue/ui/avatar"
import { expectClientParity, expectParity } from "./helpers/parity"

describe("Token", () => {
  for (const color of ["pink", "blue", "gray"] as const)
    for (const disabled of [false, true])
      test(`${color}${disabled ? ", disabled" : ""}, removable`, async () => {
        await expectParity(
          <RToken color={color} disabled={disabled} swatch="var(--color-blue-500)" onRemove={() => {}} removeLabel="Remove spacing-md">spacing-md</RToken>,
          VToken,
          { color, disabled, swatch: "var(--color-blue-500)", removeLabel: "Remove spacing-md" },
          { default: () => "spacing-md" },
        )
      })
  test("with an avatar", async () => {
    await expectParity(
      <RToken avatar={<RAvatar variant="solid" color="blue" alt="">A</RAvatar>}>Anh</RToken>,
      VToken,
      {},
      { default: () => "Anh", avatar: () => h(VAvatar, { variant: "solid", color: "blue", alt: "" }, () => "A") },
    )
  })
  test("the remove button emits remove", async () => {
    const wrapper = mount(VToken, { props: { removeLabel: "Remove a" }, slots: { default: () => "a" } })
    await wrapper.get('[data-slot="token-remove"]').trigger("click")
    expect(wrapper.emitted("remove")).toHaveLength(1)
  })
})

// jsdom has no PointerEvent; a MouseEvent with pointerType stands in for it.
const pointer = (type: string, pointerType: string) => Object.assign(new MouseEvent(type), { pointerType })

// The Vue primitive names the panel by its anchor and places it with attributes the React one leaves out.
const IGNORE = /^(?:tabindex|data-aria-hidden|aria-hidden|data-dismissable-layer|dir|data-side|data-align|style|aria-labelledby)$/

describe("HoverCard", () => {
  afterEach(() => {
    vi.useRealTimers()
  })
  test("open", async () => {
    await expectClientParity(
      <RH.HoverCard open>
        <RH.HoverCardTrigger asChild><a href="/linh">Linh</a></RH.HoverCardTrigger>
        <RH.HoverCardContent className="w-80">Product designer</RH.HoverCardContent>
      </RH.HoverCard>,
      VH.HoverCard,
      { open: true },
      {
        default: () => [
          h(VH.HoverCardTrigger, { asChild: true }, () => h("a", { href: "/linh" }, "Linh")),
          h(VH.HoverCardContent, { class: "w-80" }, () => "Product designer"),
        ],
      },
      { ignore: IGNORE },
    )
  })
  test("opens after the hover delay and closes after leaving", async () => {
    vi.useFakeTimers()
    const wrapper = mount(VH.HoverCard, {
      props: { openDelay: 100, closeDelay: 50 },
      slots: { default: () => [h(VH.HoverCardTrigger, { asChild: true }, () => h("a", { href: "/linh" }, "Linh")), h(VH.HoverCardContent, null, () => "Card")] },
      attachTo: document.body,
    })
    const trigger = wrapper.get("a")
    trigger.element.dispatchEvent(pointer("pointerenter", "mouse"))
    vi.advanceTimersByTime(99)
    expect(wrapper.emitted("update:open")).toBeUndefined()
    vi.advanceTimersByTime(1)
    await nextTick()
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([true])
    trigger.element.dispatchEvent(pointer("pointerleave", "mouse"))
    vi.advanceTimersByTime(50)
    await nextTick()
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false])
    wrapper.unmount()
  })
  test("a touch does not open it", async () => {
    vi.useFakeTimers()
    const wrapper = mount(VH.HoverCard, {
      slots: { default: () => [h(VH.HoverCardTrigger, { asChild: true }, () => h("a", { href: "/linh" }, "Linh")), h(VH.HoverCardContent, null, () => "Card")] },
      attachTo: document.body,
    })
    const trigger = wrapper.get("a")
    trigger.element.dispatchEvent(pointer("pointerenter", "touch"))
    trigger.element.dispatchEvent(pointer("pointerdown", "touch"))
    trigger.element.dispatchEvent(new FocusEvent("focus"))
    vi.advanceTimersByTime(1000)
    expect(wrapper.emitted("update:open")).toBeUndefined()
    wrapper.unmount()
  })
})
