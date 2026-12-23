import { mkdir, mkdtemp, readFile, readdir, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

import { nightlyCheck, sitemapPages } from "../scripts/nightly-render-check.mjs"
import { buildReport, changedPaths, markdown, placesOf, type Finding, type Known, type Look } from "../scripts/nightly-render-report.mjs"
import committedKnown from "../scripts/nightly-render-known.json"
import { VIEWS } from "../../../packages/cli/src/render-check.mjs"

const target = (where = 'a "Home"', note = "120x20px, needs 44px"): Finding => ({ name: "small-target", where, note })
const look = (byPath: Record<string, Finding[]>, view = "phone"): Look[] =>
  Object.entries(byPath).flatMap(([path, findings]) => ["dark", "light"].map((theme) => ({ path, view, theme, findings })))
const run = { commit: "abc1234def", startedAt: "2026-12-24T18:23:00.000Z", finishedAt: "2026-12-24T19:10:00.000Z", url: "https://example.com/run" }
const report = (first: Look[], options: { second?: Look[]; previous?: ReturnType<typeof buildReport> | null; known?: Known[]; paths?: string[] } = {}) =>
  buildReport({ first, second: options.second ?? first, previous: options.previous ?? null, known: options.known ?? [], paths: options.paths ?? ["/", "/a", "/b"], run })
const quiet = { "/": [], "/a": [], "/b": [] }

describe("what counts as a new fault", () => {
  it("reports one fault for a control that fails on several pages and in both themes", () => {
    const { faults, counts } = report(look({ ...quiet, "/": [target()], "/a": [target()] }))
    expect(counts.new).toBe(1)
    expect(faults[0]).toMatchObject({ state: "new", name: "small-target", where: 'a "Home"' })
    expect(faults[0].places.map((p) => [p.path, p.view, p.themes])).toEqual([["/", "phone", ["dark", "light"]], ["/a", "phone", ["dark", "light"]]])
  })

  it("makes one fault of a grid of the same control, whatever each one is called", () => {
    const cell = (name: string, size = 36): Finding => ({ name: "small-target", where: `button[data-slot=emoji-picker-item] "${name}"`, note: `${size}x${size}px, needs 44px` })
    const night = look({ "/": [cell("rocket"), cell("tulip")], "/a": [cell("rocket", 18)] })
    const first = report(night, { paths: ["/", "/a"] })
    expect(first.counts.new).toBe(1)
    expect(first.faults[0].where).toBe("button[data-slot=emoji-picker-item]")
    expect(markdown(first)).toMatch(/phone: 36x36px, needs 44px; 18x18px, needs 44px\. 2 controls, such as `"rocket"`, on \[\/\]/)
    const next = report([...night, ...look({ "/b": [cell("rocket")] })], { previous: first })
    expect(next.faults).toMatchObject([{ state: "wider" }])
    expect(next.faults[0].places.filter((p) => p.new).map((p) => p.path)).toEqual(["/b"])
  })

  it("keeps two Buttons apart, because their data-slot does not say which control they are", () => {
    const button = (label: string): Finding => ({ name: "small-target", where: `button[data-slot=button] "${label}"`, note: "31x15px, needs 24px" })
    expect(report(look({ ...quiet, "/": [button("Increase")], "/a": [button("Close")] })).faults.map((f) => f.where)).toEqual(['button[data-slot=button] "Close"', 'button[data-slot=button] "Increase"'])
  })

  it("keeps last night's fault open with its first date, and out of the news", () => {
    const nights = look({ ...quiet, "/": [target()] })
    const previous = report(nights)
    const next = buildReport({ first: nights, second: [], previous, known: [], paths: ["/"], run: { ...run, finishedAt: "2026-12-25T19:10:00.000Z" } })
    expect(next.news).toBe(false)
    expect(next.faults[0]).toMatchObject({ state: "open", since: "2026-12-24" })
  })

  it("is news again when an open fault reaches another page", () => {
    const previous = report(look({ ...quiet, "/": [target()] }))
    const next = report(look({ ...quiet, "/": [target()], "/b": [target()] }), { previous })
    expect(next.news).toBe(true)
    expect(next.faults[0].state).toBe("wider")
    expect(next.faults[0].places.filter((p) => p.new).map((p) => p.path)).toEqual(["/b"])
  })

  it("does not count a finding that the second look does not see, but lists it", () => {
    const next = report(look({ ...quiet, "/": [target()] }), { second: look({ "/": [] }) })
    expect(next.news).toBe(false)
    expect(next.faults).toEqual([])
    expect(next.unconfirmed).toHaveLength(1)
  })

  it("treats a date or a count inside a label as the same control on another night", () => {
    const previous = report(look({ "/": [target('button "Wednesday, December 23rd, 2026"')] }), { paths: ["/"] })
    const next = report(look({ "/": [target('button "Friday, January 1st, 2027"')] }), { previous, paths: ["/"] })
    expect(next.counts).toMatchObject({ new: 0, open: 1, fixed: 0 })
  })

  it("keeps two different animations on one kind of element apart", () => {
    const moving = (note: string): Finding => ({ name: "reduced-motion", where: "div", note })
    const previous = report(look({ "/": [moving("width still animates")] }), { paths: ["/"] })
    const next = report(look({ "/": [moving("width still animates"), moving("translate still animates")] }), { previous, paths: ["/"] })
    expect(next.counts).toMatchObject({ new: 1, open: 1 })
  })
})

describe("what counts as fixed", () => {
  const previous = report(look({ ...quiet, "/a": [target()] }))

  it("lists a fault that both looks no longer see", () => {
    const next = report(look(quiet), { second: look({ "/a": [] }), previous })
    expect(next.counts).toMatchObject({ open: 0, fixed: 1 })
    expect(next.fixed[0].where).toBe('a "Home"')
  })

  it("keeps it open when only one look misses it", () => {
    const next = report(look(quiet), { second: look({ "/a": [target()] }), previous })
    expect(next.counts).toMatchObject({ open: 1, fixed: 0 })
  })

  it("keeps it open when its page did not load", () => {
    const down = look({ ...quiet, "/a": [{ name: "page-load", where: "page", note: "timed out" }] })
    const next = report(down, { previous })
    expect(next.counts).toMatchObject({ new: 1, open: 1, fixed: 0 })
  })
})

it("reads a report from before faults were grouped, when a place had no control of its own", () => {
  const night = look({ ...quiet, "/": [target()] })
  const previous = report(night)
  const old = { ...previous, faults: previous.faults.map((fault) => ({ ...fault, note: target().note, places: fault.places.map(({ where: _w, note: _n, ...place }) => place) })) } as unknown as typeof previous
  expect(report(night, { previous: old }).counts).toMatchObject({ new: 0, open: 1, fixed: 0 })
})

describe("known findings", () => {
  const known: Known = { paths: ["/"], views: ["phone"], name: "small-target", where: 'a "Home"', notes: ["120x20px, needs 44px"], reason: "On purpose", added: "2026-12-24" }

  it("hides exactly the listed one, and says so", () => {
    const next = report(look({ ...quiet, "/": [target()], "/a": [target()] }), { known: [known] })
    expect(next.faults[0].places.map((p) => p.path)).toEqual(["/a"])
    expect(next.known).toEqual([known])
    expect(next.staleKnown).toEqual([])
  })

  it("stops hiding it once its size changes, and names the entry that no longer matches", () => {
    const next = report(look({ ...quiet, "/": [target('a "Home"', "120x12px, needs 44px")] }), { known: [known] })
    expect(next.counts.new).toBe(1)
    expect(next.staleKnown).toEqual([known])
  })

  it("can name a kind of control, and leave the size open", () => {
    const { notes: _, ...anySize } = known
    const dot = (label: string, note: string): Finding => ({ name: "small-target", where: `button[data-slot=dot] "${label}"`, note })
    const next = report(look({ ...quiet, "/": [dot("One", "8x8px"), dot("Two", "9x9px"), target()] }), { known: [{ ...anySize, where: "button[data-slot=dot]" }] })
    expect(next.faults.map((f) => f.where)).toEqual(['a "Home"'])
  })

  it("does not call an open fault fixed on the night it is added to the list", () => {
    const night = look({ ...quiet, "/": [target()] })
    const next = report(night, { previous: report(night), known: [known] })
    expect(next.counts).toMatchObject({ new: 0, open: 0, fixed: 0, known: 1 })
  })

  it("has a reason, a date and a real width for every committed entry", () => {
    for (const entry of committedKnown as Known[]) {
      expect(entry.reason.length, entry.where).toBeGreaterThan(10)
      expect(entry.added).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(entry.paths.length).toBeGreaterThan(0)
      expect(entry.views.length).toBeGreaterThan(0)
      for (const view of entry.views) expect(VIEWS.map((v) => v.name)).toContain(view)
      for (const field of ["name", "where"] as const) expect(entry[field], field).toBeTruthy()
    }
  })
})

it("looks again only at pages with something new or something gone", () => {
  const previous = report(look({ "/": [target()], "/a": [target()], "/b": [] }))
  expect(changedPaths(previous, placesOf(look({ "/": [target()], "/a": [], "/b": [target()] })), [])).toEqual(["/a", "/b"])
})

it("writes a page with the picture of each new fault and a plain line for a quiet night", () => {
  const next = report(look({ ...quiet, "/": [target()] }))
  next.faults[0].picture = "pictures/01-small-target.png"
  const page = markdown(next)
  expect(page).toContain("**1 new**")
  expect(page).toContain("![small-target](pictures/01-small-target.png)")
  expect(page).toContain("https://www.werewolf-ui.dev/")
  expect(markdown(report(look(quiet)))).toContain("Nothing new")
  expect(page).not.toContain("\u2014")
})

it("reads the pages to check from the sitemap, without the ones another app serves", () => {
  const xml = ["", "/vi", "/docs/cli", "/pro/pricing", "/pro/vi/pricing", "/pro/license", "/vi/pro/license"]
    .map((path) => `<url><loc>https://www.werewolf-ui.dev${path}</loc></url>`).join("")
  expect(sitemapPages(xml)).toEqual(["/", "/vi", "/docs/cli", "/pro/license", "/vi/pro/license"])
})

it("lets only the publishing job write to the repository, from main, without running repository code", async () => {
  const workflow = await readFile(new URL("../../../.github/workflows/render-check.yml", import.meta.url), "utf8")
  const [check, publish] = workflow.split("\n  publish:\n")
  expect(check).toMatch(/^permissions:\n {2}contents: read$/m)
  expect(check).not.toContain("contents: write")
  expect(publish).toContain("if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main'")
  for (const forbidden of ["actions/checkout", "npm ", "npx ", "node "]) expect(publish).not.toContain(forbidden)
  expect(publish.match(/git push .*/g)).toEqual(['git push --force "$REMOTE" render-check:render-check'])
})

describe("the nightly run", () => {
  type OnPage = (shown: { page: unknown; view: string; theme: string; findings: Finding[] }) => Promise<void>
  type Fault = Record<string, Finding[] | Error>
  const site = "<loc>https://www.werewolf-ui.dev/</loc><loc>https://www.werewolf-ui.dev/a</loc>"

  // A browser page that only records what the run asks of it.
  const page = (shot: (path: string) => Promise<void>, hydrated = true) => ({
    viewportSize: () => ({ width: 390, height: 844 }),
    evaluate: async (fn: { name: string }) => (fn.name === "hydrated" ? hydrated : undefined),
    waitForTimeout: async () => {},
    screenshot: async ({ path }: { path: string }) => shot(path),
  })
  const canary = [{ name: "overflow", where: "page", note: "" }, target()]

  async function night(faults: Fault, { pages = site, status = 200, sees = canary, hydrated = true, previousDir }: { pages?: string; status?: number; sees?: Finding[]; hydrated?: boolean; previousDir?: string } = {}) {
    const out = await mkdtemp(join(tmpdir(), "nightly-test-"))
    const shots: string[] = []
    const looked: string[] = []
    let current = ""
    const check = async ({ urls: [url], onPage }: { urls: string[]; onPage?: OnPage }) => {
      const { port, pathname } = new URL(url)
      current = pathname
      const found = port === "3100" ? (faults[pathname] ?? []) : sees
      if (port === "3100") looked.push(pathname)
      if (found instanceof Error) throw found
      const screenshotsDir = await mkdtemp(join(tmpdir(), "nightly-shots-"))
      const results = []
      for (const theme of ["dark", "light"]) {
        const findings = found.map((f) => ({ ...f, box: { x: 0, y: 2000, width: 120, height: 20 } }))
        await onPage?.({ page: page((file) => writeFile(file, current).then(() => void shots.push(file)), hydrated), view: "phone", theme, findings })
        results.push({ url, view: "phone", theme, screenshot: "", findings: found })
      }
      return { screenshotsDir, pages: results }
    }
    const fetchPage = async (url: string) => new Response(url.endsWith("/sitemap.xml") ? pages : "", { status: url.endsWith("/sitemap.xml") ? 200 : status })
    const result = nightlyCheck({ base: "http://localhost:3100", out, previousDir, known: [], commit: "abc", runUrl: "", check, fetchPage, log: () => {} })
    return { out, shots, looked, result }
  }

  it("takes one picture of a new fault and writes the report beside it", async () => {
    const { out, shots, looked, result } = await night({ "/a": [target()] })
    const { faults, pages } = await result
    expect(pages).toBe(2)
    expect(faults[0].picture).toMatch(/^pictures\/small-target-[0-9a-f]{8}\.png$/)
    expect(shots).toEqual([join(out, faults[0].picture!)])
    expect(looked.sort()).toEqual(["/", "/a", "/a"])
    expect(JSON.parse(await readFile(join(out, "report.json"), "utf8")).counts.new).toBe(1)
    expect(await readdir(out)).toContain("README.md")
  })

  it("keeps the picture of a fault that is still open, and takes a new one on the page it spreads to", async () => {
    const before = await night({ "/a": [target(), target('a "Docs"')] })
    await before.result
    const after = await night({ "/": [target()], "/a": [target(), target('a "Docs"')] }, { previousDir: before.out })
    const { faults } = await after.result
    const shown = Object.fromEntries(await Promise.all(faults.map(async (f) => [`${f.state} ${f.where}`, await readFile(join(after.out, f.picture!), "utf8")])))
    expect(shown).toEqual({ 'wider a "Home"': "/", 'open a "Docs"': "/a" })
    expect(after.shots).toHaveLength(1)
  })

  it("refuses a last night it can't read", async () => {
    const previousDir = await mkdtemp(join(tmpdir(), "nightly-broken-"))
    await mkdir(join(previousDir, "pictures"))
    await expect((await night({}, { previousDir })).result).rejects.toThrow(/report\.json/)
  })

  it("reports a page that answers with an error", async () => {
    const pages = Array.from({ length: 20 }, (_, i) => `<loc>https://www.werewolf-ui.dev/p${i}</loc>`).join("")
    const { result } = await night({ "/p3": new Error("Cannot load") }, { pages })
    expect((await result).faults.map((f) => [f.name, f.places[0].path])).toEqual([["page-load", "/p3"]])
  })

  it("fails instead of reporting a clean night when the check can't be trusted", async () => {
    await expect((await night({}, { pages: "" })).result).rejects.toThrow(/sitemap/)
    await expect((await night({}, { status: 500 })).result).rejects.toThrow(/pages did not load/)
    await expect((await night({}, { hydrated: false })).result).rejects.toThrow(/pages did not load/)
    const blind = await night({}, { sees: [] })
    await expect(blind.result).rejects.toThrow(/does not see/)
    expect(await readdir(blind.out)).toEqual([])
  })
})
