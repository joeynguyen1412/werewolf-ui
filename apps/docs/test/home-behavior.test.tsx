import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { HomePage } from "@/components/home-page"
import { SameBehavior } from "@/components/home/same-behavior"
import story from "@/components/home/interaction-shots/story.json"
import { homeCopy } from "@/lib/docs/home"
import { ANGULAR_CHROMIUM, ANGULAR_SCENARIOS, WEB_SCENARIOS } from "@/lib/interaction-scenarios"

const render = (lang: "en" | "vi") => renderToStaticMarkup(<SameBehavior lang={lang} copy={homeCopy(lang).behavior} />)
const section = (lang: "en" | "vi") => {
  const html = renderToStaticMarkup(<HomePage lang={lang} tokenNames={new Set()} />)
  return html.slice(html.indexOf('aria-labelledby="same-behavior"')).split("</section>")[0]!
}
const text = (html: string) => html.replace(/<[^>]+>/g, "")

describe("same behavior block", () => {
  test.each(["en", "vi"] as const)("comes after Platforms, names the three components, the count and the page (%s)", (lang) => {
    const page = renderToStaticMarkup(<HomePage lang={lang} tokenNames={new Set()} />)
    expect(page.indexOf('aria-labelledby="same-behavior"')).toBeGreaterThan(page.indexOf('aria-labelledby="platforms"'))
    const html = section(lang)
    for (const word of ["NumberInput", "SortableList", "Combobox", "React", "Vue", "Svelte", String(WEB_SCENARIOS)])
      expect(text(html), word).toContain(word)
    // Angular plays part of the lists, in unit tests and in Chromium, so the block never names it without saying so.
    expect(ANGULAR_SCENARIOS).toBeLessThan(WEB_SCENARIOS)
    expect(ANGULAR_CHROMIUM.scenarios).toBeGreaterThan(0)
    expect(text(html).match(/Angular/g)).toHaveLength(1)
    expect(text(html)).toContain(lang === "en" ? "in part, Angular" : "một phần Angular")
    expect(html).toContain(`href="${lang === "vi" ? "/vi" : ""}/docs/interaction-testing"`)
  })

  test("says the same in both languages", () => {
    expect(text(section("en"))).toContain("Same keys. Same result.")
    expect(text(section("vi"))).toContain("Cùng thao tác, cùng kết quả.")
    expect(text(section("vi"))).toContain("Xem cách kiểm thử")
  })

  test("each framework has its own pictures of both steps, in dark and light, with a text alternative", () => {
    const html = render("en")
    const sources = [...html.matchAll(/<img[^>]*src="[^"]*\/([a-z-]+\.webp)"/g)].map((match) => match[1])
    const expected = ["react", "vue", "svelte"].flatMap((framework) =>
      ["typed", "picked"].flatMap((step) => ["dark", "light"].map((theme) => `${framework}-${step}-${theme}.webp`)),
    )
    expect(sources).toEqual(expected)
    for (const file of expected) expect(existsSync(path.resolve(__dirname, "../components/home/interaction-shots", file)), file).toBe(true)
    expect(html.match(/<img[^>]*loading="lazy"/g)).toHaveLength(12)
    for (const framework of ["React", "Vue", "Svelte"]) expect(html).toContain(`alt="${framework} Combobox after typing ${story.typed}`)
  })

  test("the pictured words are the ones the copy describes", () => {
    for (const lang of ["en", "vi"] as const) {
      const c = homeCopy(lang).behavior
      for (const city of story.listed) expect(c.alt.typed).toContain(city)
      expect(c.alt.picked).toContain(story.picked)
    }
  })

  test("it is still: nothing runs on the client and nothing animates, so reduced motion changes nothing", () => {
    const source = readFileSync(path.resolve(__dirname, "../components/home/same-behavior.tsx"), "utf8")
    expect(source).not.toMatch(/"use client"|setInterval|setTimeout|useEffect|animate-/)
  })
})
