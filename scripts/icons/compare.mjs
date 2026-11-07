import fs from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { chromium } from "playwright"

import { fetchIcon, parseSvg, readDrawnFile, repoRoot } from "./sync.mjs"

const outDir = path.join(repoRoot, "docs/evidence/2026-11-07-iconmcp-mapping")
const resolved = JSON.parse(fs.readFileSync(path.join(repoRoot, "scripts/icons/mapping-resolved.json"), "utf8"))

function elementsToSvg(elements) {
  return elements.map((element) => {
    const attrs = Object.entries(element.attrs).map(([key, value]) => `${key}="${String(value).replace(/"/g, "&quot;")}"`).join(" ")
    if (!element.children.length) return `<${element.tag}${attrs ? " " + attrs : ""}/>`
    return `<${element.tag}${attrs ? " " + attrs : ""}>${elementsToSvg(element.children)}</${element.tag}>`
  }).join("")
}

function drawingSvg(elements, size, filled = false) {
  const stroke = 1.25 * 16 / size
  return `<svg width="${size}" height="${size}" viewBox="0 0 16 16" fill="${filled ? "currentColor" : "none"}" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${elementsToSvg(elements)}</svg>`
}

async function tablerSvg(name, size) {
  const file = path.join(repoRoot, "node_modules", "@" + "tabler/icons-react", "dist/esm/icons", `${name}.mjs`)
  const mod = await import(pathToFileURL(file).href)
  const body = mod.__iconNode.map(([tag, attrs]) => {
    const rendered = Object.entries(attrs).filter(([key]) => key !== "key").map(([key, value]) => `${key}="${value}"`).join(" ")
    return `<${tag} ${rendered}/>`
  }).join("")
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
}

function loadDrawings() {
  const drawings = new Map()
  for (const file of ["registry/werewolf/lib/icons.tsx", "apps/docs/lib/icons.tsx"]) {
    const source = fs.readFileSync(path.join(repoRoot, file), "utf8")
    for (const entry of readDrawnFile(source)) drawings.set(entry.name, entry.elements)
  }
  return drawings
}

const drawings = loadDrawings()
const cache = new Map()

async function iconElements(name) {
  if (drawings.has(name)) return drawings.get(name)
  if (cache.has(name)) return cache.get(name)
  const elements = parseSvg(await fetchIcon(name))
  cache.set(name, elements)
  return elements
}

function pair(tabler, icon, size) {
  return `<span class="pair"><i>${tabler}</i><i>${icon}</i><small>Tabler</small><small>IconMCP</small></span>`
}

async function cell(row, size) {
  const tabler = await tablerSvg(row.tabler, size)
  const icon = drawingSvg(await iconElements(row.name), size)
  return `<figure><figcaption><code>${row.tabler}</code> <code>${row.name}</code></figcaption><div class="sizes">${pair(tabler, icon, 16)}${pair(await tablerSvg(row.tabler, 20), drawingSvg(await iconElements(row.name), 20), 20)}</div></figure>`
}

async function optionCell(tablerName, iconName) {
  const tabler = tablerName ? `${await tablerSvg(tablerName, 16)}${await tablerSvg(tablerName, 20)}` : ""
  const icon = `${drawingSvg(await iconElements(iconName), 16)}${drawingSvg(await iconElements(iconName), 20)}`
  return `<figure><figcaption><code>${tablerName || "no Tabler import"}</code> / <code>${iconName}</code></figcaption><div class="opt">${tabler}${icon}</div></figure>`
}

const sections = [
  ["circle-dot, picked radio-button-checked", [["IconCircleDot", "radio-button-checked"], ["IconCircleDot", "radio-button"], ["IconCircleDot", "arrow-right-circle-dot"]]],
  ["timeline, picked line-chart", [["IconTimeline", "line-chart"], ["IconTimeline", "timeline"], ["IconTimeline", "strategy-timeline"]]],
  ["dots, kept more-horizontal", [["IconDots", "more-horizontal"], ["IconDots", "page-dots"], ["IconDots", "ellipsis-circle"]]],
  ["selector, picked chevrons-up-down", [["IconSelector", "chevrons-up-down"], ["IconSelector", "chevron-up-down"], ["IconSelector", "caret-up-down"]]],
  ["Checklist, completed is circle-check", [["IconCircleDashed", "circle-dashed"], ["IconCircleCheck", "circle-check"], ["IconCheck", "check"]]],
  ["MessageActions, picked pushpin", [["IconPin", "pushpin"], ["IconPin", "pin"], ["IconPin", "message-pin"]]],
  ["corner square, closest until requested", [["IconBorderCornerSquare", "sharp"], ["IconBorderCornerSquare", "corner-up-right"]]],
  ["corner rounded, closest until requested", [["IconBorderCornerRounded", "square-rounded"], ["IconBorderCornerRounded", "corner-radius"]]],
  ["corner squircle, closest until requested", [["IconBorderCornerIos", "corner-radius"], ["IconBorderCornerIos", "square-rounded"]]],
  ["corner pill, closest until requested", [["IconBorderCornerPill", "pill"], ["IconBorderCornerPill", "corner-radius"]]],
  ["forms, picked select-box", [["IconForms", "select-box"], ["IconForms", "lead-form"], ["IconForms", "text-input"]]],
]

const outline = resolved.mapped.filter((row) => !row.filled)
let grid = ""
for (const row of outline) grid += await cell(row, 16)

let options = ""
for (const [title, pairs] of sections) {
  let cards = ""
  for (const [tablerName, name] of pairs) cards += await optionCell(tablerName, name)
  options += `<section><h2>${title}</h2><div class="grid">${cards}</div></section>`
}
const star = await iconElements("star")
const heart = await iconElements("heart")
options += `<section><h2>fill list</h2><div class="grid"><figure><figcaption>star</figcaption><div class="opt">${drawingSvg(star, 16)}${drawingSvg(star, 16, true)}${drawingSvg(star, 20)}${drawingSvg(star, 20, true)}</div></figure><figure><figcaption>heart</figcaption><div class="opt">${drawingSvg(heart, 16)}${drawingSvg(heart, 16, true)}${drawingSvg(heart, 20)}${drawingSvg(heart, 20, true)}</div></figure></div></section>`

const css = `
  body { margin: 0; font: 12px/1.3 ui-sans-serif, sans-serif; }
  h1, h2 { font-weight: 500; margin: 24px 16px 8px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; padding: 8px 16px 24px; }
  figure { margin: 0; padding: 8px; border: 1px solid var(--line); border-radius: 8px; }
  figcaption { margin-bottom: 8px; }
  code { font: 11px/1.3 ui-monospace, monospace; }
  .sizes, .opt, .pair { display: grid; grid-template-columns: auto auto; gap: 8px 12px; align-items: center; justify-content: start; }
  .pair { grid-template-rows: 24px auto; }
  small { color: var(--muted); }
  svg { display: block; }
`
function page(theme, title, inner) {
  const dark = theme === "dark"
  const bg = dark ? "#0a0a0c" : "#ffffff"
  const fg = dark ? "#f5f5f8" : "#171719"
  const muted = dark ? "#a4a4a8" : "#5d5d60"
  const line = dark ? "#262629" : "#e5e5e8"
  return `<!doctype html><html data-theme="${theme}"><head><meta charset="utf-8"><style>:root{--line:${line};--muted:${muted}} ${css} body{background:${bg};color:${fg}}</style></head><body><h1>${title}</h1>${inner}</body></html>`
}

fs.mkdirSync(outDir, { recursive: true })
const sheets = {
  "compare-dark.html": page("dark", "Tabler and IconMCP, 16px then 20px", `<div class="grid">${grid}</div>`),
  "compare-light.html": page("light", "Tabler and IconMCP, 16px then 20px", `<div class="grid">${grid}</div>`),
  "options-dark.html": page("dark", "Poor matches and the two state replacements", options),
  "options-light.html": page("light", "Poor matches and the two state replacements", options),
}
for (const [name, html] of Object.entries(sheets)) fs.writeFileSync(path.join(outDir, name), html)

const browser = await chromium.launch()
const shot = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })
for (const name of Object.keys(sheets)) {
  await shot.goto(pathToFileURL(path.join(outDir, name)).href)
  await shot.screenshot({ path: path.join(outDir, name.replace(".html", ".png")), fullPage: true })
  console.log(name)
}
await browser.close()
