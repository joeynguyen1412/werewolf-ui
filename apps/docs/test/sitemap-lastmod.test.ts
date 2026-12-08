import { describe, expect, test } from "vitest"

import { checkLastmod, daysBetween, LASTMOD_LAG_DAYS } from "@/lib/sitemap-lastmod-generate"

describe("checkLastmod", () => {
  test("the lag window is 3 days", () => {
    expect(LASTMOD_LAG_DAYS).toBe(3)
  })

  test("a squash-style newer git date on the same day or within 3 days passes", () => {
    expect(checkLastmod({ "/terms": "2026-12-03" }, { "/terms": "2026-12-03" })).toMatchObject({
      ok: true,
      failures: [],
    })
    expect(checkLastmod({ "/terms": "2026-12-03" }, { "/terms": "2026-12-06" })).toMatchObject({
      ok: true,
      failures: [],
    })
    expect(daysBetween("2026-12-06", "2026-12-03")).toBe(3)
  })

  test("a date that lags git by more than 3 days fails", () => {
    const result = checkLastmod({ "/terms": "2026-12-03" }, { "/terms": "2026-12-07" })
    expect(result.ok).toBe(false)
    expect(result.failures).toEqual([
      { path: "/terms", gitDate: "2026-12-07", jsonDate: "2026-12-03", lagDays: 4 },
    ])
  })

  test("a JSON date ahead of git does not fail", () => {
    expect(checkLastmod({ "/terms": "2026-12-10" }, { "/terms": "2026-12-03" })).toMatchObject({
      ok: true,
      failures: [],
    })
  })

  test("a URL in git but missing from the JSON fails only past the same 3-day window vs today", () => {
    expect(checkLastmod({}, { "/features": "2026-12-07" }, "2026-12-07")).toMatchObject({
      ok: true,
      failures: [],
    })
    expect(checkLastmod({}, { "/features": "2026-12-04" }, "2026-12-07")).toMatchObject({
      ok: true,
      failures: [],
    })
    const result = checkLastmod({}, { "/features": "2026-12-03" }, "2026-12-07")
    expect(result.ok).toBe(false)
    expect(result.failures).toEqual([
      { path: "/features", gitDate: "2026-12-03", jsonDate: null, lagDays: 4 },
    ])
  })
})
