import { describe, expect, test, vi } from "vitest"
import { flushSync } from "svelte"
import { IconUsers as RUsers } from "@tabler/icons-react"

import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import { CopyButton as RCopyButton } from "@/registry/werewolf/ui/copy-button"
import { DataTrend as RDataTrend } from "@/registry/werewolf/ui/data-trend"
import { GroupAvatar as RGroupAvatar } from "@/registry/werewolf/ui/group-avatar"
import * as RM from "@/registry/werewolf/ui/metadata"
import { Token as RToken } from "@/registry/werewolf/ui/token"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const users = `import IconUsers from "@tabler/icons-svelte-runes/icons/users"`
// A component that takes the test's props as they are.
const spread = (name: string, file: string, markup = `<${name} {...p} />`) => sv(ui(file, name), markup, "let p = $props()")

describe("DataTrend", () => {
  for (const trend of ["up", "down", "flat"] as const)
    for (const size of ["sm", "md", "lg"] as const)
      test(`${trend}, ${size}`, async () => {
        const props = { label: "Active users", value: "12,480", trend, change: "4.2%", comparison: "vs last week", size }
        await expectParity(<RDataTrend {...props} />, spread("DataTrend", "data-trend"), { props })
      })
  test("with an icon, a spark and labels in another language", async () => {
    const props = { label: "Doanh thu", value: 98, trend: "up" as const, change: 3, trendLabels: { up: "Tăng" } }
    await expectParity(
      <RDataTrend {...props} leadingIcon={<RUsers />} spark={<svg data-slot="spark" />} />,
      sv([ui("data-trend", "DataTrend"), users], `<DataTrend {...p}>{#snippet leadingIcon()}<IconUsers />{/snippet}{#snippet spark()}<svg data-slot="spark"></svg>{/snippet}</DataTrend>`, "let p = $props()"),
      { props },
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
        await expectParity(<RGroupAvatar {...props} />, spread("GroupAvatar", "group-avatar"), { props })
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
        sv(
          [ui("metadata", "Metadata", "MetadataItem"), users],
          `<Metadata orientation="${orientation}">
  <MetadataItem label="Owner">{#snippet leadingIcon()}<IconUsers size={16} />{/snippet}Linh Tran</MetadataItem>
  <MetadataItem label="Notes" orientation="vertical">A long note.</MetadataItem>
  <MetadataItem>{#snippet label()}<b>Status</b>{/snippet}Active</MetadataItem>
</Metadata>`,
        ),
      )
    })
})

describe("CopyButton", () => {
  for (const variant of ["ghost", "secondary", "soft"] as const)
    for (const size of ["sm", "xl"] as const)
      for (const iconOnly of [true, false])
        test(`${variant}, ${size}${iconOnly ? "" : ", with label"}`, async () => {
          const props = { value: "npm i werewolf-ui", variant, size, iconOnly }
          await expectParity(<RCopyButton {...props} />, spread("CopyButton", "copy-button"), { props })
        })
  test("copies, says so, and goes back", async () => {
    vi.useFakeTimers()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })
    const copies: string[] = []
    const { host, destroy } = await mountSvelte(spread("CopyButton", "copy-button"), { value: "abc", timeout: 500, onCopy: (value: string) => copies.push(value) })
    const button = host.querySelector("button")!
    button.click()
    await vi.runAllTicks()
    await Promise.resolve()
    await Promise.resolve()
    flushSync()
    expect(writeText).toHaveBeenCalledWith("abc")
    expect(copies).toEqual(["abc"])
    expect(button.getAttribute("aria-label")).toBe("Copied")
    expect(host.querySelector('[role="status"]')!.textContent).toBe("Copied")
    vi.advanceTimersByTime(500)
    flushSync()
    expect(button.getAttribute("aria-label")).toBe("Copy")
    vi.useRealTimers()
    destroy()
  })
})

describe("Token", () => {
  for (const color of ["pink", "blue", "gray"] as const)
    for (const disabled of [false, true])
      test(`${color}${disabled ? ", disabled" : ""}, removable`, async () => {
        await expectParity(
          <RToken color={color} disabled={disabled} swatch="var(--color-blue-500)" onRemove={() => {}} removeLabel="Remove spacing-md">spacing-md</RToken>,
          sv(ui("token", "Token"), `<Token color="${color}" disabled={${disabled}} swatch="var(--color-blue-500)" onRemove={() => {}} removeLabel="Remove spacing-md">spacing-md</Token>`),
        )
      })
  test("with an avatar", async () => {
    await expectParity(
      <RToken avatar={<RAvatar variant="solid" color="blue" alt="">A</RAvatar>}>Anh</RToken>,
      sv([ui("token", "Token"), ui("avatar", "Avatar")], `<Token>{#snippet avatar()}<Avatar variant="solid" color="blue" alt="">A</Avatar>{/snippet}Anh</Token>`),
    )
  })
  test("the remove button calls onRemove", async () => {
    let removed = 0
    const { host, destroy } = await mountSvelte(sv(ui("token", "Token"), `<Token removeLabel="Remove a" {onRemove}>a</Token>`, "let { onRemove } = $props()"), { onRemove: () => removed++ })
    host.querySelector<HTMLButtonElement>('[data-slot="token-remove"]')!.click()
    expect(removed).toBe(1)
    destroy()
  })
})
