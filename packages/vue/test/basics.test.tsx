import { describe, expect, test } from "vitest"
import { h } from "vue"
import { mount } from "@vue/test-utils"

import { Alert as ReactAlert } from "@/registry/werewolf/ui/alert"
import { EmptyState as ReactEmptyState } from "@/registry/werewolf/ui/empty-state"
import { Separator as ReactSeparator } from "@/registry/werewolf/ui/separator"
import { Spinner as ReactSpinner } from "@/registry/werewolf/ui/spinner"
import { Alert } from "@/registry/werewolf/vue/ui/alert"
import { EmptyState } from "@/registry/werewolf/vue/ui/empty-state"
import { Separator } from "@/registry/werewolf/vue/ui/separator"
import { Spinner } from "@/registry/werewolf/vue/ui/spinner"
import { expectParity } from "./helpers/parity"

describe("EmptyState", () => {
  test("title and description as props", async () => {
    await expectParity(<ReactEmptyState title="No files" description="Upload one to start." />, EmptyState, { title: "No files", description: "Upload one to start." })
  })
  test("icon, description and action as slots", async () => {
    await expectParity(
      <ReactEmptyState title="No files" icon={<svg />} description={<b>Upload</b>} action={<button>Add</button>} />,
      EmptyState,
      { title: "No files" },
      { icon: () => h("svg"), description: () => h("b", "Upload"), action: () => h("button", "Add") },
    )
  })
  test("aria-label replaces the title reference", async () => {
    await expectParity(<ReactEmptyState title="No files" aria-label="Files" />, EmptyState, { title: "No files", "aria-label": "Files" })
  })
})

describe("Spinner", () => {
  for (const tone of ["secondary", "accent", "current"] as const)
    for (const size of ["sm", "md", "lg"] as const)
      test(`${tone} ${size}`, async () => {
        await expectParity(<ReactSpinner tone={tone} size={size} label="Loading comments" />, Spinner, { tone, size, label: "Loading comments" })
      })
  test("draws the icon at the React size", async () => {
    const { vue, react } = await expectParity(<ReactSpinner size="lg" />, Spinner, { size: "lg" })
    expect(vue).toContain('width="24"')
    expect(react).toContain('width="24"')
  })
})

describe("Separator", () => {
  test.each([
    [{}, {}],
    [{ orientation: "vertical" }, { orientation: "vertical" }],
    [{ decorative: false, orientation: "vertical" }, { decorative: false, orientation: "vertical" }],
    [{ decorative: false }, { decorative: false }],
    [{ label: "or" }, { label: "or" }],
    [{ className: "my-lg" }, { class: "my-lg" }],
  ] as const)("%o", async (reactProps, vueProps) => {
    await expectParity(<ReactSeparator {...(reactProps as object)} />, Separator, vueProps)
  })
})

describe("Alert", () => {
  for (const variant of ["info", "success", "warning", "danger"] as const)
    test(variant, async () => {
      await expectParity(<ReactAlert variant={variant} title="Saved">Body</ReactAlert>, Alert, { variant, title: "Saved" }, { default: () => "Body" })
    })
  test("dismissible with an action", async () => {
    await expectParity(
      <ReactAlert title="Saved" action={<a>Undo</a>} dismissible dismissLabel="Dismiss" onDismiss={() => {}} />,
      Alert,
      { title: "Saved", dismissible: true, dismissLabel: "Dismiss" },
      { action: () => h("a", "Undo") },
    )
  })
  test("no icon", async () => {
    await expectParity(<ReactAlert title="Saved" icon={null} />, Alert, { title: "Saved", hideIcon: true })
  })
  test("the close button emits dismiss", async () => {
    const wrapper = mount(Alert, { props: { title: "Saved", dismissible: true, dismissLabel: "Dismiss" } })
    await wrapper.get('[data-slot="alert-close"]').trigger("click")
    expect(wrapper.emitted("dismiss")).toHaveLength(1)
  })
})
