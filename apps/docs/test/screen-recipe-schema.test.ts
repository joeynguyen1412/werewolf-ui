import fs from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"
import Ajv2020 from "ajv/dist/2020.js"

import { repoRoot } from "./helpers/tokens"

const schema = JSON.parse(fs.readFileSync(path.join(repoRoot, "components/screen-recipe.schema.json"), "utf8"))
const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema)

const screen = {
  $schema: "../components/screen-recipe.schema.json",
  name: "team-members",
  title: "Team members",
  kind: "screen",
  registry: "settings",
  guide: "blocks/settings.md",
  entry: { file: "registry/blocks/settings/settings-app.tsx", symbol: "SettingsApp" },
  shell: "sidebar",
  useWhen: ["manage team members and roles", "invite people to a workspace"],
  avoidWhen: [{ intent: "edit my own profile", use: "account-profile" }, { intent: "audit log of member changes", use: null }],
  regions: [
    { region: "header", components: ["breadcrumb", "button"], size: "md" },
    { region: "list", components: ["input", "select", "table", "avatar", "badge", "dropdown-menu"], size: "sm" },
  ],
  fill: [
    { kind: "data", file: "registry/blocks/settings/settings-pages.tsx", symbol: "SAMPLE_MEMBERS", note: "Replace with the workspace members query." },
    { kind: "action", file: "registry/blocks/settings/settings-pages.tsx", symbol: "onInvite", note: "Send the invites through your API." },
  ],
  states: ["ready", "pending", "empty", "error"],
  data: { file: "registry/blocks/settings/settings-pages.tsx", symbols: ["SAMPLE_MEMBERS"], shape: "Member: id, name, email, role, status, lastActive." },
}

const errorsOf = (value: unknown) => (validate(value) ? [] : (validate.errors ?? []).map((error) => `${error.instancePath} ${error.message}`))

describe("screen recipe schema", () => {
  test("accepts a screen with one shell", () => {
    expect(errorsOf(screen)).toEqual([])
  })

  test("accepts a block that lists the shells it fits, with a layout", () => {
    const { shell: _shell, ...rest } = screen
    expect(errorsOf({ ...rest, kind: "block", shells: ["sidebar", "topbar"], layout: "state" })).toEqual([])
  })

  test("a screen declares exactly one shell and a block never declares one", () => {
    expect(errorsOf({ ...screen, shells: ["sidebar"] })).not.toEqual([])
    const { shell: _shell, ...withoutShell } = screen
    expect(errorsOf(withoutShell)).not.toEqual([])
    expect(errorsOf({ ...screen, kind: "block" })).not.toEqual([])
  })

  test("shells and layouts are closed lists: split and state are layouts, not shells", () => {
    expect(schema.$defs.shell.enum).toEqual(["sidebar", "topbar", "focus", "steps", "marketing"])
    expect(schema.properties.layout.enum).toEqual(["split", "state"])
    for (const shell of ["split", "state", "dashboard"]) expect(errorsOf({ ...screen, shell })).not.toEqual([])
    expect(errorsOf({ ...screen, layout: "grid" })).not.toEqual([])
  })

  test("every fill point names a kind, a source file, a symbol and a note", () => {
    expect(errorsOf({ ...screen, fill: [] })).not.toEqual([])
    expect(errorsOf({ ...screen, fill: [{ kind: "data", file: "data.json", symbol: "rows", note: "x" }] })).not.toEqual([])
    expect(errorsOf({ ...screen, fill: [{ kind: "data", file: "data.ts", symbol: "rows" }] })).not.toEqual([])
    expect(errorsOf({ ...screen, fill: [{ kind: "copy", file: "data.ts", symbol: "rows", note: "x", line: 3 }] })).not.toEqual([])
  })

  test("region sizes are the element size steps", () => {
    expect(errorsOf({ ...screen, regions: [{ region: "header", components: ["button"], size: "xs" }] })).not.toEqual([])
  })

  test("each shell that is not the app layout has its own layout table in DESIGN.md", () => {
    const design = fs.readFileSync(path.join(repoRoot, "DESIGN.md"), "utf8")
    expect(design).toMatch(/^### 9\.4 App layout$/m)
    expect(design).toMatch(/^### 9\.5 Focus layout$/m)
    expect(design).toMatch(/^### 9\.6 Marketing layout$/m)
  })
})
