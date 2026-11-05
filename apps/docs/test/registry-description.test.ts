import fs from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"

import { registryDescription, relatedRegistries } from "@/lib/registry-description.mjs"
import { SITE_URL } from "@/lib/site-url.mjs"
import { GET } from "@/app/api/registry-description/route"
import { repoRoot } from "./helpers/tokens"

describe("the site's registry description", () => {
  test("related registries come from a comma-separated variable, empty when it is unset", () => {
    expect(relatedRegistries(undefined)).toEqual([])
    expect(relatedRegistries("")).toEqual([])
    expect(relatedRegistries(" https://a.example/lib/ , https://b.example ")).toEqual(["https://a.example/lib", "https://b.example"])
  })

  test("only plain https base URLs are kept, without duplicates, at most ten", () => {
    const value = ["http://plain.example", "https://user:pass@c.example", "https://q.example/?x=1", "https://f.example/#a", "not a url", "https://a.example", "https://a.example/"].join(",")
    expect(relatedRegistries(value)).toEqual(["https://a.example"])
    const many = Array.from({ length: 15 }, (_, i) => `https://r${i}.example`).join(",")
    expect(relatedRegistries(many)).toHaveLength(10)
  })

  test("the description names the bundled namespace and its item URL, has no index and no sign-in", () => {
    const description = registryDescription({ WEREWOLF_RELATED_REGISTRIES: "https://a.example" })
    expect(description).toEqual({ schemaVersion: 1, namespace: "@werewolf", url: `${SITE_URL}/r/{name}.json`, related: ["https://a.example"] })
    expect(registryDescription({}).related).toEqual([])
  })

  test("the route reads the variable on each request and answers JSON", async () => {
    const before = process.env.WEREWOLF_RELATED_REGISTRIES
    try {
      process.env.WEREWOLF_RELATED_REGISTRIES = "https://b.example"
      const response = await GET()
      expect(response.headers.get("content-type")).toMatch(/^application\/json/)
      expect((await response.json()).related).toEqual(["https://b.example"])
      delete process.env.WEREWOLF_RELATED_REGISTRIES
      expect((await (await GET()).json()).related).toEqual([])
    } finally {
      if (before === undefined) delete process.env.WEREWOLF_RELATED_REGISTRIES
      else process.env.WEREWOLF_RELATED_REGISTRIES = before
    }
  })

  test("the well-known path is rewritten to the route", () => {
    const config = fs.readFileSync(path.join(repoRoot, "apps/docs/next.config.mjs"), "utf8")
    expect(config).toContain("{ source: '/.well-known/werewolf-registry.json', destination: '/api/registry-description' }")
  })
})
