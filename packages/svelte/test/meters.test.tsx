import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { Progress as ReactProgress } from "@/registry/werewolf/ui/progress"
import { Skeleton as ReactSkeleton, SkeletonGroup as ReactSkeletonGroup } from "@/registry/werewolf/ui/skeleton"
import { Tooltip as ReactTooltip } from "@/registry/werewolf/ui/tooltip"
import { dom, expectClientParity, expectParity, mountSvelte, sv, ui } from "./helpers/parity"

describe("Skeleton", () => {
  const imp = ui("skeleton", "Skeleton", "SkeletonGroup")
  for (const shape of ["text", "circular", "rectangular", "control"] as const)
    for (const size of ["sm", "md", "lg", "xl"] as const)
      test(`${shape} ${size}`, async () => {
        await expectParity(<ReactSkeleton shape={shape} size={size} />, sv(imp, `<Skeleton shape="${shape}" size="${size}" />`))
      })
  test("three lines with a width", async () => {
    const { svelte } = await expectParity(<ReactSkeleton lines={3} width={200} height={12} />, sv(imp, `<Skeleton lines={3} width={200} height={12} />`))
    expect(svelte).toContain("width: 200px")
  })
  test("group", async () => {
    await expectParity(<ReactSkeletonGroup label="Loading posts"><ReactSkeleton /></ReactSkeletonGroup>, sv(imp, `<SkeletonGroup label="Loading posts"><Skeleton /></SkeletonGroup>`))
  })
  test("useSkeletonDelay waits, then holds", async () => {
    const { host, destroy } = await mountSvelte(
      sv(
        ui("skeleton", "useSkeletonDelay"),
        `<button onclick={() => (loading = false)}>Done</button><output>{shown.current}</output>`,
        `let loading = $state(true)\nconst shown = useSkeletonDelay(() => loading, { delay: 10, minDuration: 40 })`,
      ),
    )
    const out = () => host.querySelector("output")!.textContent
    expect(out()).toBe("false")
    await new Promise((r) => setTimeout(r, 20))
    flushSync()
    expect(out()).toBe("true")
    host.querySelector("button")!.click()
    flushSync()
    expect(out()).toBe("true")
    await new Promise((r) => setTimeout(r, 60))
    flushSync()
    expect(out()).toBe("false")
    destroy()
  })
})

describe("Progress", () => {
  const imp = ui("progress", "Progress")
  const values = [undefined, 0, 3, 40, 97, 100, 140] as const
  for (const variant of ["bar", "circle", "semicircle"] as const)
    for (const size of ["sm", "md"] as const)
      for (const value of values)
        test(`${variant} ${size} ${value}`, async () => {
          await expectParity(
            <ReactProgress variant={variant} size={size} value={value} aria-label="Upload" showValue />,
            sv(imp, `<Progress variant="${variant}" size="${size}" value={${value}} aria-label="Upload" showValue />`),
          )
        })
  test("with a label and the value in the header", async () => {
    await expectParity(<ReactProgress label="Uploading" value={30} showValue className="w-64" />, sv(imp, `<Progress label="Uploading" value={30} showValue class="w-64" />`))
  })
  test("circle with a label", async () => {
    await expectParity(<ReactProgress variant="circle" label="Sync" value={60} />, sv(imp, `<Progress variant="circle" label="Sync" value={60} />`))
  })
  test("ring geometry matches React", async () => {
    const { svelte, react } = await expectParity(
      <ReactProgress variant="semicircle" value={40} aria-label="x" />,
      sv(imp, `<Progress variant="semicircle" value={40} aria-label="x" />`),
    )
    const strokes = (html: string) =>
      [...dom(html).querySelectorAll("path,circle")].map((e) => [e.getAttribute("d"), e.getAttribute("stroke-dasharray"), e.getAttribute("stroke-dashoffset"), e.getAttribute("stroke-linecap"), e.getAttribute("pathLength") ?? e.getAttribute("pathlength")])
    expect(strokes(svelte)).toEqual(strokes(react))
  })
})

describe("Tooltip", () => {
  test("an open tooltip draws the same content", async () => {
    await expectClientParity(
      <ReactTooltip content="Copy link" defaultOpen>
        <button>Copy</button>
      </ReactTooltip>,
      sv(ui("tooltip", "Tooltip"), `<Tooltip content="Copy link" defaultOpen>{#snippet child({ props })}<button {...props}>Copy</button>{/snippet}</Tooltip>`),
      { ignore: /^(?:data-side|data-align|style|tabindex)$/ },
    )
  })
})
