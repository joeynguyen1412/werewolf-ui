import { defineComponent, h } from "vue"
import { describe, expect, test } from "vitest"

import { Logo as ReactLogo } from "@/registry/werewolf/ui/logo"
import { Logo } from "@/registry/werewolf/vue/ui/logo"
import { expectParity, vueHtml } from "./helpers/parity"

describe("Logo", () => {
  test.each(["sm", "md", "lg", "xl"] as const)("the werewolf mark at size %s matches React", async (size) => {
    await expectParity(<ReactLogo size={size} />, Logo, { size })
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
    await expectParity(<ReactLogo {...(rest as object)} className={className as string | undefined} />, Logo, props)
  })

  test("the brand color, the full-color mark and the flag are drawn like React", async () => {
    expect(await vueHtml(Logo, { name: "claude" })).toContain('style="color:#D97757;"')
    expect(await vueHtml(Logo, { name: "google" })).toContain("<path")
    expect(await vueHtml(Logo, { country: "vn" })).toContain('viewBox="0 0 640 480"')
  })

  test("two copies of a full-color mark never share an id", async () => {
    const Two = defineComponent({ render: () => h("div", [h(Logo, { name: "instagram" }), h(Logo, { name: "instagram" })]) })
    const ids = [...(await vueHtml(Two)).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])
    expect(ids.length).toBeGreaterThan(1)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
