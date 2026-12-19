import { describe, expect, test } from "vitest"
import { h, nextTick } from "vue"
import { mount } from "@vue/test-utils"

import { Avatar as ReactAvatar } from "@/registry/werewolf/ui/avatar"
import * as R from "@/registry/werewolf/ui/tabs"
import { Avatar } from "@/registry/werewolf/vue/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/werewolf/vue/ui/tabs"
import { dom, expectParity, vueHtml } from "./helpers/parity"

describe("Avatar", () => {
  for (const variant of ["soft", "solid"] as const)
    for (const size of ["xs", "sm", "md", "lg", "xl"] as const)
      test(`${variant} ${size}`, async () => {
        await expectParity(<ReactAvatar variant={variant} size={size} alt="Ada Lovelace" name="Ada Lovelace" />, Avatar, { variant, size, alt: "Ada Lovelace", name: "Ada Lovelace" })
      })
  test.each([
    [{ alt: "Ada", color: "teal", shape: "square" }, { alt: "Ada", color: "teal", shape: "square" }],
    [{ alt: "Ada", status: "online" }, { alt: "Ada", status: "online" }],
    [{ alt: "", status: "away", statusLabel: "Vắng mặt" }, { alt: "", status: "away", statusLabel: "Vắng mặt" }],
    [{ alt: "" }, { alt: "" }],
  ] as const)("%o", async (reactProps, vueProps) => {
    await expectParity(<ReactAvatar {...(reactProps as unknown as { alt: string })}>AL</ReactAvatar>, Avatar, vueProps, { default: () => "AL" })
  })
})

test("Avatar keeps the photo hidden until it loads, with the initials showing", async () => {
  const html = await vueHtml(Avatar, { alt: "Ada", src: "/ada.png", class: "ring-2" }, { default: () => "AL" })
  const root = dom(html).querySelector<HTMLElement>('[data-slot="avatar"]')!
  expect(root.className).toContain("ring-2")
  const image = root.querySelector<HTMLImageElement>('[data-slot="avatar-image"]')!
  expect(image.style.display).toBe("none")
  expect(image.getAttribute("alt")).toBe("")
  expect(image.getAttribute("role")).toBe("presentation")
  expect(root.querySelector('[data-slot="avatar-fallback"]')!.textContent).toBe("AL")
})

const reactTabs = (variant: "underline" | "segmented", size: "sm" | "md" | "lg" | "xl", props: { orientation?: "vertical"; fullWidth?: boolean } = {}) => (
  <R.Tabs defaultValue="a" orientation={props.orientation}>
    <R.TabsList variant={variant} size={size} fullWidth={props.fullWidth} aria-label="Sections">
      <R.TabsTrigger value="a">Account</R.TabsTrigger>
      <R.TabsTrigger value="b" disabled>Billing</R.TabsTrigger>
      <R.TabsTrigger value="c" iconOnly aria-label="Settings">S</R.TabsTrigger>
    </R.TabsList>
    <R.TabsContent value="a" pending pendingLabel="Loading account">One</R.TabsContent>
    <R.TabsContent value="b">Two</R.TabsContent>
  </R.Tabs>
)
const vueTabs = (variant: "underline" | "segmented", size: "sm" | "md" | "lg" | "xl", props: { fullWidth?: boolean } = {}) => ({
  default: () => [
    h(TabsList, { variant, size, fullWidth: props.fullWidth, "aria-label": "Sections" }, () => [
      h(TabsTrigger, { value: "a" }, () => "Account"),
      h(TabsTrigger, { value: "b", disabled: true }, () => "Billing"),
      h(TabsTrigger, { value: "c", iconOnly: true, "aria-label": "Settings" }, () => "S"),
    ]),
    h(TabsContent, { value: "a", pending: true, pendingLabel: "Loading account" }, () => "One"),
    h(TabsContent, { value: "b" }, () => "Two"),
  ],
})

// Attributes the two headless libraries set differently with no visible or spoken effect: which trigger holds the roving
// tab stop before any focus, a data-active copy of data-state, dir on the list, and aria-controls, which the Vue
// primitive adds once the panel is mounted in the browser.
const TABS_IGNORE = /^(?:aria-controls|tabindex|data-active|dir)$/

describe("Tabs", () => {
  for (const variant of ["underline", "segmented"] as const)
    for (const size of ["sm", "md", "lg", "xl"] as const)
      test(`${variant} ${size}`, async () => {
        await expectParity(reactTabs(variant, size), Tabs, { defaultValue: "a" }, vueTabs(variant, size), { ignore: TABS_IGNORE })
      })
  test("vertical, full width", async () => {
    await expectParity(reactTabs("segmented", "md", { orientation: "vertical", fullWidth: true }), Tabs, { defaultValue: "a", orientation: "vertical" }, vueTabs("segmented", "md", { fullWidth: true }), { ignore: TABS_IGNORE })
  })
  test("a press selects the tab and updates v-model:value", async () => {
    const wrapper = mount(Tabs, { props: { defaultValue: "a" }, slots: vueTabs("underline", "md"), attachTo: document.body })
    const tab = wrapper.findAll('[role="tab"]')[2]
    await tab.trigger("mousedown", { button: 0 })
    await nextTick()
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual(["c"])
    expect(tab.attributes("aria-selected")).toBe("true")
    wrapper.unmount()
  })
})
