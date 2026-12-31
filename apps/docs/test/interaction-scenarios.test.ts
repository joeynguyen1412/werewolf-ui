import { existsSync, readdirSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, test } from "vitest"

import { loadDoc } from "@/lib/docs"
import { docToMarkdown } from "@/lib/docs/markdown"
import { locales } from "@/lib/i18n"
import { ANGULAR_CHROMIUM, ANGULAR_SCENARIOS, SAMPLE_SCENARIO, SAMPLE_SOURCES, SCENARIO_COVERAGE, WEB_SCENARIOS } from "@/lib/interaction-scenarios"
import { angularPlays } from "./helpers/angular-scenarios"
import type { Scenario } from "./helpers/scenarios"

const root = resolve(__dirname, "../../..")
const list = (name: string): Scenario[] => JSON.parse(readFileSync(resolve(__dirname, `${name}-scenarios.json`), "utf8")).scenarios

describe("Interaction testing page", () => {
  test("names every scenario list", () => {
    const files = readdirSync(__dirname).filter((file) => file.endsWith("-scenarios.json"))
    const named = SCENARIO_COVERAGE.flatMap((row) => row.lists.map((name) => `${name}-scenarios.json`))
    expect(named.sort()).toEqual(files.sort())
  })

  test.each(SCENARIO_COVERAGE)("counts the $component scenarios", (row) => {
    const scenarios = row.lists.flatMap(list)
    expect({ web: scenarios.length, angular: scenarios.filter(angularPlays).length }).toEqual({ web: row.web, angular: row.angular })
  })

  test("names the lists Angular plays in Chromium, and counts them", () => {
    const examples = resolve(root, ".claude/skills/verify/playground/examples")
    const played = readdirSync(examples)
      .filter((file) => file.endsWith(".mjs"))
      .flatMap((file) => {
        const source = readFileSync(resolve(examples, file), "utf8")
        return /files: \[[^\]]*\.ts"/.test(source) ? [/\/([a-z-]+)-scenarios\.json/.exec(source)![1]!] : []
      })
    expect([...ANGULAR_CHROMIUM.lists].sort()).toEqual(played.sort())
    expect(ANGULAR_CHROMIUM.lists.flatMap(list).filter(angularPlays)).toHaveLength(ANGULAR_CHROMIUM.scenarios)
  })

  test("shows a scenario as it is written and describes scenarios that exist", () => {
    expect(list(SAMPLE_SCENARIO.list)).toContainEqual(SAMPLE_SCENARIO.scenario)
    for (const [file, name] of SAMPLE_SOURCES) expect(list(file).map((scenario) => scenario.name)).toContain(name)
  })

  test.each(locales)("links to files that exist and prints the counts (%s)", (lang) => {
    const markdown = docToMarkdown(loadDoc("interaction-testing", lang))
    const paths = [...markdown.matchAll(/github\.com\/joeynguyen1412\/werewolf-ui\/blob\/main\/([^)\s]+)/g)].map((match) => match[1]!)
    expect(paths.length).toBeGreaterThan(0)
    for (const path of paths) expect(existsSync(resolve(root, path)), path).toBe(true)
    for (const row of SCENARIO_COVERAGE) expect(markdown).toContain(`| ${row.component} | ${row.web} | ${row.web} | ${row.web} | ${row.angular} |`)
    expect(markdown).toContain(`| ${WEB_SCENARIOS} | ${WEB_SCENARIOS} | ${WEB_SCENARIOS} | ${ANGULAR_SCENARIOS} |`)
  })

  test("the README's round number is still true", () => {
    const claimed = /over (\d+) scenarios/.exec(readFileSync(resolve(root, "README.md"), "utf8"))
    expect(claimed).not.toBeNull()
    expect(WEB_SCENARIOS).toBeGreaterThan(Number(claimed![1]))
  })
})
