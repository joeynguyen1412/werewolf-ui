import { IconCheck as RCheck } from "@tabler/icons-react"
import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import { Timeline as RTimeline, TimelineItem as RItem } from "@/registry/werewolf/ui/timeline"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const imports = [ui("timeline", "Timeline", "TimelineItem"), ui("avatar", "Avatar"), `import IconCheck from "@tabler/icons-svelte-runes/icons/check"`]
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
        await expectParity(
          <RTimeline orientation={orientation} size={size} statusLabels={{ success: "xong" }}>
            <RItem status="success" icon={<RCheck />} title="Deployed" time="10:42" dateTime="2026-10-24T10:42" description="To production." />
            <RItem avatar={<RAvatar alt="" size="sm">LT</RAvatar>} title="Linh reviewed" current>
              <button type="button">Open</button>
            </RItem>
            <RItem status="danger" time="2 hours ago" />
          </RTimeline>,
          sv(imports, `<Timeline {...p}>${items("last")}</Timeline>`, "let p = $props()"),
          { props: { orientation, size, statusLabels: { success: "xong" } } },
        )
      })

  test("once on the page the last item draws no line, and a new last item takes over", async () => {
    const { host, destroy } = await mountSvelte(
      sv(imports, `<Timeline>${items("")}{#if more}<TimelineItem title="Merged" />{/if}</Timeline><button id="more" onclick={() => (more = true)}>more</button>`, "let more = $state(false)"),
    )
    flushSync()
    const lastFlags = () => [...host.querySelectorAll('[data-slot="timeline-item"]')].map((item) => item.hasAttribute("data-last"))
    expect(lastFlags()).toEqual([false, false, true])
    expect(host.querySelectorAll('[data-slot="timeline-connector"]').length).toBe(2)
    host.querySelector<HTMLButtonElement>("#more")!.click()
    flushSync()
    expect(lastFlags()).toEqual([false, false, false, true])
    expect(host.querySelectorAll('[data-slot="timeline-connector"]').length).toBe(3)
    destroy()
  })
})
