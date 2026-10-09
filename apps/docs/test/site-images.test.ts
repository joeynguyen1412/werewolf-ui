// Images on the docs site never pop in: a raster image goes through next/image with placeholder="blur" (a blurred
// copy made at build time), and demos use the registry Image or Avatar, which handle their own loading. A plain <img>
// in the site's own code would show an empty box and then pop, so this test fails on one.
import fs from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"

const root = path.resolve(import.meta.dirname, "..")
const files = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    return e.isDirectory() ? files(p) : /\.tsx?$/.test(e.name) ? [p] : []
  })
const siteFiles = ["app", "components", "lib"].flatMap((d) => files(path.join(root, d)))

describe("site images", () => {
  test("no plain <img> in the site's own code", () => {
    const offenders = siteFiles.filter((f) => /<img[\s>]/.test(fs.readFileSync(f, "utf8"))).map((f) => path.relative(root, f))
    expect(offenders).toEqual([])
  })

  test("every next/image of a raster file uses the blurred placeholder", () => {
    const offenders = siteFiles.flatMap((f) => {
      const src = fs.readFileSync(f, "utf8")
      if (!src.includes('from "next/image"')) return []
      const tags = src.match(/<Image\b[^>]*>/g) ?? []
      return tags.filter((t) => !/placeholder="blur"/.test(t)).map((t) => `${path.relative(root, f)}: ${t}`)
    })
    expect(offenders).toEqual([])
  })
})
