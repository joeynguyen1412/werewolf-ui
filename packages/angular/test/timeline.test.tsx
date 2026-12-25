import { IconCheck as RCheck } from "@tabler/icons-react"
import { describe, expect, test } from "vitest"

import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import { Timeline as RTimeline, TimelineItem as RItem } from "@/registry/werewolf/ui/timeline"
import { sameAsReact } from "./helpers/from-react"
const items = (lastProp: string) => `
  <TimelineItem status="success" title="Deployed" time="10:42" dateTime="2026-10-24T10:42" description="To production.">
    {#snippet icon()}<IconCheck />{/snippet}
  </TimelineItem>
  <TimelineItem title="Linh reviewed" current>
    {#snippet avatar()}<Avatar alt="" size="sm">LT</Avatar>{/snippet}
    <button type="button">Open</button>
  </TimelineItem>
  <TimelineItem status="danger" time="2 hours ago" ${lastProp} />`

describe("Timeline", () => {
  for (const orientation of ["vertical", "horizontal"] as const)
    for (const size of ["sm", "lg"] as const)
      test(`${orientation}, ${size}`, async () => {
        await sameAsReact(<RTimeline orientation={orientation} size={size} statusLabels={{ success: "xong" }}>
            <RItem status="success" icon={<RCheck />} title="Deployed" time="10:42" dateTime="2026-10-24T10:42" description="To production." />
            <RItem avatar={<RAvatar alt="" size="sm">LT</RAvatar>} title="Linh reviewed" current>
              <button type="button">Open</button>
            </RItem>
            <RItem status="danger" time="2 hours ago" />
          </RTimeline>)
      })
})
