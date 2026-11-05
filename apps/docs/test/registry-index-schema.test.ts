import fs from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"
import Ajv2020 from "ajv/dist/2020.js"

import { repoRoot } from "./helpers/tokens"

const read = (file: string) => JSON.parse(fs.readFileSync(path.join(repoRoot, file), "utf8"))
const schema = read("components/registry-index.schema.json")
const recipeSchema = read("components/screen-recipe.schema.json")
const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema)

const screen = {
  name: "team-members",
  kind: "screen",
  title: "Team members",
  summary: "A settings page that lists the people in a workspace, their roles and pending invites.",
  useWhen: ["manage team members and roles", "invite people to a workspace"],
  avoidWhen: ["edit my own profile"],
  item: "settings",
  preview: { image: "https://registry.example/previews/team-members.png" },
  usage: { api: "<SettingsApp />", example: "import { SettingsApp } from \"@/components/settings-app\"\n\nexport default function Page() {\n  return <SettingsApp />\n}" },
  needs: { client: true, npm: [] },
  access: "key",
  guide: "https://registry.example/guides/settings",
  recipe: { shell: "sidebar", regions: [{ region: "list", components: ["table", "avatar"] }] },
}

const effect = {
  name: "glow",
  kind: "effect",
  title: "Glow",
  summary: "A soft pool of color under an element.",
  useWhen: ["make the main button stand out on a landing page"],
  item: "effects",
  usage: { api: "data-glow=\"strong\"", example: "<Button data-glow>Get started</Button>" },
  needs: { client: false, npm: [] },
  access: "key",
  appliesTo: "attribute",
  reducedMotion: "The glow holds still.",
  forcedColors: "The glow is hidden.",
}

const motion = {
  ...effect,
  name: "swipe-stack",
  kind: "motion",
  title: "Swipe stack",
  item: "motion-spring",
  usage: { api: "<SwipeStack items={cards} />", example: "<SwipeStack items={cards} onSwipe={remove} />" },
  needs: { client: true, npm: ["motion"] },
  appliesTo: "component",
}

const index = (entries: unknown[]) => ({ schemaVersion: 1, namespace: "@acme", updated: "2026-11-05T00:00:00Z", entries })
const errorsOf = (value: unknown) => (validate(value) ? [] : (validate.errors ?? []).map((error) => `${error.instancePath} ${error.message}`))
const without = (value: Record<string, unknown>, key: string) => Object.fromEntries(Object.entries(value).filter(([name]) => name !== key))

describe("registry index schema", () => {
  test("accepts an index with a screen, an effect and a motion entry", () => {
    expect(errorsOf(index([screen, effect, motion]))).toEqual([])
  })

  test("accepts a block listed as a screen whose recipe lists the shells it fits", () => {
    expect(errorsOf(index([{ ...screen, recipe: { shells: ["sidebar", "topbar"], layout: "state", regions: [{ region: "content", components: ["empty-state"] }] } }]))).toEqual([])
  })

  test("several entries can share one item", () => {
    expect(errorsOf(index([effect, { ...effect, name: "aurora", title: "Aurora" }]))).toEqual([])
  })

  test("the envelope is closed and versioned", () => {
    expect(errorsOf({ ...index([]), schemaVersion: 2 })).not.toEqual([])
    expect(errorsOf(without(index([]), "namespace"))).not.toEqual([])
    expect(errorsOf({ ...index([]), namespace: "acme" })).not.toEqual([])
    expect(errorsOf({ ...index([]), extra: true })).not.toEqual([])
  })

  test("every entry names the item that installs it, its usage, its needs and its access", () => {
    for (const key of ["name", "kind", "title", "summary", "useWhen", "item", "usage", "needs", "access"]) {
      expect(errorsOf(index([without(screen, key)])), key).not.toEqual([])
    }
    expect(errorsOf(index([{ ...screen, unknown: 1 }]))).not.toEqual([])
    expect(errorsOf(index([{ ...screen, kind: "page" }]))).not.toEqual([])
    expect(errorsOf(index([{ ...screen, access: "free" }]))).not.toEqual([])
    expect(errorsOf(index([{ ...screen, usage: { api: "x" } }]))).not.toEqual([])
    expect(errorsOf(index([{ ...screen, needs: { client: "yes", npm: [] } }]))).not.toEqual([])
  })

  test("a screen carries a recipe and no effect fields; effects and motion the reverse", () => {
    expect(errorsOf(index([without(screen, "recipe")]))).not.toEqual([])
    expect(errorsOf(index([{ ...screen, appliesTo: "attribute" }]))).not.toEqual([])
    expect(errorsOf(index([{ ...effect, recipe: screen.recipe }]))).not.toEqual([])
    expect(errorsOf(index([without(effect, "appliesTo")]))).not.toEqual([])
    expect(errorsOf(index([without(motion, "reducedMotion")]))).not.toEqual([])
    expect(errorsOf(index([{ ...effect, appliesTo: "mixin" }]))).not.toEqual([])
  })

  test("a recipe uses one shell or a list of shells, never both", () => {
    expect(errorsOf(index([{ ...screen, recipe: { ...screen.recipe, shells: ["sidebar"] } }]))).not.toEqual([])
    expect(errorsOf(index([{ ...screen, recipe: { regions: screen.recipe.regions } }]))).not.toEqual([])
  })

  test("shells and layouts are the closed lists of the screen recipe schema", () => {
    expect(schema.$defs.shell.enum).toEqual(recipeSchema.$defs.shell.enum)
    expect(schema.$defs.recipe.properties.layout.enum).toEqual(recipeSchema.properties.layout.enum)
    expect(errorsOf(index([{ ...screen, recipe: { ...screen.recipe, shell: "dashboard" } }]))).not.toEqual([])
  })

  test("preview and guide links are https", () => {
    expect(errorsOf(index([{ ...screen, guide: "http://registry.example/guide" }]))).not.toEqual([])
    expect(errorsOf(index([{ ...screen, preview: { image: "javascript:alert(1)" } }]))).not.toEqual([])
  })
})
