import { describe, expect, test } from "vitest"
import { h, nextTick, ref } from "vue"
import { mount } from "@vue/test-utils"

import { Link as ReactLink } from "@/registry/werewolf/ui/link"
import { Progress as ReactProgress } from "@/registry/werewolf/ui/progress"
import { Skeleton as ReactSkeleton, SkeletonGroup as ReactSkeletonGroup } from "@/registry/werewolf/ui/skeleton"
import { Link } from "@/registry/werewolf/vue/ui/link"
import { Progress } from "@/registry/werewolf/vue/ui/progress"
import { Skeleton, SkeletonGroup, useSkeletonDelay } from "@/registry/werewolf/vue/ui/skeleton"
import { dom, expectParity } from "./helpers/parity"

describe("Link", () => {
  test.each([
    [{ href: "/docs" }, { href: "/docs" }],
    [{ href: "/docs", variant: "subtle" }, { href: "/docs", variant: "subtle" }],
    [{ href: "https://x.dev", external: true, target: "_blank" }, { href: "https://x.dev", external: true, target: "_blank" }],
    [{ href: "/a", target: "_blank", rel: "author" }, { href: "/a", target: "_blank", rel: "author" }],
  ] as const)("%o", async (reactProps, vueProps) => {
    const { vue, react } = await expectParity(<ReactLink {...(reactProps as object)}>Docs</ReactLink>, Link, vueProps, { default: () => "Docs" })
    const link = (html: string) => dom(html).querySelector("a")!
    expect(link(vue).getAttribute("rel")).toBe(link(react).getAttribute("rel"))
    expect(link(vue).getAttribute("href")).toBe(link(react).getAttribute("href"))
  })
  test("asChild styles the child element", async () => {
    await expectParity(
      <ReactLink asChild><a href="/x">X</a></ReactLink>,
      Link,
      { asChild: true },
      { default: () => h("a", { href: "/x" }, "X") },
    )
  })
})

describe("Skeleton", () => {
  for (const shape of ["text", "circular", "rectangular", "control"] as const)
    for (const size of ["sm", "md", "lg", "xl"] as const)
      test(`${shape} ${size}`, async () => {
        await expectParity(<ReactSkeleton shape={shape} size={size} />, Skeleton, { shape, size })
      })
  test("three lines with a width", async () => {
    const { vue } = await expectParity(<ReactSkeleton lines={3} width={200} height={12} />, Skeleton, { lines: 3, width: 200, height: 12 })
    expect(vue).toContain("width:200px")
  })
  test("group", async () => {
    await expectParity(<ReactSkeletonGroup label="Loading posts"><ReactSkeleton /></ReactSkeletonGroup>, SkeletonGroup, { label: "Loading posts" }, { default: () => h(Skeleton) })
  })
  test("useSkeletonDelay waits, then holds", async () => {
    const loading = ref(true)
    let shown!: ReturnType<typeof useSkeletonDelay>
    mount({ setup: () => ((shown = useSkeletonDelay(loading, { delay: 10, minDuration: 40 })), () => null) })
    expect(shown.value).toBe(false)
    await new Promise((r) => setTimeout(r, 20))
    expect(shown.value).toBe(true)
    loading.value = false
    await nextTick()
    expect(shown.value).toBe(true)
    await new Promise((r) => setTimeout(r, 60))
    expect(shown.value).toBe(false)
  })
})

describe("Progress", () => {
  const values = [undefined, 0, 3, 40, 97, 100, 140] as const
  for (const variant of ["bar", "circle", "semicircle"] as const)
    for (const size of ["sm", "md"] as const)
      for (const value of values)
        test(`${variant} ${size} ${value}`, async () => {
          await expectParity(
            <ReactProgress variant={variant} size={size} value={value} aria-label="Upload" showValue />,
            Progress,
            { variant, size, value, "aria-label": "Upload", showValue: true },
          )
        })
  test("with a label and the value in the header", async () => {
    await expectParity(<ReactProgress label="Uploading" value={30} showValue className="w-64" />, Progress, { label: "Uploading", value: 30, showValue: true, class: "w-64" })
  })
  test("circle with a label", async () => {
    await expectParity(<ReactProgress variant="circle" label="Sync" value={60} />, Progress, { variant: "circle", label: "Sync", value: 60 })
  })
  test("ring geometry matches React", async () => {
    const { vue, react } = await expectParity(<ReactProgress variant="semicircle" value={40} aria-label="x" />, Progress, { variant: "semicircle", value: 40, "aria-label": "x" })
    const strokes = (html: string) => [...dom(html).querySelectorAll("path,circle")].map((e) => [e.getAttribute("d"), e.getAttribute("stroke-dasharray"), e.getAttribute("stroke-dashoffset"), e.getAttribute("stroke-linecap"), e.getAttribute("pathLength")])
    expect(strokes(vue)).toEqual(strokes(react))
  })
})
