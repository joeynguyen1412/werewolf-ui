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
    expect(schema.$defs.shell.enum).toEqual(["sidebar", "topbar", "focus", "steps", "marketing", "mobile"])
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

describe("screen recipe platforms and the mobile shell", () => {
  const native = { ios: { file: "native/ios/Home.swift", symbol: "HomeScreen" }, android: { file: "native/android/Home.kt", symbol: "HomeScreen" } }
  const mobile = { ...screen, shell: "mobile", platforms: ["ios", "android"], native }

  test("accepts a mobile screen that ships on both native platforms with both entries", () => {
    expect(errorsOf(mobile)).toEqual([])
  })

  test("a platform listed in platforms needs its native entry", () => {
    expect(errorsOf({ ...mobile, native: { ios: native.ios } })).not.toEqual([])
    expect(errorsOf({ ...mobile, native: undefined })).not.toEqual([])
  })

  test("a native entry for a platform that is not listed is invalid", () => {
    expect(errorsOf({ ...mobile, platforms: ["ios"] })).not.toEqual([])
    expect(errorsOf({ ...mobile, platforms: ["ios"], native: { ios: native.ios } })).toEqual([])
    expect(errorsOf({ ...screen, native })).not.toEqual([])
  })

  test("the mobile shell never ships on web", () => {
    expect(errorsOf({ ...mobile, platforms: ["web", "ios"], native: { ios: native.ios } })).not.toEqual([])
    expect(errorsOf({ ...screen, shell: "mobile" })).not.toEqual([])
    expect(errorsOf({ ...screen, shell: "mobile", platforms: ["web"] })).not.toEqual([])
  })

  test("platforms is a unique, non-empty list of web, ios and android", () => {
    expect(errorsOf({ ...screen, platforms: [] })).not.toEqual([])
    expect(errorsOf({ ...screen, platforms: ["web", "web"] })).not.toEqual([])
    expect(errorsOf({ ...screen, platforms: ["windows"] })).not.toEqual([])
    expect(errorsOf({ ...screen, platforms: ["web"] })).toEqual([])
  })

  test("a recipe with no platforms validates as before, and a web screen can add native entries", () => {
    expect(errorsOf(screen)).toEqual([])
    expect(errorsOf({ ...screen, platforms: ["web", "ios"], native: { ios: native.ios } })).toEqual([])
  })

  test("a native entry has the same shape as entry", () => {
    expect(errorsOf({ ...mobile, native: { ...native, ios: { file: "Home.swift", symbol: "HomeScreen", extra: 1 } } })).not.toEqual([])
    expect(errorsOf({ ...mobile, native: { ...native, web: native.ios } })).not.toEqual([])
  })

  const phone = { file: "registry/blocks/settings/settings-phone.tsx", symbol: "SettingsPhone" }

  test("a web screen can name its phone view", () => {
    expect(errorsOf({ ...screen, phone })).toEqual([])
    expect(errorsOf({ ...screen, phone, platforms: ["web", "ios"], native: { ios: native.ios } })).toEqual([])
  })

  test("a phone view ships on web", () => {
    expect(errorsOf({ ...screen, phone, platforms: ["ios", "android"], native })).not.toEqual([])
  })

  test("the mobile shell has no phone view", () => {
    expect(errorsOf({ ...mobile, phone })).not.toEqual([])
  })

  test("a phone view has the same shape as entry", () => {
    expect(errorsOf({ ...screen, phone: { ...phone, extra: 1 } })).not.toEqual([])
    expect(errorsOf({ ...screen, phone: { file: phone.file } })).not.toEqual([])
  })

  test("DESIGN.md gives the mobile shell a web form below md", () => {
    const design = fs.readFileSync(path.join(repoRoot, "DESIGN.md"), "utf8")
    const section = design.slice(design.indexOf("### 9.10"), design.indexOf("## 10."))
    expect(section).toMatch(/`phone`/)
    expect(section).toMatch(/below md/)
  })

  test("DESIGN.md names the mobile shell", () => {
    const design = fs.readFileSync(path.join(repoRoot, "DESIGN.md"), "utf8")
    expect(design).toMatch(/^### 9\.10 Mobile app \(native\)$/m)
  })
})
