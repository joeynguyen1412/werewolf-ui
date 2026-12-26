import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync, statSync } from "node:fs"
import { test } from "node:test"

const root = new URL("../", import.meta.url)
const sourceText = readFileSync(new URL("src/werewolf-dot.json", root), "utf8")
const source = JSON.parse(sourceText)
const info = JSON.parse(readFileSync(new URL("fonts/build-info.json", root), "utf8"))

const rowsOf = (entry) => (Array.isArray(entry) ? entry : entry.rows)

function shape(entry) {
  const rows = rowsOf(entry)
  const top = Array.isArray(entry) || entry.top === undefined ? rows.length - 1 : entry.top
  return { rows, top, bottom: top - rows.length + 1, width: rows[0].length }
}

function checkRows(label, rows) {
  assert.ok(Array.isArray(rows) && rows.length > 0, `${label}: rows must be a non-empty array`)
  for (const row of rows) {
    assert.match(row, /^[#.]+$/, `${label}: only '#' (dot) and '.' (empty) are allowed`)
    assert.equal(row.length, rows[0].length, `${label}: every row must be as wide as the first`)
  }
}

test("every glyph, alternate and mark is a rectangle of dots and empty cells", () => {
  for (const [ch, entry] of Object.entries(source.glyphs)) checkRows(`glyph ${JSON.stringify(ch)}`, rowsOf(entry))
  for (const [name, alt] of Object.entries(source.alternates)) checkRows(`alternate ${name}`, alt.rows)
  for (const [ch, mark] of Object.entries(source.marks)) {
    for (const key of ["rows", "odd", "even"]) if (mark[key]) checkRows(`mark ${mark.name} ${key}`, mark[key])
  }
})

test("glyphs stay on the grid between the descender and one cell above the cap height", () => {
  const { capRows, descenderRows, cell = 1 } = source.font
  for (const [ch, entry] of Object.entries(source.glyphs)) {
    const s = shape(entry)
    // The horned letters and the logo mark reach one design cell above the cap height.
    const limit = capRows + cell - 1
    assert.ok(s.top <= limit, `${JSON.stringify(ch)} rises above row ${limit}`)
    assert.ok(s.bottom >= -descenderRows, `${JSON.stringify(ch)} drops below row ${-descenderRows}`)
  }
})

test("caps and figures sit on the baseline and reach the cap height", () => {
  for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789") {
    const s = shape(source.glyphs[ch])
    assert.equal(s.top, source.font.capRows - 1, `${ch} top`)
    assert.equal(s.bottom, 0, `${ch} bottom`)
  }
  for (const ch of "acemnorsuvwxz") {
    const s = shape(source.glyphs[ch])
    assert.equal(s.top, source.font.xRows - 1, `${ch} x-height`)
  }
})

test("every character in coverage is drawn or composed from a drawn base and known marks", () => {
  const drawn = new Set(Object.keys(source.glyphs))
  for (const entry of Object.values(source.glyphs)) for (const a of entry.alias ?? []) drawn.add(a)
  const marks = new Set(Object.keys(source.marks))
  for (const [set, chars] of Object.entries(source.coverage)) {
    for (const ch of chars) {
      if (drawn.has(ch) || marks.has(ch)) continue
      const nfd = ch.normalize("NFD")
      let resolved = false
      for (let k = nfd.length; k > 0 && !resolved; k--) {
        const head = nfd.slice(0, k).normalize("NFC")
        if (drawn.has(head)) {
          resolved = [...nfd.slice(k)].every((m) => marks.has(m))
          break
        }
      }
      assert.ok(resolved, `${set}: cannot draw ${ch} (U+${ch.codePointAt(0).toString(16).toUpperCase()})`)
    }
  }
})

test("the full Vietnamese alphabet is covered", () => {
  const letters = "aăâbcdđeêghiklmnoôơpqrstuưvxy"
  const tones = ["", "̀", "́", "̉", "̃", "̣"]
  const vowels = new Set("aăâeêioôơuưy")
  const all = new Set(Object.values(source.coverage).join(""))
  for (const base of letters + letters.toUpperCase()) {
    const marks = vowels.has(base.toLowerCase()) ? tones : [""]
    for (const tone of marks) {
      const ch = (base + tone).normalize("NFC")
      assert.ok(all.has(ch) || ch in source.glyphs, `missing ${ch}`)
    }
  }
})

test("the built font matches the glyph source and the build script", () => {
  const hash = (text) => createHash("sha256").update(text).digest("hex")
  assert.equal(info.source, hash(sourceText), "src/werewolf-dot.json changed: run `npm run build -w @werewolf-ui/font`")
  const builder = readFileSync(new URL("scripts/build.py", root))
  assert.equal(info.builder, hash(builder), "scripts/build.py changed: run `npm run build -w @werewolf-ui/font`")
  for (const [file, size] of Object.entries(info.files)) {
    assert.equal(statSync(new URL(`fonts/${file}`, root)).size, size, `fonts/${file} is not the file the build wrote`)
  }
})

test("the web font stays small", () => {
  // Every glyph is a composite of one dot, so the file grows with the number of dots, not with the outlines.
  assert.ok(info.files["WerewolfDot.woff2"] < 24_000, `WerewolfDot.woff2 is ${info.files["WerewolfDot.woff2"]} bytes`)
})

test("the web font has no color tables", () => {
  // Safari on iOS 27 draws every COLRv1 glyph as a filled rectangle, so the web font must be plain outlines.
  assert.ok(info.webTables.includes("glyf"))
  for (const table of ["COLR", "CPAL", "SVG ", "sbix", "CBDT"]) assert.ok(!info.webTables.includes(table), `${table} in WerewolfDot.woff2`)
})
