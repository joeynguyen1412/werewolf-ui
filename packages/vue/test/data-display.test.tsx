import { describe, expect, test, vi } from "vitest"
import { h, nextTick } from "vue"
import { flushPromises, mount } from "@vue/test-utils"
import { IconUsers as RUsers } from "@tabler/icons-react"
import { IconUsers as VUsers } from "@tabler/icons-vue"

import * as RM from "@/registry/werewolf/ui/metadata"
import { CopyButton as RCopyButton } from "@/registry/werewolf/ui/copy-button"
import * as VM from "@/registry/werewolf/vue/ui/metadata"
import { CopyButton as VCopyButton } from "@/registry/werewolf/vue/ui/copy-button"
import { DataTrend as RDataTrend } from "@/registry/werewolf/ui/data-trend"
import { GroupAvatar as RGroupAvatar } from "@/registry/werewolf/ui/group-avatar"
import { DataTrend as VDataTrend } from "@/registry/werewolf/vue/ui/data-trend"
import { GroupAvatar as VGroupAvatar } from "@/registry/werewolf/vue/ui/group-avatar"
import { expectParity } from "./helpers/parity"

describe("DataTrend", () => {
  for (const trend of ["up", "down", "flat"] as const)
    for (const size of ["sm", "md", "lg"] as const)
      test(`${trend}, ${size}`, async () => {
        const props = { label: "Active users", value: "12,480", trend, change: "4.2%", comparison: "vs last week", size }
        await expectParity(<RDataTrend {...props} />, VDataTrend, props)
      })
  test("with an icon, a spark and labels in another language", async () => {
    const props = { label: "Doanh thu", value: 98, trend: "up" as const, change: 3, trendLabels: { up: "Tăng" } }
    await expectParity(
      <RDataTrend {...props} leadingIcon={<RUsers />} spark={<svg data-slot="spark" />} />,
      VDataTrend,
      props,
      { "leading-icon": () => h(VUsers), spark: () => h("svg", { "data-slot": "spark" }) },
    )
  })
})

describe("GroupAvatar", () => {
  const people = [
    { name: "Linh" },
    { name: "an", initials: "AP", color: "red" as const },
    { name: "Minh", src: "/m.jpg" },
    { name: "Quang" },
    { name: "Hà" },
    ...Array.from({ length: 10 }, (_, i) => ({ name: `P${i}` })),
  ]
  for (const count of [1, 2, 3, 4, 5, 15])
    for (const size of ["sm", "md", "lg"] as const)
      test(`${count} members, ${size}`, async () => {
        const props = { members: people.slice(0, count), alt: count === 2 ? "" : "Design team", size }
        await expectParity(<RGroupAvatar {...props} />, VGroupAvatar, props)
      })
})

describe("Metadata", () => {
  for (const orientation of ["horizontal", "vertical"] as const)
    test(orientation, async () => {
      await expectParity(
        <RM.Metadata orientation={orientation}>
          <RM.MetadataItem label="Owner" leadingIcon={<RUsers size={16} />}>Linh Tran</RM.MetadataItem>
          <RM.MetadataItem label="Notes" orientation="vertical">A long note.</RM.MetadataItem>
          <RM.MetadataItem label={<b>Status</b>}>Active</RM.MetadataItem>
        </RM.Metadata>,
        VM.Metadata,
        { orientation },
        {
          default: () => [
            h(VM.MetadataItem, { label: "Owner" }, { default: () => "Linh Tran", "leading-icon": () => h(VUsers, { size: 16 }) }),
            h(VM.MetadataItem, { label: "Notes", orientation: "vertical" }, () => "A long note."),
            h(VM.MetadataItem, null, { default: () => "Active", label: () => h("b", "Status") }),
          ],
        },
      )
    })
})

describe("CopyButton", () => {
  for (const variant of ["ghost", "secondary", "soft"] as const)
    for (const size of ["sm", "xl"] as const)
      for (const iconOnly of [true, false])
        test(`${variant}, ${size}${iconOnly ? "" : ", with label"}`, async () => {
          const props = { value: "npm i werewolf-ui", variant, size, iconOnly }
          await expectParity(<RCopyButton {...props} />, VCopyButton, props)
        })
  test("copies, says so, and goes back", async () => {
    vi.useFakeTimers()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })
    const wrapper = mount(VCopyButton, { props: { value: "abc", timeout: 500 } })
    await wrapper.get("button").trigger("click")
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith("abc")
    expect(wrapper.emitted("copy")).toEqual([["abc"]])
    expect(wrapper.get("button").attributes("aria-label")).toBe("Copied")
    expect(wrapper.get('[role="status"]').text()).toBe("Copied")
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(wrapper.get("button").attributes("aria-label")).toBe("Copy")
    vi.useRealTimers()
  })
})
