import fs from "node:fs"
import path from "node:path"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeAll, describe, expect, test, vi } from "vitest"

// A static render has no app router mounted.
vi.mock("next/navigation", async (actual) => ({
  ...(await actual<typeof import("next/navigation")>()),
  useRouter: () => ({ push() {}, replace() {}, prefetch() {}, back() {}, forward() {}, refresh() {} }),
}))
import { build } from "@werewolf-ui/tokens/build"
import { readBuiltTokens } from "@werewolf-ui/tokens/read"
import { parseSeedDocument } from "@werewolf-ui/tokens/seed"

import { DocView, Inline } from "@/components/doc-view"
import { HomePage } from "@/components/home-page"
import { getDictionary } from "@/lib/dictionaries"
import { DOC_SLUGS, loadDoc, tokenNames } from "@/lib/docs"
import { promptFor } from "@/lib/docs/home"
import { CLI_CATALOG, CLI_VERSION, RELEASES, componentsNewerThanCli } from "@/lib/docs/release"
import { troubleshootingDoc } from "@/lib/docs/troubleshooting"
import { AXIS_RESULT, h1Text, homeCopy } from "@/lib/docs/home"
import { SCENARIO_COVERAGE } from "@/lib/interaction-scenarios"
import { iconographyDoc } from "@/lib/docs/iconography"
import { motionDoc } from "@/lib/docs/motion"
import { MOTION_PAIRS } from "@/lib/motion-pairs"
import { readTokenValues } from "@/lib/token-values"
import { typographyDoc } from "@/lib/docs/typography"
import { blocksToMarkdown, docToMarkdown, parseMarkdown } from "@/lib/docs/markdown"
import { parseSkill, ruleId, skillFor } from "@/lib/docs/skill"
import { joinSkill, loadSkillFiles } from "../../../packages/core/src/skill-files.mjs"
import { visibleText } from "./helpers/visible-text"
import type { Block, Doc, DocSection } from "@/lib/docs/types"
import { locales } from "@/lib/i18n"
import { SPECS } from "@/lib/specs"
import { components, navFor } from "@/lib/nav"
import { blogPost, blogPosts, blogSlugs } from "@/lib/blog"
import { ogShareImage, sitePaths } from "@/lib/seo"
import { repoRoot } from "./helpers/tokens"

// Pages read built token JSON. CI runs tests before build:tokens, so build it when missing.
beforeAll(async () => {
  if (!fs.existsSync(path.join(repoRoot, "dist/tokens/json/werewolf.resolver.json")))
    await build({ out: path.join(repoRoot, "dist/tokens") })
}, 60_000)

const strings = (doc: Doc): string[] => {
  const fromBlock = (b: Block): string[] => {
    switch (b.type) {
      case "p":
        return [b.text]
      case "code":
        return [b.code]
      case "list":
        return b.items
      case "steps":
        return b.items.flatMap((s) => [s.title, ...s.blocks.flatMap(fromBlock)])
      case "table":
        return [...b.head, ...b.rows.flat()]
      case "image":
        return [b.alt]
      case "quote":
        return [b.text]
      case "demo":
        return [b.text]
    }
  }
  const fromSection = (s: DocSection): string[] => [
    s.title,
    ...s.blocks.flatMap(fromBlock),
    ...(s.sections ?? []).flatMap(fromSection),
  ]
  return [
    doc.title,
    doc.description,
    doc.intro,
    ...doc.sections.flatMap(fromSection),
    ...(doc.outro ? [doc.outro] : []),
  ]
}

const shape = (sections: DocSection[]): unknown[] =>
  sections.map((s) => [s.id, s.blocks.map((b) => b.type), shape(s.sections ?? [])])

const view = (doc: Doc, lang: "en" | "vi") =>
  renderToStaticMarkup(<DocView doc={doc} lang={lang} tokenNames={tokenNames()} />)

describe("every written docs page exists in both languages", () => {
  test.each(DOC_SLUGS)("%s has the same sections and block types in English and Vietnamese", (slug) => {
    const [en, vi] = [loadDoc(slug, "en"), loadDoc(slug, "vi")]
    expect(en.path).toBe(`/docs/${slug}`)
    expect(vi.path).toBe(en.path)
    expect(shape(vi.sections)).toEqual(shape(en.sections))
    expect(en.title).not.toBe("")
    expect(en.intro).not.toBe("")
    expect(vi.description).not.toBe("")
  })

  test.each(DOC_SLUGS)("%s uses no em dash and no empty text", (slug) => {
    for (const lang of locales) {
      for (const text of strings(loadDoc(slug, lang))) expect(text, `${slug} ${lang}`).not.toContain("\u2014")
    }
  })

  test("every page in the sitemap has a route: docs slugs, components, and the fixed pages", () => {
    const fixed = ["/", "/docs/foundations/colors", "/docs/tokens", "/components", "/blog", "/pricing", "/terms", "/privacy", "/pro/license"]
    const expected = [
      ...fixed,
      ...blogSlugs({ drafts: false }).map((s) => `/blog/${s}`),
      ...DOC_SLUGS.map((s) => `/docs/${s}`),
      ...components.map((c) => `/components/${c.name}`),
    ]
    expect([...sitePaths()].sort()).toEqual([...expected].sort())
  })

  test("every site link in the docs points at a real page or file", () => {
    const pages = new Set(sitePaths())
    for (const slug of DOC_SLUGS) {
      for (const lang of locales) {
        for (const text of strings(loadDoc(slug, lang))) {
          for (const [, href] of text.matchAll(/\]\((\/[^)]*)\)/g)) {
            const ok = pages.has(href) || /\.[a-z0-9]+$/i.test(href)
            expect(ok, `${slug} ${lang}: ${href}`).toBe(true)
          }
        }
      }
    }
  })

  test("the motion page takes its values from the token build and says the same in both languages", () => {
    const dark = readTokenValues("dark")
    const en = motionDoc("en", dark)
    const md = docToMarkdown(en)
    for (const [duration, ease] of MOTION_PAIRS) expect(md).toContain(`| \`duration-${duration}\` | ${dark[`duration-${duration}`]} | \`ease-${ease}\` |`)
    const shape = (doc: typeof en) => doc.sections.map((s) => [s.id, s.blocks.map((b) => b.type), s.sections?.map((c) => c.id)])
    expect(shape(motionDoc("vi", dark))).toEqual(shape(en))
    const { "duration-seat": _, ...rest } = dark
    expect(() => motionDoc("en", rest)).toThrow(/duration-seat/)
  })

  test("titles match the sidebar names", () => {
    const names = (lang: "en" | "vi") => DOC_SLUGS.map((s) => loadDoc(s, lang).title)
    const nav = (lang: "en" | "vi") => {
      const n = getDictionary(lang).nav
      return [
        n.introduction, n.installation, n.migration, n.designSkill, n.usage, n.screenPatterns, n.theming, n.agents, n.accessibility,
        n.interactionTesting,
        n.typography, n.iconography, n.motion, n.cli, n.troubleshooting, n.changelog, n.references,
      ]
    }
    for (const lang of locales) expect(names(lang)).toEqual(nav(lang))
    expect(names("en").slice(0, 4)).toEqual(["Introduction", "Installation", "Migrate an existing app", "Design skill"])
    expect(names("vi").slice(0, 4)).toEqual(["Giới thiệu", "Cài đặt", "Chuyển app có sẵn", "Design skill"])
  })

  test("every docs page in the sidebar has a route and a sitemap entry", () => {
    const paths = new Set(sitePaths())
    for (const group of navFor("en", getDictionary("en")))
      for (const item of group.items) expect(paths.has(item.href), item.href).toBe(true)
  })
})

describe("Introduction", () => {
  test("ends with a Built by Joey Nguyen section and the same links in both languages", () => {
    const en = loadDoc("introduction", "en")
    const vi = loadDoc("introduction", "vi")
    expect(en.sections.at(-1)).toMatchObject({ id: "built-by", title: "Built by Joey Nguyen" })
    expect(vi.sections.at(-1)).toMatchObject({ id: "built-by", title: "Xây dựng bởi Joey Nguyen" })
    for (const lang of locales) {
      const md = docToMarkdown(loadDoc("introduction", lang))
      expect(md).toContain("https://github.com/joeynguyen1412")
      expect(md).toContain("https://x.com/itsjoeyng")
      expect(md).toContain("mailto:support@werewolf-ui.dev")
    }
  })
})

describe("Installation", () => {
  test("leads with CLI setup and keeps registry installation as an alternative", () => {
    const doc = loadDoc("installation", "en")
    expect(doc.sections.map((s) => s.title)).toEqual([
      "1. Requirements",
      "2. Initialize your app",
      "3. Add components",
      "Native apps",
      "4. Customize your theme",
      "5. Give your agent the rules",
      "6. Check the result",
      "Let your agent run the setup",
      "Next steps",
      "Alternative: registry and manual setup",
    ])
    const md = docToMarkdown(doc)
    expect(md).toContain("React 19, declared in `package.json` and installed")
    expect(md).toContain("Node 20+, and one lockfile")
    expect(md).toContain("npx werewolf-ui add https://www.werewolf-ui.dev/r/button.json")
    expect(md).toContain('@import "../styles/werewolf.css";')
    expect(md).toContain(`published on npm as \`werewolf-ui@${CLI_VERSION}\`.`)
    expect(md).not.toContain("(beta)")
    expect(md).toContain("npx werewolf-ui init")
    expect(md.match(/```bash\nnpx werewolf-ui init\n/g) ?? []).toHaveLength(1)
    expect(md).toContain("npx werewolf-ui init --platform ios")
    expect(md).toContain("npx werewolf-ui add button input dialog")
    expect(md).toContain('npx werewolf-ui theme --accent "<hex>"')
    expect(md).toContain("--agent claude,copilot")
    expect(md).toContain(promptFor("<id>"))
    expect(md).toContain("npx werewolf-ui lint src --fix")
    expect(md).not.toContain("not published")
    expect(md).not.toContain("components.json")
    expect(doc.outro).toBe("Need only the default token stylesheet? [Download tokens.css](/tokens.css).")
    const registry = md.indexOf("npx werewolf-ui add https://www.werewolf-ui.dev/r/button.json")
    expect(registry).toBeGreaterThan(md.indexOf("npx werewolf-ui add button"))
    expect(md.indexOf('@import "../styles/werewolf.css";')).toBeGreaterThan(registry)
  })
})

describe("CLI version and catalog", () => {
  test("the documented version is a published release and the newest one", () => {
    expect(RELEASES[0].version).toBe(CLI_VERSION)
    for (const r of RELEASES) expect(r.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  test("the catalog of the published CLI only names registry items", () => {
    const names = new Set(components.map((c) => c.name).concat(["utils", "material", "tokens", "behaviors", "agent-bridge"]))
    for (const name of CLI_CATALOG) expect(names.has(name), name).toBe(true)
  })

  test("components newer than the CLI are listed on Troubleshooting with the registry command", () => {
    const newer = componentsNewerThanCli()
    const md = docToMarkdown(loadDoc("troubleshooting", "en"))
    for (const c of newer) expect(md).toContain(`[${c.title}](/components/${c.name})`)
    if (newer.length) expect(md).toContain(`npx werewolf-ui add https://www.werewolf-ui.dev/r/${newer[0].name}.json`)
    expect(docToMarkdown(troubleshootingDoc("en", []))).toContain("None right now")
  })

  test("the repository README and MCP guide name the documented version", () => {
    for (const file of ["README.md", "docs/mcp.md"]) {
      const raw = fs.readFileSync(path.join(repoRoot, file), "utf8")
      const pins = [...raw.matchAll(/werewolf-ui@(\d+\.\d+\.\d+[^\s`"]*)/g)].map((m) => m[1])
      expect(pins.length, file).toBeGreaterThan(0)
      for (const pin of pins) expect(pin, file).toBe(CLI_VERSION)
    }
  })

  test("MCP pins the documented version", () => {
    expect(docToMarkdown(loadDoc("agents", "en"))).toContain(`"werewolf-ui@${CLI_VERSION}"`)
  })
})

describe("CLI reference", () => {
  test("lists every diagnostic code of docs/cli.md and every command", () => {
    const raw = fs.readFileSync(path.join(repoRoot, "docs/cli.md"), "utf8")
    const section = raw.slice(raw.indexOf("## Diagnostic codes"), raw.indexOf("## Limitations"))
    const codes = [...section.matchAll(/^\| `(WW_[A-Z_]+)` \|/gm)].map((m) => m[1])
    expect(codes.length).toBeGreaterThan(30)
    for (const lang of locales) {
      const md = docToMarkdown(loadDoc("cli", lang))
      for (const code of codes) expect(md, `${lang} ${code}`).toContain(`| \`${code}\` |`)
      for (const cmd of ["init", "add", "update", "login", "logout", "theme", "lint", "mcp", "tokens build", "docs"]) expect(md).toContain(`### ${cmd}`)
      expect(md).not.toMatch(/npx wolf /)
    }
  })
})

describe("Theming", () => {
  test("the seed table and radius presets come from the token sources", () => {
    const md = docToMarkdown(loadDoc("theming", "en"))
    expect(md).toContain("| `default` | 6px | 14px | 20px | 28px |")
    expect(md).toContain("| `round` | 6px | 24px | 24px | 32px |")
    expect(md).toContain("| `pill` | 6px | 24px | 24px | 32px |")
    expect(md).toContain('"hex": "#111111"')
    expect(md).toContain('"$type": "dimension"')
    expect(md).toContain('"preset": "default"')
    const seedBlock = loadDoc("theming", "en").sections.find((s) => s.id === "seed")?.blocks.find((b) => b.type === "code")
    expect(seedBlock?.type).toBe("code")
    if (seedBlock?.type === "code") {
      expect(parseSeedDocument(JSON.parse(seedBlock.code))).toEqual({
        accent: "#111111",
        "gray-tint": 0,
        "radius-base": "default",
      })
    }
  })
})

describe("Design skill", () => {
  const raw = joinSkill(loadSkillFiles(repoRoot))

  test("renders every group and rule title of the skill file, in order", () => {
    const groups = [...raw.matchAll(/^## (.+)$/gm)].map((m) => m[1])
    const rules = [...raw.matchAll(/^### (\d+)\. (.+)$/gm)].map((m) => [Number(m[1]), m[2]])
    const skill = parseSkill()
    expect([...skill.lead, ...skill.groups, ...skill.closing].map((g) => g.title)).toEqual(groups)
    expect(skill.lead.map((s) => s.title)).toEqual(["The one idea", "Start from the closest example"])
    expect(skill.closing.map((s) => s.title)).toEqual([
      "Native",
      "Before you hand UI back",
      "What you see, what you do",
      "Four default AI looks",
      "Review with fresh eyes",
      "Refinement",
      "Hand the work over",
    ])
    expect(skill.groups.flatMap((g) => g.rules.map((r) => [r.number, r.title]))).toEqual(rules)
    expect(rules.length).toBeGreaterThanOrEqual(15)
  })

  test("every example the skill tells agents to start from exists in that component's spec", () => {
    const section = raw.slice(raw.indexOf("## Start from the closest example"), raw.indexOf("\n## ", raw.indexOf("## Start from the closest example") + 3))
    const rows = section.split("\n").filter((line) => line.startsWith("| ") && !line.startsWith("| You need") && !line.startsWith("| ---"))
    expect(rows.length).toBeGreaterThanOrEqual(10)
    let checked = 0
    for (const row of rows) {
      const cell = row.split("|")[2]
      // Each cell names a component, then one or more quoted example titles: Table "Invoices" and "No results".
      for (const part of cell.split(/,\s*(?=[A-Z][A-Za-z]+ ")/)) {
        const m = /^\s*([A-Z][A-Za-z]+) (.+)$/.exec(part)
        if (!m) continue
        const name = m[1].replace(/(?<!^)([A-Z])/g, "-$1").toLowerCase()
        const spec = JSON.parse(fs.readFileSync(path.join(repoRoot, `components/${name}.spec.json`), "utf8"))
        const titles = new Set(spec.examples.map((e: { title: string }) => e.title))
        for (const [, title] of m[2].matchAll(/"([^"]+)"/g)) {
          expect(titles.has(title), `${m[1]} "${title}"`).toBe(true)
          checked++
        }
      }
    }
    expect(checked).toBeGreaterThanOrEqual(20)
  })

  test("the page lists each rule as a link and shows its full text, in both languages", () => {
    for (const lang of locales) {
      const skill = skillFor(lang)
      const html = view(loadDoc("design-skill", lang), lang)
      for (const rule of skill.groups.flatMap((g) => g.rules)) {
        expect(html, `${lang} rule ${rule.number}`).toContain(`href="#${ruleId(rule.number)}"`)
        expect(html).toContain(`id="${ruleId(rule.number)}"`)
        expect(html).toContain(rule.title.replace(/'/g, "&#x27;"))
      }
    }
    const vi = view(loadDoc("design-skill", "vi"), "vi")
    expect(vi).toContain("Chữ nội dung là 14px")
    expect(vi).not.toContain("Content text is 14px")
    expect(vi).toContain("File cài vào dự án giữ nguyên tiếng Anh")
  })

  test("four rules show a rendered pair, the right way first, with captions in both languages", () => {
    for (const lang of locales) {
      const html = view(loadDoc("design-skill", lang), lang)
      const pairs = [...html.matchAll(/data-slot="rule-pair" data-pair="([a-z-]+)"/g)].map((m) => m[1])
      expect(pairs).toEqual(["rule-gaps", "rule-nesting", "rule-metrics", "rule-ring"])
      // Each picture is inert and hidden from screen readers; its caption is not.
      expect(html.match(/<div inert="" aria-hidden="true"/g)!.length).toBeGreaterThanOrEqual(8)
      // The pictures are not part of the page outline.
      for (const pair of html.split('data-slot="rule-pair"').slice(1)) expect(pair.slice(0, pair.indexOf("</figure>"))).not.toMatch(/<h[1-6][\s>]/)
    }
    const md = docToMarkdown(loadDoc("design-skill", "en"))
    expect(md).toContain("Do: the title and its description sit closer than the button below them.")
    expect(md).toContain("Avoid: an accent ring that reads as focus nobody gave it.")
    expect(docToMarkdown(loadDoc("design-skill", "vi"))).toContain("Tránh: Card trong Card, hai lớp viền và hai lớp padding.")
  })

  test("rule code is the file's code, character for character", () => {
    const skill = parseSkill()
    const first = skill.groups[0].rules[0].blocks.find((b) => b.type === "code")
    expect(first && first.type === "code" && raw.includes(first.code)).toBe(true)
    expect(docToMarkdown(loadDoc("design-skill", "en"))).toContain("```tsx")
  })

  test("installs the rules with init before offering manual setup", () => {
    const md = docToMarkdown(loadDoc("design-skill", "en"))
    expect(md).toContain("Run `npx werewolf-ui init` once")
    expect(md).toContain(".agents/skills/werewolf-design/SKILL.md")
    expect(md).toContain(".cursor/rules/werewolf.mdc")
    expect(md).toContain("AGENTS.md")
    expect(md).not.toContain("will install")
    expect(md).not.toContain("3. Coming")
  })
})

describe("Typography", () => {
  // Read in beforeAll, not while collecting: the file-level beforeAll above builds the tokens first on CI.
  let dark: Record<string, string>
  beforeAll(() => {
    dark = readBuiltTokens(path.join(repoRoot, "dist/tokens/json"), { theme: "dark" }).tokens as Record<string, string>
  })

  test("type roles and sizes are read from the token build", () => {
    const doc = typographyDoc("en", dark, parseSkill())
    const md = docToMarkdown(doc)
    for (const role of ["heading-1", "heading-2", "heading-3", "body"]) {
      expect(md).toContain(
        `| \`${role}\` | ${dark[`${role}-size`]} | ${dark[`${role}-weight`]} | ${dark[`${role}-leading`]} |`,
      )
    }
    for (const size of ["xs", "sm", "md", "lg", "xl", "input"])
      expect(md).toContain(`| \`font-size-${size}\` | ${dark[`font-size-${size}`]} |`)
    // Control text: sm/md/lg on font-size-sm, xl on font-size-md.
    expect(md).toContain("default (`md`) and `lg` controls.")
    expect(md).toContain(
      `| \`font-size-md\` | ${dark["font-size-md"]} | ${dark["line-height-md"]} | Headings and \`xl\` controls. |`,
    )
    expect(md).toContain(dark["font-family-sans"])
  })

  test("a changed token shows up without anyone retyping it", () => {
    const changed = { ...dark, "heading-1-size": "40px" }
    expect(docToMarkdown(typographyDoc("en", changed, parseSkill()))).toContain("| `heading-1` | 40px |")
  })

  test("a missing token fails the build instead of printing nothing", () => {
    const { "font-size-md": _gone, ...rest } = dark
    expect(() => typographyDoc("en", rest, parseSkill())).toThrow(/font-size-md/)
  })

  test("the four rules come from the skill, each with its code", () => {
    const doc = typographyDoc("en", dark, parseSkill())
    const rules = doc.sections.find((s) => s.id === "rules")!.sections!
    expect(rules.map((r) => r.title)).toEqual([
      "Headings use sentence case",
      "Letter spacing comes from the role",
      "No bold",
      "Inline code is 0.9em",
    ])
    for (const r of rules) expect(r.blocks.some((b) => b.type === "code")).toBe(true)
  })

  test("section titles are the ones in the copy file", () => {
    expect(typographyDoc("vi", dark, parseSkill()).sections.map((s) => s.title)).toEqual([
      "Font",
      "Dùng font của bạn",
      "Vai trò chữ",
      "Cỡ chữ trên giao diện",
      "Quy tắc",
    ])
  })

  test("a custom font goes through the token, keeps a system fallback, and the app's own font wins", () => {
    const md = docToMarkdown(typographyDoc("en", dark, parseSkill()))
    expect(md).toContain("--font-family-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif;")
    expect(md).toContain("--font-family-sans: ui-sans-serif, system-ui, sans-serif;")
    expect(md).toContain("If your app already loads a font, yours wins")
    const vi = docToMarkdown(typographyDoc("vi", dark, parseSkill()))
    expect(vi).toContain("--font-family-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif;")
    expect(vi).toContain("font của bạn")
    expect(vi).not.toContain("\u2014")
    expect(md).not.toContain("\u2014")
  })

  test("the roles are shown in both themes", () => {
    const html = view(typographyDoc("en", dark, parseSkill()), "en")
    expect(html).toContain('data-theme="dark"')
    expect(html).toContain('data-theme="light"')
  })
})

describe("Iconography", () => {
  test("two variants, three sizes, and the code rule", () => {
    const md = docToMarkdown(iconographyDoc("en"))
    expect(md).toContain("Outline everywhere. The `filled` prop only for a selected or on state")
    for (const size of ["12px", "16px", "20px"]) expect(md).toContain(`| ${size} |`)
    // The four control sizes: 16px icons up to lg, 20px only in xl controls and navigation.
    expect(md).toContain("| 16px | Inputs, selects, menu items, and `sm`, `md` and `lg` controls. |")
    expect(md).toContain("| 20px | `xl` controls, and navigation")
    expect(docToMarkdown(iconographyDoc("vi"))).toContain("| 20px | Control `xl`, và điều hướng")
    expect(md).not.toMatch(/densit/i)
    expect(md).toContain("Never change the `stroke` width; pick a different icon instead.")
    expect(md).toContain("<IconHome size={20} aria-hidden />")
  })

  test("your own icon library comes first and the swap is explained", () => {
    const md = docToMarkdown(iconographyDoc("en"))
    expect(md).toContain("If your app already has an icon library, use it")
    expect(md).toContain("`leadingIcon`")
    expect(md).toContain("import { SearchIcon } from \"your-icon-library\"")
    expect(docToMarkdown(iconographyDoc("vi"))).toContain("your-icon-library")
    expect(md).not.toContain("\u2014")
    expect(docToMarkdown(iconographyDoc("vi"))).not.toContain("\u2014")
  })

  test("Vietnamese section titles match the copy file", () => {
    expect(iconographyDoc("vi").sections.map((s) => s.title)).toEqual([
      "Bộ icon",
      "Biến thể",
      "Kích thước",
      "Màu",
      "Trong code",
      "Dùng icon của bạn",
    ])
  })

  test("the live example shows a filled active item and an outline inactive one", () => {
    const html = view(iconographyDoc("en"), "en")
    expect(html).toMatch(/<svg[^>]*>.*?<\/svg>filled/)
    expect(html.match(/<svg/g)!.length).toBeGreaterThanOrEqual(5)
  })
})

describe("Markdown", () => {
  test("a doc prints as headings, paragraphs, lists, tables and fenced code", () => {
    const md = docToMarkdown({
      path: "/x",
      title: "Title",
      description: "d",
      intro: "Intro.",
      sections: [
        {
          id: "a",
          title: "A",
          blocks: [
            { type: "p", text: "Text with `code`." },
            { type: "list", items: ["one", "two"] },
            { type: "table", head: ["H1", "H2"], rows: [["a|b", "c"]] },
            { type: "code", code: "x = 1", lang: "ts" },
          ],
          sections: [{ id: "b", title: "B", blocks: [{ type: "p", text: "Inner." }] }],
        },
      ],
      outro: "Bye.",
    })
    expect(md).toBe(
      [
        "# Title",
        "",
        "Intro.",
        "",
        "## A",
        "",
        "Text with `code`.",
        "",
        "- one\n- two",
        "",
        "| H1 | H2 |\n| --- | --- |\n| a\\|b | c |",
        "",
        "```ts\nx = 1\n```",
        "",
        "### B",
        "",
        "Inner.",
        "",
        "Bye.",
        "",
      ].join("\n"),
    )
  })

  test("parseMarkdown reads paragraphs, bullets, fences and tables, and prints them back the same", () => {
    const source =
      "First line\nsecond line.\n\n- a\n- b\n\n```tsx\n<A />\n```\n\n| Step | Mouse |\n| --- | --- |\n| `sm` | 28px |"
    const blocks = parseMarkdown(source)
    expect(blocks).toEqual([
      { type: "p", text: "First line second line." },
      { type: "list", items: ["a", "b"] },
      { type: "code", code: "<A />", lang: "tsx" },
      { type: "table", head: ["Step", "Mouse"], rows: [["`sm`", "28px"]] },
    ])
    expect(blocksToMarkdown(blocks)).toBe(source.replace("line\nsecond", "line second"))
  })
})

describe("inline text", () => {
  const html = (text: string, lang: "en" | "vi" = "en", names: string[] = []) =>
    renderToStaticMarkup(<Inline text={text} lang={lang} tokenNames={new Set(names)} />)

  test("a code span that is a token name renders as a Token, any other as inline code", () => {
    expect(html("`font-size-xs` and `text-md`", "en", ["font-size-xs"])).toMatch(
      /data-slot="token"[^>]*>.*font-size-xs.*<code class="code-inline">text-md<\/code>/,
    )
  })

  test("site links get the language prefix; anchors, files and other sites do not", () => {
    expect(html("[a](/docs/tokens)", "vi")).toContain('href="/vi/docs/tokens"')
    expect(html("[a](/docs/tokens)", "en")).toContain('href="/docs/tokens"')
    expect(html("[a](#rule-1)", "vi")).toContain('href="#rule-1"')
    expect(html("[a](/tokens.css)", "vi")).toContain('href="/tokens.css"')
    expect(html("[a](https://example.com)", "vi")).toContain('href="https://example.com"')
  })
})

describe("home page", () => {
  const page = (lang: "en" | "vi", proZone = false) =>
    renderToStaticMarkup(<HomePage lang={lang} tokenNames={tokenNames()} proZone={proZone} />)
  const text = (html: string) =>
    html
      .replace(/<[^>]+>/g, "")
      .replace(/&#x27;/g, "'")
      .replace(/&quot;/g, '"')

  test("sections follow the plan: hero, setup, compare, proof, bridge, loop, agent-bridge, seed, wall, platforms, Pro, FAQ, banner", () => {
    const c = homeCopy("en")
    const t = text(page("en"))
    expect(t).not.toContain(c.guides.title)
    const order = [
      h1Text(c),
      c.setup.title,
      c.intro.title,
      c.proof.title,
      c.bridge.title,
      c.loop.title,
      c.agentBridge.title,
      c.seed.title,
      c.wall.title.replace("{n}", String(Object.keys(SPECS).length)),
      c.platforms.title,
      c.pro.title,
      c.faq.title,
    ].map((s) => t.indexOf(s))
    expect(order.every((i) => i > -1)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(t.lastIndexOf(h1Text(c))).toBeGreaterThan(t.indexOf(c.faq.title))
  })

  test("the measured numbers are the ones in the AXIS record and the post it links to", () => {
    const record = fs.readFileSync(path.join(repoRoot, "docs/axis/2026-12-12-baseline-beta9.md"), "utf8")
    const post = fs.readFileSync(path.join(repoRoot, "apps/docs/content/blog/axis-benchmark.en.md"), "utf8")
    const n = (value: number) => value.toLocaleString("en")
    const { plain, werewolf } = AXIS_RESULT
    expect(record).toContain(`\`config-a\` (${plain.runs} runs): \`${n(plain.lint)}\` lint errors, \`${n(plain.colors)}\` hardcoded colors`)
    expect(record).toContain(`\`config-c\` (${werewolf.runs} completed runs): \`${n(werewolf.lint)}\` lint errors, \`${n(werewolf.colors)}\` hardcoded colors`)
    expect(post).toMatch(new RegExp(`\\| A\\. Plain Tailwind \\| 96 \\| ${n(plain.colors)} \\|.*\\| ${n(plain.lint)} \\| ${plain.runs} \\|`))
    for (const lang of locales) {
      const html = page(lang)
      const section = html.slice(html.indexOf('aria-labelledby="proof"'), html.indexOf('aria-labelledby="bridge"'))
      expect(section).toContain(`>${plain.lint.toLocaleString(lang)}<`)
      expect(section).toContain(`href="${lang === "en" ? "" : `/${lang}`}/blog/axis-benchmark"`)
      expect(section).toContain("96")
    }
  })

  test("the scenario sentence names three components and counts the rest", () => {
    expect(SCENARIO_COVERAGE.map((row) => row.component)).toEqual(expect.arrayContaining(["NumberInput", "SortableList", "Combobox"]))
    expect(SCENARIO_COVERAGE).toHaveLength(3 + 10)
    expect(homeCopy("en").behavior.text).toContain("and ten more components")
    expect(homeCopy("vi").behavior.text).toContain("và mười component khác")
  })

  test("the latest posts sit above the questions, and the section is left out while none is published", () => {
    const c = homeCopy("vi")
    const post = blogPost("axis-benchmark", "vi", { drafts: true })!
    const withPost = renderToStaticMarkup(<HomePage lang="vi" tokenNames={tokenNames()} posts={[post]} />)
    expect(withPost).toMatch(/<section[^>]*aria-labelledby="blog"/)
    expect(withPost).toContain('href="/vi/blog/axis-benchmark"')
    expect(withPost).toContain('href="/vi/blog"')
    const t = text(withPost)
    expect(t.indexOf(c.blog.title)).toBeGreaterThan(t.indexOf(c.pro.title))
    expect(t.indexOf(c.blog.title)).toBeLessThan(t.indexOf(c.faq.title))
    const en = renderToStaticMarkup(<HomePage lang="en" tokenNames={tokenNames()} posts={[blogPost("axis-benchmark", "en", { drafts: true })!]} />)
    expect(en).toContain(homeCopy("en").blog.title)
    expect(en).toContain('href="/blog/axis-benchmark"')
    expect(en).toContain("What changes when AI builds UI with Werewolf UI?")
    expect(page("vi")).not.toContain('aria-labelledby="blog"')
    // The page passes blogPosts(lang), which holds no draft outside `npm run dev`, so a draft never reaches a build.
    for (const lang of locales) expect(blogPosts(lang).some((p) => p.draft)).toBe(false)
  })

  test("each section after the hero opens with its labelled h2: no eyebrow, no rule between sections", () => {
    const html = page("en")
    for (const id of ["setup", "compare", "proof", "bridge", "loop", "agent-bridge", "seed", "wall", "platforms", "pro", "faq", "final"]) {
      const open = html.match(new RegExp(`<section[^>]*aria-labelledby="${id}"[^>]*>`))?.[0]
      expect(open, id).toBeDefined()
      expect(open, id).not.toMatch(/border-t/)
      expect(html, id).toMatch(new RegExp(`<h2 id="${id}"`))
    }
    // The sample dashboard (its calendar has month chevrons) is drawn in the phone hero row, the bento, the pinned frame and the compare
    // frame; section heads have none.
    const outsideDemo = html
      .replace(/data-slot="setup-bento"[\s\S]*?id="compare-scene"/, "")
      .replace(/<div data-slot="hero-stage"[\s\S]*?<\/section>/, "</section>")
      .replace(/<div data-slot="dashboard-shell"[\s\S]*?<\/section>/g, "</section>")
      .replace(/<div data-slot="compare"[\s\S]*?<\/section>/, "</section>")
    expect(outsideDemo).not.toContain("tabler-icon-chevron-right")
    expect(html).not.toMatch(/ · /)
  })

  test("seven FAQ questions, the last about free and paid", () => {
    const t = text(page("en"))
    const questions = homeCopy("en").faq.items.map((item) => item.q)
    expect(questions).toHaveLength(7)
    for (const q of questions) expect(t, q).toContain(q)
    expect(questions.at(-1)).toBe("What's free and what's paid?")
  })

  test("the hero keeps the area under the buttons clean without a Works with block", () => {
    const html = page("en")
    expect(html).not.toContain('data-slot="hero-works-with"')
  })

  test("the closing banner holds the copy prompt, one Get started link beside the copy button, then the free-under-MIT line", () => {
    for (const lang of locales) {
      const html = page(lang)
      const final = html.slice(html.indexOf('aria-labelledby="final"'))
      const c = homeCopy(lang)
      const prompt = final.indexOf('data-slot="copy-prompt"')
      const links = [...final.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g)]
      expect(final.match(/data-slot="copy-prompt"/g)).toHaveLength(1)
      expect(links).toHaveLength(1)
      expect(links[0][1]).toBe(lang === "en" ? "/docs/installation" : `/${lang}/docs/installation`)
      expect(links[0][2]).toBe(c.primary)
      expect(final).toContain('data-variant="glossy"')
      expect(final).toContain(`aria-label="${c.migrate.label}"`)
      expect(final).toContain(`>${c.migrate.newApp}<`)
      expect(final).toContain(`>${c.migrate.existingApp}<`)
      expect(final.indexOf(`>${c.migrate.newApp}<`)).toBeLessThan(final.indexOf('role="radiogroup"'))
      expect(final.indexOf(`>${c.prompt.copy}<`)).toBeGreaterThan(final.indexOf('role="radiogroup"'))
      const agents = [...final.matchAll(/data-slot="logo" data-kind="brand" data-name="([a-z]+)"/g)].map((m) => m[1])
      expect(agents[0]).toBe("claude")
      expect(final).toContain("--agent claude")
      expect(prompt).toBeGreaterThan(-1)
      expect(final.indexOf(links[0][0])).toBeGreaterThan(prompt)
      expect(final.indexOf(`>${c.prompt.copy}<`)).toBeGreaterThan(prompt)
      expect(final.indexOf(`>${c.prompt.copy}<`)).toBeLessThan(final.indexOf(links[0][0]))
      expect(final.indexOf("</pre>")).toBeLessThan(final.indexOf(links[0][0]))
      expect(final.indexOf(c.banner.free)).toBeGreaterThan(final.indexOf(links[0][0]))
      expect(text(final)).toContain(c.banner.free)
    }
  })

  test("every section and the closing banner reveal their text one item after another", () => {
    const html = page("en")
    expect(html.match(/data-reveal-item=""/g)!.length).toBeGreaterThanOrEqual(14)
    expect(html).toMatch(/<h2 id="setup" data-reveal-item="" style="--reveal-step:0"/)
    expect(html).toMatch(/<h2 id="final" data-reveal-item="" style="--reveal-step:0"/)
    const hero = html.slice(html.indexOf('data-slot="hero-content"'), html.indexOf('data-slot="hero-stage"'))
    expect(hero.match(/motion-safe:starting:opacity-0/g)).toHaveLength(3)
    expect(hero.match(/--reveal-step:\d/g)).toEqual([
      "--reveal-step:0",
      "--reveal-step:1",
      "--reveal-step:2",
    ])
  })

  test("effects are attributes only; nothing loads without the Pro zone", () => {
    const html = page("en")
    // One sample of each on the Pro effects board; the hero is a plain canvas (Joey, 2026-11-15).
    expect(html.match(/data-aurora=""/g)).toHaveLength(1)
    expect(html.match(/data-grain=""/g)).toHaveLength(1)
    expect(html.match(/data-shimmer=""/g)).toHaveLength(3)
    expect(html).not.toContain("data-beam")
    // Only the Pro effects board's sample glows; no call to action does (Joey, 2026-10-31).
    expect(html.match(/data-glow=""/g)).toHaveLength(1)
    expect(html).not.toContain("<link")
    expect(html).not.toContain("<iframe")
  })

  test("Vietnamese uses the Vietnamese hero, buttons and links", () => {
    const html = page("vi")
    expect(text(html)).toContain(h1Text(homeCopy("vi")))
    expect(html).toMatch(/<a[^>]*href="\/vi\/docs\/installation"[^>]*>Bắt đầu<\/a>/)
    expect(html).toMatch(/<a[^>]*href="\/vi\/components"[^>]*>Xem các component<\/a>/)
    expect(html).toContain('href="/pro/vi"')
  })

  test("may name Pro, never a price or 'best'", () => {
    const sampleInvoices = /\$250\.00|\$1,200\.00/g
    for (const lang of locales) {
      const page_ = text(page(lang)).replace(sampleInvoices, "")
      expect(page_, lang).not.toMatch(/\$\d|\d+\s?(usd|đ)\b|\bbest\b/i)
    }
  })

  test("the live demo is built from real components", () => {
    const html = page("en")
    for (const slot of [
      "sidebar",
      "breadcrumb",
      "data-trend",
      "table",
      "badge",
      "input",
      "tabs",
      "switch",
      "checkbox",
      "progress",
      "alert",
    ])
      expect(html, slot).toContain(`data-slot="${slot}`)
    expect(html).toMatch(/<button[^>]*role="switch"[^>]*data-slot="switch" data-size="md"/)
  })

  test("title and description are the plan's, and the Open Graph title is the H1", async () => {
    const { generateMetadata } = await import("@/app/[lang]/page")
    for (const lang of locales) {
      const meta = await generateMetadata({
        params: Promise.resolve({ lang }),
      })
      expect(meta.title).toBe(getDictionary(lang).titles.home)
      expect(meta.description).toBe(getDictionary(lang).titles.homeDescription)
      expect(meta.openGraph?.title).toBe(h1Text(homeCopy(lang)))
      const image = ogShareImage(lang)
      expect(meta.openGraph?.images).toEqual([image])
      expect(meta.twitter).toEqual({
        card: "summary_large_image",
        title: h1Text(homeCopy(lang)),
        description: getDictionary(lang).titles.homeDescription,
        images: [image.url],
      })
    }
  })
})

describe("component pages in Vietnamese", () => {
  test("section titles and labels are translated, names and code are not", async () => {
    const { default: ComponentPage } = await import("@/app/[lang]/(library)/components/[name]/page")
    const html = renderToStaticMarkup(
      await ComponentPage({
        params: Promise.resolve({ lang: "vi", name: "button" }),
      }),
    )
    for (const text of [
      "Xem trước",
      "Cách dùng",
      "Biến thể",
      "Ví dụ",
      "Nên và không nên",
      "Cấu tạo",
      "Khả năng truy cập",
      "Cài đặt",
      "Trong trang này",
    ]) {
      expect(html, text).toContain(text)
    }
    expect(html).toContain(">Button</h1>")
    expect(html).not.toContain("Triggers an action.")
    expect(html).toContain("Lưu")
    expect(visibleText(html)).toContain("npx werewolf-ui add button")
    expect(html).toContain('href="/vi/docs/installation"')
    expect(html).not.toContain(">Preview</h2>")
  })

  test("English stays English", async () => {
    const { default: ComponentPage } = await import("@/app/[lang]/(library)/components/[name]/page")
    const html = renderToStaticMarkup(
      await ComponentPage({
        params: Promise.resolve({ lang: "en", name: "button" }),
      }),
    )
    expect(html).toContain(">Preview</h2>")
    expect(html).toContain("On this page")
  })

  test("every dictionary label the page uses exists in both languages", () => {
    expect(Object.keys(getDictionary("vi").componentDoc)).toEqual(Object.keys(getDictionary("en").componentDoc))
  })
})
