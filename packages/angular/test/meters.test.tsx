import { Component, signal } from "@angular/core"
import { TestBed } from "@angular/core/testing"
import { describe, expect, test } from "vitest"

import { Progress } from "@/registry/werewolf/ui/progress"
import { Skeleton, SkeletonGroup } from "@/registry/werewolf/ui/skeleton"
import { Tooltip } from "@/registry/werewolf/ui/tooltip"
import { useSkeletonDelay } from "@/registry/werewolf/angular/ui/skeleton"
import { Tooltip as NgTooltip } from "@/registry/werewolf/angular/ui/tooltip"
import { $, show, wait } from "./helpers/act"
import { sameAsReact, sameOnPage } from "./helpers/from-react"
import { dom } from "./helpers/parity"

describe("Skeleton", () => {
  for (const shape of ["text", "circular", "rectangular", "control"] as const)
    for (const size of ["sm", "md", "lg", "xl"] as const)
      test(`${shape} ${size}`, async () => {
        await sameAsReact(<Skeleton shape={shape} size={size} />)
      })
  test("three lines with a width, and a group", async () => {
    const { angular } = await sameAsReact(<Skeleton lines={3} width={200} height={12} />)
    expect(angular).toContain("width: 200px")
    await sameAsReact(<SkeletonGroup label="Loading posts"><Skeleton /></SkeletonGroup>)
  })
  test("useSkeletonDelay waits, then holds", async () => {
    const loading = signal(true)
    class Host {
      readonly shown = useSkeletonDelay(loading, { delay: 10, minDuration: 40 })
    }
    const fixture = TestBed.createComponent(Component({ selector: "test-delay", template: "{{ shown() }}" })(Host) as typeof Host)
    const shown = () => {
      fixture.detectChanges()
      return fixture.nativeElement.textContent
    }
    expect(shown()).toBe("false")
    await wait(20)
    expect(shown()).toBe("true")
    loading.set(false)
    expect(shown()).toBe("true")
    await wait(60)
    expect(shown()).toBe("false")
  })
})

describe("Progress", () => {
  for (const variant of ["bar", "circle", "semicircle"] as const)
    for (const size of ["sm", "md"] as const)
      for (const value of [undefined, 0, 3, 40, 97, 100, 140])
        test(`${variant} ${size} ${value}`, async () => {
          await sameAsReact(<Progress variant={variant} size={size} value={value} aria-label="Upload" showValue />)
        })
  test("with a label and the value in the header, and a circle with a label", async () => {
    await sameAsReact(<Progress label="Uploading" value={30} showValue className="w-64" />)
    await sameAsReact(<Progress variant="circle" label="Sync" value={60} />)
  })
  test("ring geometry matches React", async () => {
    const { angular, react } = await sameAsReact(<Progress variant="semicircle" value={40} aria-label="x" />)
    const strokes = (html: string) => [...dom(html).querySelectorAll("path, circle")].map((e) => ["d", "stroke-dasharray", "stroke-dashoffset", "stroke-linecap", "pathLength"].map((name) => e.getAttribute(name)))
    expect(strokes(angular)).toEqual(strokes(react))
  })
})

describe("Tooltip", () => {
  test("an open tooltip draws the same content", async () => {
    await sameOnPage(<Tooltip content="Copy link" defaultOpen><button>Copy</button></Tooltip>, { ignore: /^(?:data-side|data-align|style|tabindex)$/ })
  })
  test("opens on focus, describes its trigger, and Escape closes it", async () => {
    const { host, draw, destroy } = show([NgTooltip], '<button wwTooltip="Copy link">Copy</button>')
    const trigger = $(host, "button")
    trigger.focus()
    trigger.dispatchEvent(new FocusEvent("focus"))
    draw()
    await wait(20)
    const hint = document.getElementById(trigger.getAttribute("aria-describedby")!)!
    expect(hint.textContent).toContain("Copy link")
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    draw()
    await wait(20)
    expect(trigger.hasAttribute("aria-describedby")).toBe(false)
    destroy()
    expect(document.querySelector('[data-slot="tooltip-content"]')).toBeNull()
  })
})
