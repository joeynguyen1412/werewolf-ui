import { h } from "vue"
import { mount } from "@vue/test-utils"
import { describe, expect, test } from "vitest"

import { Checklist as ReactChecklist } from "@/registry/werewolf/ui/checklist"
import { Button as ReactButton } from "@/registry/werewolf/ui/button"
import { Checklist } from "@/registry/werewolf/vue/ui/checklist"
import { Button } from "@/registry/werewolf/vue/ui/button"
import { expectParity } from "./helpers/parity"

const items = [
  { id: "profile", label: "Add a profile photo", description: "People recognize you faster." },
  { id: "invite", label: "Invite your team" },
  { id: "billing", label: "Set up billing", disabled: true },
]

describe("Checklist", () => {
  test("tasks with checkboxes, progress and a description match React", async () => {
    await expectParity(
      <ReactChecklist title="Get started" description="Three steps to set up your workspace." items={items} defaultValue={["invite"]} />,
      Checklist,
      { title: "Get started", description: "Three steps to set up your workspace.", items, defaultValue: ["invite"] },
    )
  })

  test("read only, with status icons, no progress and another heading level, matches React", async () => {
    await expectParity(
      <ReactChecklist title="Setup" items={items} value={["profile"]} readOnly showProgress={false} headingLevel={2} labels={{ done: "xong", notDone: "chưa xong" }} />,
      Checklist,
      { title: "Setup", items, value: ["profile"], readOnly: true, showProgress: false, headingLevel: 2, labels: { done: "xong", notDone: "chưa xong" } },
    )
  })

  test("an action shows on tasks that are not done, and a class merges", async () => {
    const withAction = items.map((item) => (item.id === "invite" ? { ...item, action: <ReactButton size="sm">Invite</ReactButton> } : item))
    await expectParity(
      <ReactChecklist title="Setup" items={withAction} defaultValue={["profile"]} className="max-w-md" progressText={(d, t) => `${d}/${t}`} />,
      Checklist,
      { title: "Setup", items, defaultValue: ["profile"], class: "max-w-md", progressText: (d: number, t: number) => `${d}/${t}` },
      { action: ({ item }: { item: { id: string } }) => (item.id === "invite" ? h(Button, { size: "sm" }, () => "Invite") : null) },
    )
  })

  test("ticking a task emits the value in item order", async () => {
    const wrapper = mount(Checklist, { props: { title: "Setup", items, defaultValue: ["invite"] } })
    await wrapper.findAll('[role="checkbox"]')[0].trigger("click")
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([["profile", "invite"]])
    expect(wrapper.find('[data-slot="checklist-item"]').attributes("data-completed")).toBe("true")
    expect(wrapper.text()).toContain("2 of 3 done")
  })
})
