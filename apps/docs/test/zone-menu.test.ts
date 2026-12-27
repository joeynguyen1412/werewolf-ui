import { describe, expect, test, vi } from "vitest"

import { fetchZoneMenu, parseZoneMenu } from "@/lib/zone-menu"

const file = (overrides: Record<string, unknown> = {}) => ({
  schemaVersion: 1,
  langs: {
    en: {
      all: { title: "All Pro resources", href: "/pro/library" },
      kinds: [
        {
          id: "screens",
          label: "Screens",
          all: { title: "All Screens", href: "/pro/screens" },
          groups: [{ label: "Finance", items: [{ title: "Cash health", href: "/pro/screens/cash-health" }] }],
        },
      ],
    },
    vi: {
      all: { title: "Tất cả tài nguyên Pro", href: "/pro/vi/library" },
      kinds: [
        { id: "screens", label: "Màn hình", all: { title: "Tất cả Màn hình", href: "/pro/vi/screens" }, groups: [] },
      ],
    },
  },
  ...overrides,
})

describe("parseZoneMenu", () => {
  test("reads one language of the zone's menu", () => {
    const menu = parseZoneMenu(file(), "en")
    expect(menu?.all.href).toBe("/pro/library")
    expect(menu?.kinds[0].groups[0].items[0]).toEqual({ title: "Cash health", href: "/pro/screens/cash-health" })
    expect(parseZoneMenu(file(), "vi")?.kinds[0].label).toBe("Màn hình")
  })

  test("keeps the other names of a link for search, and refuses a list that is not text", () => {
    const named = file()
    Object.assign(named.langs.en.kinds[0].groups[0].items[0], { keywords: ["Cash flow", "Invoices"] })
    expect(parseZoneMenu(named, "en")?.kinds[0].groups[0].items[0].keywords).toEqual(["Cash flow", "Invoices"])
    for (const keywords of ["Cash flow", [1], Array(41).fill("x")]) {
      Object.assign(named.langs.en.kinds[0].groups[0].items[0], { keywords })
      expect(parseZoneMenu(named, "en")).toBeNull()
    }
  })

  test("refuses anything that is not a plain path inside the zone", () => {
    for (const href of ["https://evil.example/pro", "//evil.example/pro", "/docs/tokens", "/pro/../docs", "/pro\\x", "javascript:alert(1)", "/pro/a?b=1"]) {
      const bad = file()
      bad.langs.en.kinds[0].groups[0].items[0].href = href
      expect(parseZoneMenu(bad, "en"), href).toBeNull()
    }
  })

  test("refuses a wrong version, a missing language, empty kinds and oversized text", () => {
    expect(parseZoneMenu(file({ schemaVersion: 2 }), "en")).toBeNull()
    expect(parseZoneMenu({ schemaVersion: 1, langs: {} }, "en")).toBeNull()
    expect(parseZoneMenu(null, "en")).toBeNull()
    const empty = file()
    empty.langs.en.kinds = []
    expect(parseZoneMenu(empty, "en")).toBeNull()
    const long = file()
    long.langs.en.kinds[0].label = "x".repeat(500)
    expect(parseZoneMenu(long, "en")).toBeNull()
  })
})

describe("fetchZoneMenu", () => {
  test("is null without the zone, and does not call out", async () => {
    const fetcher = vi.spyOn(globalThis, "fetch")
    expect(await fetchZoneMenu("en", {})).toBeNull()
    expect(fetcher).not.toHaveBeenCalled()
    fetcher.mockRestore()
  })

  test("asks the zone origin for /pro/menu.json and parses the answer", async () => {
    const fetcher = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json(file()))
    const menu = await fetchZoneMenu("en", { WEREWOLF_PRO_ORIGIN: "https://zone.example/" })
    expect(String(fetcher.mock.calls[0][0])).toBe("https://zone.example/pro/menu.json")
    expect(menu?.kinds[0].id).toBe("screens")
    fetcher.mockRestore()
  })

  test("is null when the zone is down, answers an error, or sends something else", async () => {
    const env = { WEREWOLF_PRO_ORIGIN: "https://zone.example" }
    const fetcher = vi.spyOn(globalThis, "fetch")
    fetcher.mockRejectedValueOnce(new Error("offline"))
    expect(await fetchZoneMenu("en", env)).toBeNull()
    fetcher.mockResolvedValueOnce(new Response("nope", { status: 500 }))
    expect(await fetchZoneMenu("en", env)).toBeNull()
    fetcher.mockResolvedValueOnce(Response.json({ hello: "world" }))
    expect(await fetchZoneMenu("en", env)).toBeNull()
    fetcher.mockRestore()
  })
})
