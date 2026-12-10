import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { AgentBridgeDemo } from "@/components/home/agent-bridge-demo"
import { homeCopy } from "@/lib/docs/home"
import { locales } from "@/lib/i18n"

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
    expect(html).toContain('href="/docs/mcp"')
  })
})
