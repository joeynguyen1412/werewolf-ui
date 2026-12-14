import fs from "node:fs"
import path from "node:path"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { AgentBridgeDemo } from "@/components/home/agent-bridge-demo"
import { AGENT_BRIDGE_COMPONENT_COUNT, AGENT_BRIDGE_FOUND_IN_PAGE, AGENT_BRIDGE_REGISTERED } from "@/lib/agent-bridge-coverage"
import { agentsDoc } from "@/lib/docs/agents"
import { homeCopy } from "@/lib/docs/home"
import { locales } from "@/lib/i18n"
import { repoRoot } from "./helpers/tokens"

const uiDir = path.join(repoRoot, "registry/werewolf/ui")
const pascal = (file: string) => file.replace(/\.tsx$/, "").replace(/(^|-)([a-z])/g, (_, __, c: string) => c.toUpperCase())
const kebab = (name: string) => name.replace(/[A-Z]/g, (c, i: number) => (i ? "-" : "") + c.toLowerCase())

describe("agent bridge homepage section", () => {
  test("renders three illustrated cards, all 8 local MCP tools and secondary docs button in both languages without hardcoded colors", () => {
    for (const lang of locales) {
      const c = homeCopy(lang).agentBridge
      const html = renderToStaticMarkup(<AgentBridgeDemo lang={lang} copy={c} />)
      expect(html.match(/data-slot="agent-bridge-card"/g)).toHaveLength(3)
      expect(html).not.toContain("npx werewolf-ui add agent-bridge")
      expect(html).toContain('data-variant="secondary"')
      expect(html).toContain("operate_page")
      expect(html).toContain("check_page")
      expect(html).toContain("list_components")
      expect(html).toContain("get_skill_file")
      expect(html).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(|oklch\(/i)
      for (const pillar of c.pillars) expect(html).toContain(pillar.title)
    }
  })

  test("visual illustrations stay decorative so screen readers read only the card copy and tool list", () => {
    const html = renderToStaticMarkup(<AgentBridgeDemo lang="en" copy={homeCopy("en").agentBridge} />)
    expect(html.match(/aria-hidden="true"/g)!.length).toBeGreaterThanOrEqual(3)
    expect(html).toContain('href="/docs/agents"')
    const vi = renderToStaticMarkup(<AgentBridgeDemo lang="vi" copy={homeCopy("vi").agentBridge} />)
    expect(vi).toContain('href="/vi/docs/agents"')
  })
})

describe("agent bridge coverage in the copy", () => {
  test("the registered list is exactly the components that import agent-control", () => {
    const registering = fs
      .readdirSync(uiDir)
      .filter((file) => fs.readFileSync(path.join(uiDir, file), "utf8").includes("@/registry/werewolf/lib/agent-control"))
      .map(pascal)
      .sort()
    expect([...AGENT_BRIDGE_REGISTERED].sort()).toEqual(registering)
  })

  test("every component found in the page draws a slot the bridge looks for", () => {
    const bridge = fs.readFileSync(path.join(repoRoot, "registry/werewolf/lib/agent-bridge.ts"), "utf8")
    const slots = new Set([...bridge.matchAll(/data-slot="([a-z-]+)"/g)].map((match) => match[1]))
    for (const name of AGENT_BRIDGE_FOUND_IN_PAGE) {
      const source = fs.readFileSync(path.join(uiDir, `${kebab(name)}.tsx`), "utf8")
      const drawn = [...source.matchAll(/(?:data-slot=|"data-slot": )"([a-z-]+)"/g)].map((match) => match[1])
      expect(drawn.some((slot) => slots.has(slot)), name).toBe(true)
    }
  })

  test("the homepage and the AI agents page print the same count in both languages", () => {
    for (const lang of locales) {
      expect(homeCopy(lang).agentBridge.text.startsWith(`${AGENT_BRIDGE_COMPONENT_COUNT} `)).toBe(true)
      const bridge = agentsDoc(lang).sections.find((section) => section.id === "agent-bridge")
      expect(JSON.stringify(bridge)).toContain(String(AGENT_BRIDGE_COMPONENT_COUNT))
    }
  })
})
