import { describe, test } from "vitest"
import { h } from "vue"
import { IconCheck as RCheck } from "@tabler/icons-react"
import { IconCheck as VCheck } from "@tabler/icons-vue"

import { Timeline as RTimeline, TimelineItem as RItem } from "@/registry/werewolf/ui/timeline"
import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import { Timeline as VTimeline, TimelineItem as VItem } from "@/registry/werewolf/vue/ui/timeline"
import { Avatar as VAvatar } from "@/registry/werewolf/vue/ui/avatar"
import { expectParity } from "./helpers/parity"

describe("Timeline", () => {
  for (const orientation of ["vertical", "horizontal"] as const)
    for (const size of ["sm", "lg"] as const)
      test(`${orientation}, ${size}`, async () => {
        await expectParity(
          <RTimeline orientation={orientation} size={size} statusLabels={{ success: "xong" }}>
            <RItem status="success" icon={<RCheck />} title="Deployed" time="10:42" dateTime="2026-10-24T10:42" description="To production." />
            <RItem avatar={<RAvatar alt="" size="sm">LT</RAvatar>} title="Linh reviewed" current>
              <button type="button">Open</button>
            </RItem>
            <RItem status="danger" time="2 hours ago" />
          </RTimeline>,
          VTimeline,
          { orientation, size, statusLabels: { success: "xong" } },
          {
            default: () => [
              h(VItem, { status: "success", title: "Deployed", time: "10:42", dateTime: "2026-10-24T10:42", description: "To production." }, { icon: () => h(VCheck) }),
              h(VItem, { title: "Linh reviewed", current: true }, { avatar: () => h(VAvatar, { alt: "", size: "sm" }, () => "LT"), default: () => h("button", { type: "button" }, "Open") }),
              h(VItem, { status: "danger", time: "2 hours ago" }),
            ],
          },
        )
      })
})
