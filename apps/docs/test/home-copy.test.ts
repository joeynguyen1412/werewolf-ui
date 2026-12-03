import { describe, expect, test } from "vitest"

import { docToMarkdown } from "@/lib/docs/markdown"
import {
  AGENTS,
  INIT_COMMAND,
  PRO_SCREENS,
  h1Text,
  homeCopy,
  homeDoc,
  promptFor,
} from "@/lib/docs/home"
import { locales } from "@/lib/i18n"

describe("home copy", () => {
  test("the H1 is the plan's, with the shimmer phrase inside it", () => {
    expect(h1Text(homeCopy("en"))).toBe("Ship apps that look designed from the first prompt.")
    expect(homeCopy("en").h1.shimmer).toBe("designed")
    expect(h1Text(homeCopy("vi"))).toBe("Ship app nhìn như có designer, ngay từ prompt đầu tiên.")
  })

  test("the prompt names the picked agent and keeps the plan's instructions", () => {
    expect(AGENTS.map((a) => a.id)).toEqual(["claude", "cursor", "copilot", "windsurf", "gemini", "cline", "other"])
    const prompt = promptFor("claude")
    expect(prompt).toContain("`npx werewolf-ui init --agent claude --yes --json`")
    expect(prompt).toContain("Don't add --overwrite.")
    expect(prompt).toContain("If there's a conflict, stop and show me.")
    expect(prompt).not.toContain("Use your tool's id")
    expect(INIT_COMMAND).toBe("npx werewolf-ui init")
  })

  test("the placeholder prompt is the plan's, word for word", () => {
    expect(promptFor("<id>")).toBe(
      "Run `npx werewolf-ui init --agent <id> --yes --json`. Use your tool's id: cursor, claude, copilot, windsurf, gemini, cline, codex, or other for anything else. Don't add --overwrite. If there's a conflict, stop and show me. Then tell me which files were created, updated or unchanged.",
    )
  })

  test("agent rules, MCP lines, three guides and six questions in both languages", () => {
    for (const lang of locales) {
      const c = homeCopy(lang)
      expect(c.inside.rules).toHaveLength(3)
      expect(c.inside.mcp.call).toBe('get_component("button")')
      expect(c.guides.cards.map((card) => card.href)).toEqual([
        "/docs/installation",
        "/docs/foundations/colors",
        "/components",
      ])
      expect(c.faq.items).toHaveLength(6)
      expect(Object.keys(c.pro.screens)).toEqual([...PRO_SCREENS])
    }
  })

  test("the comparison is labelled illustrative, and the logos row says the names belong to their owners", () => {
    expect(homeCopy("en").intro.text).toContain("illustrative example")
    expect(homeCopy("vi").intro.text).toContain("ví dụ minh họa")
    expect(homeCopy("en").worksWith.notice).toContain("respective owners")
    expect(homeCopy("en").worksWith.notice).toContain("affiliation or endorsement")
    expect(homeCopy("vi").worksWith.notice).toContain("chủ sở hữu")
  })

  test("native scope is a count from the specs, not a promise for every component", () => {
    for (const lang of locales) {
      const { text } = homeCopy(lang).platforms
      expect(text).toContain("{native}")
      expect(text).toContain("{n}")
    }
  })

  test("the setup note lists every init requirement in both languages", () => {
    for (const lang of locales) {
      const { summary, items } = homeCopy(lang).requirements
      for (const needle of ["Node.js 20", "React 19", "Tailwind CSS v4", "`tsconfig.json`", "lockfile"]) {
        expect(summary).toContain(needle)
      }
      for (const needle of ["Node.js 20", "React 19", "Tailwind CSS v4", '`@import "tailwindcss";`', "`tsconfig.json`", "lockfile", "`--cwd <app>`"]) {
        expect(items.join("\n")).toContain(needle)
      }
    }
    const md = docToMarkdown(homeDoc("en", { getStarted: "Get started" }))
    expect(md).toContain("Init checks that your app has:")
    expect(md).toContain("[All requirements](/docs/installation)")
  })

  test("the Existing app tab names the main risks and links to the migration guide", () => {
    for (const lang of locales) {
      const { newApp, existingApp, items, cta } = homeCopy(lang).migrate
      expect(newApp).not.toBe(existingApp)
      expect(items).toHaveLength(3)
      expect(cta).not.toBe("")
    }
    const md = docToMarkdown(homeDoc("en", { getStarted: "Get started" }))
    expect(md).toContain("## Existing app")
    expect(md).toContain("[Read the migration guide](/docs/migration)")
  })

  test("the new sections have copy in every language, with their placeholders and four loop steps", () => {
    for (const lang of locales) {
      const c = homeCopy(lang)
      expect(c.worksWith.agents.length).toBeGreaterThan(0)
      expect(c.bridge.title).not.toBe("")
      expect(c.loop.steps).toHaveLength(4)
      expect(c.loop.counter).toContain("{n}")
      expect(c.wall.title).toContain("{n}")
      expect(c.platforms.specFile).toContain("{name}")
      expect(c.seed.commandLabel).not.toBe("")
      expect(c.banner.free).not.toBe("")
    }
    expect(homeCopy("en").bridge.title).toBe("Screen 10 matches screen 1.")
  })

  test("no em dash, no price and no 'best' anywhere in the copy", () => {
    for (const lang of locales) {
      const text = JSON.stringify(homeCopy(lang))
      expect(text).not.toContain("\u2014")
      expect(text).not.toMatch(/\$\d|\bbest\b/i)
    }
  })

  test("the Markdown version keeps the prompt, the guides and the questions", () => {
    const md = docToMarkdown(homeDoc("en", { getStarted: "Get started" }))
    expect(md).toContain("npx werewolf-ui init --agent <id> --yes --json")
    expect(md).toContain(
      "Use your tool's id: cursor, claude, copilot, windsurf, gemini, cline, codex, or other for anything else.",
    )
    expect(md).toContain("## Your coding agent")
    expect(md).not.toContain("Copy prompt")
    expect(md).not.toContain("Left is what your AI ships")
    expect(md).toContain("[Installation](/docs/installation)")
    expect(md).toContain("What is Werewolf?")
    expect(md).not.toContain("\u2014")
  })
})
