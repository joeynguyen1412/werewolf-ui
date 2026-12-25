import { describe, expect, test, vi } from "vitest"
import { IconUsers as RUsers } from "@tabler/icons-react"

import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import { CopyButton as RCopyButton } from "@/registry/werewolf/ui/copy-button"
import { DataTrend as RDataTrend } from "@/registry/werewolf/ui/data-trend"
import { GroupAvatar as RGroupAvatar } from "@/registry/werewolf/ui/group-avatar"
import * as RM from "@/registry/werewolf/ui/metadata"
import { Token as RToken } from "@/registry/werewolf/ui/token"
import { sameAsReact } from "./helpers/from-react"

describe("DataTrend", () => {
  for (const trend of ["up", "down", "flat"] as const)
    for (const size of ["sm", "md", "lg"] as const)
      test(`${trend}, ${size}`, async () => {
        const props = { label: "Active users", value: "12,480", trend, change: "4.2%", comparison: "vs last week", size }
        await sameAsReact(<RDataTrend {...props} />)
      })
  test("with an icon, a spark and labels in another language", async () => {
    const props = { label: "Doanh thu", value: 98, trend: "up" as const, change: 3, trendLabels: { up: "Tăng" } }
    await sameAsReact(<RDataTrend {...props} leadingIcon={<RUsers />} spark={<svg data-slot="spark" />} />)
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
        await sameAsReact(<RGroupAvatar {...props} />)
      })
})

describe("Metadata", () => {
  for (const orientation of ["horizontal", "vertical"] as const)
    test(orientation, async () => {
      await sameAsReact(<RM.Metadata orientation={orientation}>
          <RM.MetadataItem label="Owner" leadingIcon={<RUsers size={16} />}>Linh Tran</RM.MetadataItem>
          <RM.MetadataItem label="Notes" orientation="vertical">A long note.</RM.MetadataItem>
          <RM.MetadataItem label={<b>Status</b>}>Active</RM.MetadataItem>
        </RM.Metadata>)
    })
})

describe("CopyButton", () => {
  for (const variant of ["ghost", "secondary", "soft"] as const)
    for (const size of ["sm", "xl"] as const)
      for (const iconOnly of [true, false])
        test(`${variant}, ${size}${iconOnly ? "" : ", with label"}`, async () => {
          const props = { value: "npm i werewolf-ui", variant, size, iconOnly }
          await sameAsReact(<RCopyButton {...props} />)
        })
})

describe("Token", () => {
  for (const color of ["pink", "blue", "gray"] as const)
    for (const disabled of [false, true])
      test(`${color}${disabled ? ", disabled" : ""}, removable`, async () => {
        await sameAsReact(<RToken color={color} disabled={disabled} swatch="var(--color-blue-500)" onRemove={() => {}} removeLabel="Remove spacing-md">spacing-md</RToken>)
      })
  test("with an avatar", async () => {
    await sameAsReact(<RToken avatar={<RAvatar variant="solid" color="blue" alt="">A</RAvatar>}>Anh</RToken>)
  })
})
