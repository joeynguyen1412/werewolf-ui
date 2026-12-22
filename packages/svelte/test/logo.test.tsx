import { describe, expect, test } from "vitest"

import { Logo as ReactLogo } from "@/registry/werewolf/ui/logo"
import { expectParity, sv, svelteHtml, ui } from "./helpers/parity"

const logo = sv(ui("logo", "Logo"), "<Logo {...p} />", "let p = $props()")

describe("Logo", () => {
  test.each(["sm", "md", "lg", "xl"] as const)("the werewolf mark at size %s matches React", async (size) => {
    await expectParity(<ReactLogo size={size} />, logo, { props: { size } })
  })

  test.each([
    ["a brand in its color", { name: "claude" }],
    ["a black brand", { name: "github" }],
    ["a brand in the icon color", { name: "claude", colored: false }],
    ["a full-color brand", { name: "google" }],
    ["a full-color brand drawn as an outline", { name: "google", colored: false }],
    ["a named mark", { name: "vuedotjs", label: "Vue" }],
    ["a flag", { country: "vn", size: "lg" }],
    ["a named flag", { country: "us", label: "United States" }],
    ["a class", { name: "react", class: "opacity-80" }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    await expectParity(<ReactLogo {...(rest as object)} className={className as string | undefined} />, logo, { props })
  })

  test("the brand color, the full-color mark and the flag are drawn like React", async () => {
    expect(await svelteHtml(logo, { name: "claude" })).toMatch(/style="color: (?:#D97757|rgb\(217, 119, 87\));?"/i)
    expect(await svelteHtml(logo, { name: "google" })).toContain("<path")
    expect(await svelteHtml(logo, { country: "vn" })).toContain('viewBox="0 0 640 480"')
  })

  test("two copies of a full-color mark never share an id", async () => {
    const html = await svelteHtml(sv(ui("logo", "Logo"), `<div><Logo name="instagram" /><Logo name="instagram" /></div>`))
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])
    expect(ids.length).toBeGreaterThan(1)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
