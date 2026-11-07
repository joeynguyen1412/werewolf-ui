import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import test from "node:test"
import assert from "node:assert/strict"

import {
  ICONMCP_COPYRIGHT,
  LAYOUT,
  checkIcons,
  emitJsx,
  isSingleClosedShape,
  parseSvg,
  readDrawnFile,
  renderRegistry,
  resolveDrawings,
  syncIcons,
  tablerImportFiles,
  validateDrawing,
} from "./sync.mjs"

const PLUS = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><g><line x1="8" y1="2.75" x2="8" y2="13.25" stroke-linecap="round"/><line x1="2.75" y1="8" x2="13.25" y2="8"/></g></svg>`
const STAR = `<svg viewBox="0 0 16 16"><path d="M8 1.2 9.7 5.6 14.4 6.1 10.9 9.2 11.9 13.8 8 11.4 4.1 13.8 5.1 9.2 1.6 6.1 6.3 5.6 Z"/></svg>`
const OPEN = `<svg viewBox="0 0 16 16"><path d="M2 8 H14"/><path d="M8 2 V14"/></svg>`

test("validation rejects a disallowed element", () => {
  const elements = parseSvg(`<svg viewBox="0 0 16 16"><use href="#a" /></svg>`)
  assert.match(validateDrawing(elements), /disallowed element <use>/)
})

test("validation rejects a hex color", () => {
  const elements = parseSvg(`<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="4" fill="#fff"/></svg>`)
  assert.match(validateDrawing(elements), /#fff/)
})

test("validation rejects a wrong viewBox", () => {
  assert.throws(() => parseSvg(`<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="4"/></svg>`), /viewBox/)
})

test("validation rejects a fillable icon that is not one closed shape", () => {
  const elements = parseSvg(OPEN)
  assert.equal(isSingleClosedShape(elements), false)
  assert.match(validateDrawing(elements, { fillable: true }), /one closed shape/)
  assert.equal(validateDrawing(parseSvg(STAR), { fillable: true }), "")
})

test("JSX conversion renames hyphenated attributes", () => {
  const jsx = emitJsx(parseSvg(PLUS), 4)
  assert.match(jsx, /strokeLinecap="round"/)
  assert.doesNotMatch(jsx, /stroke-linecap/)
  const again = emitJsx(readDrawnFile(renderRegistry([{ export: "IconPlus", name: "plus", elements: parseSvg(PLUS) }]))[0].elements, 4)
  assert.equal(again, jsx)
})

test("a network failure keeps the committed drawing", async () => {
  const elements = parseSvg(PLUS)
  const manifest = [{ export: "IconPlus", name: "plus" }]
  const previous = new Map([["plus", elements]])
  const failed = await resolveDrawings(manifest, previous, async () => {
    throw new Error("offline")
  })
  assert.deepEqual(failed.changed, [])
  assert.match(failed.warnings[0], /kept the committed drawing/)
  assert.deepEqual(failed.entries[0].elements, elements)

  const invalid = await resolveDrawings(manifest, previous, async () => `<svg viewBox="0 0 24 24"><path d="M0 0Z"/></svg>`)
  assert.match(invalid.warnings[0], /viewBox/)
  assert.deepEqual(invalid.entries[0].elements, elements)
})

test("the generated module round-trips and carries the copyright line", () => {
  const source = renderRegistry([
    { export: "IconPlus", name: "plus", elements: parseSvg(PLUS) },
    { export: "IconStar", name: "star", fillable: true, elements: parseSvg(STAR) },
  ])
  assert.ok(source.includes(ICONMCP_COPYRIGHT))
  assert.doesNotMatch(source, /use client/)
  const read = readDrawnFile(source)
  assert.equal(read[1].fillable, true)
  assert.equal(renderRegistry(read.map((entry) => ({ ...entry, fillable: entry.fillable || undefined }))), source)
})

test("check reports an old icon import only when that assertion is on", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ww-icons-"))
  const registryDir = path.join(root, "registry/werewolf/lib")
  const docsDir = path.join(root, "apps/docs/lib")
  fs.mkdirSync(registryDir, { recursive: true })
  fs.mkdirSync(path.join(root, "registry/werewolf/ui"), { recursive: true })
  fs.mkdirSync(docsDir, { recursive: true })
  fs.writeFileSync(path.join(root, LAYOUT.registryManifest), JSON.stringify([
    { export: "IconPlus", name: "plus" },
    { export: "IconStar", name: "star", fillable: true },
  ], null, 2) + "\n")
  fs.writeFileSync(path.join(root, LAYOUT.docsManifest), "[]\n")
  const icons = {
    plus: PLUS,
    star: STAR,
  }
  await syncIcons({ root, getIcon: async (entry) => icons[entry.name] })
  const oldIcons = "@" + "tabler/icons-react"
  fs.writeFileSync(path.join(root, "registry/werewolf/ui/demo.tsx"), `import { IconPlus } from "${oldIcons}"\nexport const node = <IconStar filled />\n`)
  assert.deepEqual(await checkIcons({ root }), [])
  assert.deepEqual(tablerImportFiles(root), ["registry/werewolf/ui/demo.tsx"])
  assert.ok(checkIcons({ root, tabler: true }).some((error) => error.includes(oldIcons)))
  fs.writeFileSync(path.join(root, "registry/werewolf/ui/demo.tsx"), `export const node = <IconPlus className="fill-warning" filled />\n`)
  assert.ok(checkIcons({ root }).some((error) => error.includes("IconPlus")))
})
