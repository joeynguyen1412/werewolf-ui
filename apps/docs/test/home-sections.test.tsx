import { readFileSync } from "node:fs"
import path from "node:path"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { AgentLoop, Session } from "@/components/home/agent-loop"
import { Bridge } from "@/components/home/bridge"
import { ComponentWall } from "@/components/home/component-wall"
import { TitleText } from "@/components/home/title-text"
import { SeedPlayground } from "@/components/home/seed-playground"
import { contrastRatio, grade } from "@/components/home/seed-data"
import { getDictionary } from "@/lib/dictionaries"
import { homeCopy } from "@/lib/docs/home"
import { FRAMEWORKS } from "@/lib/frameworks"
import { SPECS } from "@/lib/specs"

const button = {
  variants: SPECS.button.props.variant!.values!,
  sizes: SPECS.button.props.size!.values!,
}

describe("section titles", () => {
  const parts = (title: string) =>
    [...renderToStaticMarkup(<TitleText>{title}</TitleText>).matchAll(/<span class="inline-block">([^<]*)<\/span>/g)].map((m) => m[1])

  test("a title that wraps breaks between its sentences, or after the comma of a single sentence", () => {
    expect(parts("One spec. Web, iOS and Android.")).toEqual(["One spec.", "Web, iOS and Android."])
    expect(parts("Whole screens, ready to ship")).toEqual(["Whole screens,", "ready to ship"])
    expect(renderToStaticMarkup(<TitleText>What your agent does differently</TitleText>)).toBe("What your agent does differently")
  })

  test("the text reads the same as the copy", () => {
    const title = homeCopy("vi").agentBridge.title
    expect(renderToStaticMarkup(<TitleText>{title}</TitleText>).replace(/<[^>]+>/g, "")).toBe(title)
  })
})

describe("bridge", () => {
  test("the statement is one h2 whose words are all lit on the server, with ten mini screens", () => {
    const c = homeCopy("en")
    const html = renderToStaticMarkup(<Bridge copy={c.bridge} />)
    expect(html).toMatch(/<h2 id="bridge"/)
    expect(html.replace(/<[^>]+>/g, "")).toContain("Screen")
    expect(html.slice(html.indexOf('data-slot="bridge-screens"')).match(/data-lit=""/g)).toHaveLength(10)
    expect(html).toContain('data-slot="bridge-screens"')
    expect(html).not.toMatch(/#[0-9a-f]{6}\b|dark:/i)
    expect(html).not.toMatch(/rounded-(container|inner|element|item|page)\b/)
    const screens = html.slice(html.indexOf('data-slot="bridge-screens"'))
    expect(screens).toContain("rounded-[10px]")
    expect(screens).toContain("aspect-3/2")
    expect(screens).toContain('data-slot="bridge-title" class="h-full w-[46%] rounded-full bg-background-inverse"')
    expect(screens).toContain('data-slot="bridge-action" class="h-full w-[24%] rounded-[3px] bg-accent"')
    expect(screens).toContain("gap-[8%]")
  })
})

describe("agent loop", () => {
  const render = (lang: "en" | "vi") => {
    const c = homeCopy(lang)
    return renderToStaticMarkup(
      <AgentLoop copy={c.loop} inside={c.inside} button={button} count={Object.keys(SPECS).length} />,
    )
  }

  test("four steps as real buttons, the first current, beside one session panel", () => {
    const html = render("en")
    expect(html).toMatch(/<h2 id="loop"/)
    const steps = [...html.matchAll(/<button[^>]*aria-controls="[^"]*"[^>]*>/g)]
    expect(steps).toHaveLength(4)
    expect(html.match(/aria-current="step"/g)).toHaveLength(1)
    expect(html).toContain('data-slot="loop-panel"')
  })

  test("the MCP step lists every variant and size of the Button spec", () => {
    const c = homeCopy("en")
    const html = renderToStaticMarkup(
      <Session step={1} copy={c.loop.session} inside={c.inside} button={button} count={77} />,
    )
    for (const value of [...button.variants, ...button.sizes]) expect(html, value).toContain(`>${value}<`)
    expect(html).toContain("77")
  })
})

describe("seed", () => {
  test("controls, the live command and the contrast readout are drawn from the first render", () => {
    const c = homeCopy("en")
    const html = renderToStaticMarkup(<SeedPlayground dict={getDictionary("en")} copy={c.seed} dashboard={c.dashboard} />)
    expect(html).toContain('data-slot="seed-command"')
    expect(html).toContain("npx werewolf-ui theme")
    expect(html).toContain('data-slot="seed-contrast"')
    expect(html).toContain('data-slot="seed-radius"')
  })

  test("the sample screen is as tall as the controls: deployments header, quota, controls, webhook form and recent checks", () => {
    const c = homeCopy("en")
    const html = renderToStaticMarkup(<SeedPlayground dict={getDictionary("en")} copy={c.seed} dashboard={c.dashboard} />)
    const demo = html.slice(html.indexOf('data-slot="seed-demo"'))
    expect(demo).toContain(c.seed.demo.title)
    expect(demo).toContain(c.seed.demo.webhookLabel)
    expect(demo).toContain(c.seed.demo.checksTitle)
    for (const item of c.seed.demo.checks) expect(demo).toContain(item.name)
    expect(html).toMatch(/data-slot="seed"[^>]*class="[^"]*items-stretch/)
  })

  test("contrast ratios follow WCAG: black on white is 21 and the grades step down", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0)
    expect(grade(7.5)).not.toBe(grade(2))
  })
})

describe("component wall", () => {
  const render = (lang: "en" | "vi") =>
    renderToStaticMarkup(
      <ComponentWall lang={lang} copy={homeCopy(lang).wall} count={77} nativeCount={61} browse={homeCopy(lang).secondary} command="npx werewolf-ui add button" />,
    )

  test("three rows of real components, hidden from assistive tech, with a real link to the library", () => {
    const html = render("en")
    expect(html.replace(/<[^>]+>/g, "")).toContain("77 components. One command each.")
    expect(html.match(/data-row="\d"/g)).toHaveLength(3)
    expect(html).toMatch(/data-slot="wall-rows" aria-hidden="true"/)
    expect(html).toMatch(/<a[^>]*href="\/components"[^>]*>Browse components<\/a>/)
    expect(html).toContain("motion-safe:animate-wall-left")
    expect(html).toContain("motion-safe:animate-wall-right")
    expect(html).toContain('data-slot="button"')
    expect(html).toContain('data-below-fold=""')
    expect(html).toContain('data-pause-offscreen=""')
    // Two copies of 16 unique tiles, so the track can loop at -50% without a seam.
    expect(html.match(/data-slot="wall-tile"/g)).toHaveLength(32)
    expect(html).not.toContain("hover:shadow-med")
    expect(render("vi")).toContain('href="/vi/components"')
  })

  test("every supported framework by name with its own mark, the native ones with how many components they cover", () => {
    for (const lang of ["en", "vi"] as const) {
      const html = render(lang)
      const group = (id: string) => html.slice(html.indexOf(`<ul aria-labelledby="${id}"`)).split("</ul>")[0]!
      const shown = (id: string) =>
        [...group(id).matchAll(/data-framework="([^"]+)".*?data-name="([^"]+)".*?<\/span>([^<]+)<\/li>/g)].map((m) => m.slice(1))
      const expected = (native: boolean) =>
        FRAMEWORKS.filter((f) => (f.platform !== "web") === native).map((f) => [f.id, f.logo, f.name])
      expect(shown("wall-web")).toEqual(expected(false))
      expect(shown("wall-native")).toEqual(expected(true))
      expect(html).toMatch(/<p id="wall-native"[^>]*>[^<]*\b61 component/)
    }
  })

  test("the preview is inert, so nothing in it can take focus", () => {
    expect(render("en")).toMatch(/<div inert=""[^>]*>/)
  })

  test("the wall loop slides by half, matching the two tile copies", () => {
    const css = readFileSync(path.resolve(__dirname, "../app/globals.css"), "utf8")
    expect(css).toContain("translate: -50% 0;")
    expect(css).not.toContain("-33.3333%")
  })
})
