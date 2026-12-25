import fs from "node:fs"
import path from "node:path"
import { beforeAll, describe, expect, test } from "vitest"
import { compile } from "@tailwindcss/node"

import { buildTokens, repoRoot } from "./helpers/tokens"

const docsRoot = path.join(repoRoot, "apps/docs")

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) return sourceFiles(p)
    return /\.(tsx?|vue|svelte|css)$/.test(e.name) ? [p] : []
  })
}

const registryFiles = sourceFiles(path.join(repoRoot, "registry"))
const docsFiles = ["app", "lib"].flatMap((d) => sourceFiles(path.join(docsRoot, d)))
const rel = (f: string) => path.relative(repoRoot, f)

/** Class candidates in a component: whitespace-separated words inside double-quoted strings, minus imports, comments and
 * quoted object keys such as the "destructive-soft" variant name. */
function classCandidates(source: string): string[] {
  const code = source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/^import .*$/gm, "")
    // data-slot values are names (card-header), not classes.
    .replace(/data-slot="[^"]*"|["']?data-slot["']?\s*:\s*["'][^"']*["']/g, "")
    // Toast positions (top-left, bottom-center) are prop values, not utility classes.
    .replace(/"(?:top|bottom)-(?:left|center|right)"/g, '""')
    // An autoComplete value (one-time-code, autocomplete in Vue) is a hint to the browser, not a class.
    .replace(/auto[Cc]omplete\s*=\s*\{?\s*"[^"]*"/g, "")
    // DOM selectors and attribute names are not utility classes.
    .replace(/\.(?:getAttribute|hasAttribute|matches)\("[^"]*"\)/g, "")
    // The selectors a sliding indicator measures from (useIndicatorBox's selected and items) are DOM selectors too.
    .replace(/\b(?:selected|items)\s*[:=]\s*\{?\s*(['"])(?:(?!\1).)*\1/g, "")
    // An inline cursor keyword (ew-resize) is a CSS value, not a utility class.
    .replace(/\.style\.cursor\s*=\s*"[^"]*"/g, "")
    // Custom property names set from script (style.setProperty("--x", ...)) are not utility classes.
    .replace(/\.(?:setProperty|removeProperty)\("--[^"]*"/g, "")
    // Inline styles hold token values, not utility classes.
    .replace(/\bstyle=\{\{[\s\S]*?\}\}/g, "")
  const strings = [...code.matchAll(/(^[ \t]*)?"([^"\n]*)"([ \t]*:)?/gm)].filter((m) => !(m[1] !== undefined && m[3])).map((m) => m[2])
  // Single-quoted and template strings too (cn('p-4'), `gap-2 ${x}`), read after the double-quoted ones are removed so
  // the quotes inside [class*='size-'] don't count. Template interpolations are dropped, not guessed.
  const rest = code.replace(/"[^"\n]*"/g, '""')
  for (const m of rest.matchAll(/'([^'\n]*)'|`([^`]*)`/g)) strings.push((m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, " "))
  return [...new Set(strings.flatMap((s) => s.split(/\s+/)))].filter((w) => /[-:]/.test(w) && !/^[@./]/.test(w))
}

let css = ""
let emptyLength = 0
beforeAll(async () => {
  const { tailwindCss } = await buildTokens()
  css = `@import "tailwindcss";\n@import "${tailwindCss}";`
  emptyLength = (await compile(css, { base: docsRoot, onDependency() {} })).build([]).length
}, 60_000)

/** Each class is compiled once: the React, Vue, Svelte and Angular versions of a component share most of theirs. */
const generated = new Map<string, Promise<boolean>>()

/** True when Tailwind emits CSS for the class. A fresh compiler for each class: build() is incremental. */
function generates(candidate: string) {
  let result = generated.get(candidate)
  if (!result) {
    result = compile(css, { base: docsRoot, onDependency() {} }).then((compiler) => compiler.build([candidate]).length > emptyLength)
    generated.set(candidate, result)
  }
  return result
}

describe.each(registryFiles.filter((f) => f.endsWith(".tsx")))("%s", (file) => {
  test("every class resolves against the Werewolf Tailwind theme", async () => {
    const source = fs.readFileSync(file, "utf8")
    const candidates = classCandidates(source)
    // A component that reuses another one's class strings (AlertDialog imports Dialog's, Pagination Button's variants)
    // only adds a few of its own.
    const reusesClasses = /^import \{[^}]*(?:ClassName|Variants)\b[^}]*\} from "@\/registry\/werewolf\/ui\//m.test(source)
    expect(candidates.length).toBeGreaterThan(reusesClasses ? 0 : 10)
    const unknown: string[] = []
    for (const c of candidates) if (!(await generates(c))) unknown.push(c)
    expect(unknown, `${rel(file)}: classes with no CSS (typo, removed Tailwind default, or wrong property for the token)`).toEqual([])
  }, 60_000)
})

test("the check rejects classes Werewolf removed or never had", async () => {
  for (const bad of ["bg-red-500", "text-white", "bg-black", "rounded-lg", "font-bold", "shadow-md", "bg-text-primary", "bg-overlay-hover", "text-background-page"]) {
    expect(await generates(bad), bad).toBe(false)
  }
  for (const good of ["bg-accent", "text-text-on-accent", "hover:overlay-hover", "h-element-md", "text-heading-1"]) {
    expect(await generates(good), good).toBe(true)
  }
}, 60_000)

const HARDCODED = [
  { name: "hex color", re: /#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{1,5})?\b(?![-\w])/ },
  { name: "color function", re: /\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color-mix|color|light-dark)\((?!\))/ },
  { name: "Tailwind palette class", re: /\b(?:bg|text|border(?:-[xytrblse])?|ring(?:-offset)?|inset-ring|inset-shadow|text-shadow|outline|fill|stroke|from|via|to|divide|placeholder|decoration|shadow|accent|caret)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b/ },
  { name: "dark: variant (tokens switch modes on their own)", re: /\bdark:[a-z[*&]/ },
]

// The docs header lets the page show through the solved thin material. This exact mix is the only color function allowed.
const HEADER_MATERIAL_TINT = "color-mix(in srgb, var(--color-background-material-thin), transparent 45%)"

function sourceForColorCheck(file: string, source: string) {
  if (!file.endsWith(`${path.sep}app${path.sep}globals.css`)) return source
  return source.replaceAll(HEADER_MATERIAL_TINT, "var(--color-background-material-thin)")
}

test("the hardcoded color check catches what agents write out of habit", () => {
  const hit = (src: string) => HARDCODED.some(({ re }) => re.test(src))
  for (const bad of ["#fff", "#1a1a1a", "#ffffff33", "bg-[#0a0a0a]", "rgb(0 0 0)", "rgba(0,0,0,.5)", "hsl(0 0% 0%)", "oklch(0.5 0.1 200)", "color-mix(in oklab, red, blue)", "color(display-p3 1 0 0)", "light-dark(white, black)", "bg-red-500", "text-white", "border-t-gray-200", "border-x-zinc-800", "ring-offset-white", "hover:bg-slate-50", "inset-shadow-black", "dark:bg-accent", "color-mix(in srgb, var(--color-background-material-thin), transparent 40%)"]) {
    expect(hit(bad), bad).toBe(true)
  }
  for (const good of ["bg-accent", "text-text-primary", "border-border-control", "ring-1", "text-heading-1", "#preview", "href=\"#install\"", "shadow-raised", "border-t", "to-transparent", "var(--color-background-material-thin)"]) {
    expect(hit(good), good).toBe(false)
  }
  expect(hit(sourceForColorCheck(path.join(docsRoot, "app/globals.css"), HEADER_MATERIAL_TINT))).toBe(false)
  expect(hit(sourceForColorCheck(path.join(docsRoot, "components/site-header-frame.tsx"), HEADER_MATERIAL_TINT))).toBe(true)
})

test("the docs header mixes the thin material so scrolled content shows through the blur", () => {
  const css = fs.readFileSync(path.join(docsRoot, "app/globals.css"), "utf8")
  expect(css).not.toMatch(/\[data-slot="site-header"\] \{\s*view-transition-name/)
  const start = css.indexOf('[data-slot="site-header-content"]')
  const header = css.slice(start, css.indexOf('@source "', start))
  expect(header.indexOf("view-transition-name: site-header;")).toBeGreaterThan(-1)
  expect(header.indexOf('[data-slot="site-header-material"]')).toBeGreaterThan(header.indexOf("view-transition-name"))
  expect(header).toContain(`background-color: ${HEADER_MATERIAL_TINT};`)
  expect(header).toContain("@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))")
  expect(header).toContain("background-color: var(--color-background-surface);")
  expect(header).toContain("@media (prefers-reduced-transparency: reduce)")
  expect(header).toContain("@media (forced-colors: active)")
  expect(header).toContain("background-color: Canvas;")
  expect(header).toContain("backdrop-filter: none;")
  expect(header).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
})

const COLOR_DATA = ["logo-data.ts", "flag-data.ts"].map((name) => path.join(repoRoot, "registry/werewolf/lib", name))

describe.each([...registryFiles, ...docsFiles].filter((f) => !COLOR_DATA.includes(f)))("%s", (file) => {
  test("hardcodes no colors", () => {
    const source = sourceForColorCheck(file, fs.readFileSync(file, "utf8"))
    for (const { name, re } of HARDCODED) expect(source.match(re)?.[0], `${rel(file)}: ${name}`).toBeUndefined()
  })
})

// Tailwind's numeric scale stays on (size-4, w-64 need it), so p-4 or gap-1.5 still produce CSS. Components must use the
// spacing tokens instead (p-lg, gap-sm), see DECISIONS 2026-10-05. Matches any variant prefix, negative margins and
// arbitrary values (p-[13px], p-(--var)). Zero (p-0) stays allowed: there is no zero spacing token.
const NUMERIC_SPACING = /^(?:[^\s:]+:)*-?(?:p|px|py|ps|pe|pt|pr|pb|pl|m|mx|my|ms|me|mt|mr|mb|ml|gap|gap-x|gap-y|space-x|space-y)-(?:(?!0$)\d+(?:\.\d+)?|px|\[[^\]]*\]|\([^)]*\))$/

// The one arbitrary padding allowed (DECISIONS 2026-10-15): a spacing token plus the safe area inset of the same
// edge, as a Sheet or Toast pads the screen edge it touches. pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))].
const SAFE_PADDING = /^(?:[^\s:]+:)*p([tblr])-\[calc\(var\(--spacing-(?:2xs|xs|sm|md|lg|xl|2xl|3xl|4xl|5xl)\)\+var\(--spacing-safe-(top|bottom|left|right)\)\)\]$/
const safePaddingEdgeMatches = (c: string) => {
  const m = SAFE_PADDING.exec(c)
  return m != null && m[1] === m[2][0]
}

describe.each(registryFiles.filter((f) => f.endsWith(".tsx")))("%s", (file) => {
  test("uses spacing tokens, never numeric padding, margin, gap or space classes", () => {
    const numeric = classCandidates(fs.readFileSync(file, "utf8")).filter((c) => NUMERIC_SPACING.test(c) && !safePaddingEdgeMatches(c))
    expect(numeric, `${rel(file)}: use p-md, gap-sm, ... (spacing-xs to spacing-4xl)`).toEqual([])
  })
})

test("the numeric spacing check catches what agents write out of habit", () => {
  for (const bad of ["p-4", "px-2", "py-1.5", "gap-2", "gap-x-1", "space-y-4", "-mt-2", "hover:px-3", "sm:p-6", "m-px", "p-0.5", "p-[13px]", "gap-[6px]", "hover:mt-[2px]", "-mx-[1rem]", "p-(--my-gap)", "gap-(--spacing-md)"]) {
    expect(NUMERIC_SPACING.test(bad), bad).toBe(true)
  }
  for (const safe of ["pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))]", "pl-[calc(var(--spacing-lg)+var(--spacing-safe-left))]"]) {
    expect(safePaddingEdgeMatches(safe), safe).toBe(true)
  }
  for (const bad of ["pb-[calc(var(--spacing-xl)+var(--spacing-safe-top))]", "pb-[calc(var(--spacing-xl)+13px)]", "p-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))]", "pb-[max(var(--spacing-xl),var(--spacing-safe-bottom))]"]) {
    expect(safePaddingEdgeMatches(bad), bad).toBe(false)
  }
  for (const good of ["p-md", "px-lg", "gap-sm", "space-y-xs", "size-4", "w-64", "h-element-md", "-translate-1/2", "top-1/2", "pt-lg", "p-0", "pt-0", "gap-0", "-mt-0", "w-[13px]"]) {
    expect(NUMERIC_SPACING.test(good), good).toBe(false)
  }
})

// Opacity has three role tokens and no free scale (DECISIONS 2026-10-09): opacity-disabled, opacity-pending and
// opacity-subtle. Tailwind still accepts bare numbers (opacity-60) without a theme, so this check rejects any other
// opacity class, arbitrary ones (opacity-[.5], opacity-(--x)) and alpha modifiers on color classes (bg-accent/50,
// text-text-primary/60), the other way to make something see-through. Allowed besides the tokens: opacity-0 and
// opacity-100, the two ends of a fade (an Image or a Toast that is not shown yet, then fully shown). They hide or show
// a thing, they never dim it.
const OPACITY_ENDPOINTS = new Set(["0", "100"])
const OPACITY_CLASS = /^(?:[^\s:]+:)*opacity-(.+)$/
const COLOR_ALPHA = /^(?:[^\s:]+:)*(?:bg|text|border(?:-[xytrblse])?|ring|outline|fill|stroke|divide|placeholder|decoration|caret|accent|from|via|to|shadow)-[a-z][\w-]*\/(?:\d+|\[[^\]]*\]|\([^)]*\))$/
// text-sm/6 sets a line height, not an alpha: font size classes are not colors.
const FONT_SIZE_LEADING = /^(?:[^\s:]+:)*text-(?:xs|sm|md|lg|xl|input|body|heading-\d)\//

function rawOpacity(candidate: string, roles: Set<string>): boolean {
  const m = OPACITY_CLASS.exec(candidate)
  if (m) return !roles.has(m[1]) && !OPACITY_ENDPOINTS.has(m[1])
  return COLOR_ALPHA.test(candidate) && !FONT_SIZE_LEADING.test(candidate)
}

let opacityRoles = new Set<string>()
beforeAll(async () => {
  const { names } = await buildTokens()
  opacityRoles = new Set(names.filter((n) => n.startsWith("opacity-")).map((n) => n.slice("opacity-".length)))
})

test("opacity has exactly the three role tokens", () => {
  expect([...opacityRoles].sort()).toEqual(["disabled", "pending", "subtle"])
})

const docsComponentFiles = sourceFiles(path.join(docsRoot, "components"))
describe.each([...registryFiles, ...docsFiles, ...docsComponentFiles].filter((f) => f.endsWith(".tsx")))("%s", (file) => {
  test("uses the opacity role tokens, never a raw opacity step or a color alpha", () => {
    const raw = classCandidates(fs.readFileSync(file, "utf8")).filter((c) => rawOpacity(c, opacityRoles))
    expect(raw, `${rel(file)}: use opacity-pending, opacity-disabled or opacity-subtle; secondary text uses the text tokens`).toEqual([])
  })
})

test("the raw opacity check catches what agents write out of habit", () => {
  const roles = new Set(["disabled", "pending", "subtle"])
  for (const bad of ["opacity-60", "opacity-50", "disabled:opacity-50", "data-pending:opacity-60", "data-pending:[&_tbody]:opacity-60", "hover:opacity-80", "opacity-[.5]", "opacity-(--my-dim)", "opacity-5", "text-text-primary/60", "bg-accent/50", "hover:bg-background-surface/80", "border-border/50", "bg-overlay-scrim/[.3]"]) {
    expect(rawOpacity(bad, roles), bad).toBe(true)
  }
  for (const good of ["opacity-pending", "disabled:opacity-disabled", "data-pending:[&_tbody]:opacity-pending", "opacity-subtle", "opacity-0", "starting:opacity-0", "data-loaded:opacity-100", "transition-opacity", "text-sm/6", "text-body/5", "-translate-1/2", "top-1/2", "w-1/2", "aspect-8/5"]) {
    expect(rawOpacity(good, roles), good).toBe(false)
  }
})

// Stacking comes only from the z-index tokens (DECISIONS 2026-10-15): z-sticky, z-overlay, z-popover, z-toast,
// z-tooltip. A numeric or arbitrary z-index (z-50, z-[60], z-(--x)) is rejected. The Tabs indicator keeps -z-1: it
// sits under its label inside one tab, a local stacking exception outside the scale.
const NUMERIC_Z = /^(?:[^\s:]+:)*-?z-(?:\d+|\[[^\]]*\]|\([^)]*\))$/
const LOCAL_Z = new Set(["after:-z-1"])

describe.each(registryFiles.filter((f) => f.endsWith(".tsx")))("%s", (file) => {
  test("uses the z-index tokens, never a numeric z-index", () => {
    const numeric = classCandidates(fs.readFileSync(file, "utf8")).filter((c) => NUMERIC_Z.test(c) && !LOCAL_Z.has(c))
    expect(numeric, `${rel(file)}: use z-sticky, z-overlay, z-popover, z-toast or z-tooltip`).toEqual([])
  })
})

test("the z-index check catches numeric and arbitrary values", () => {
  for (const bad of ["z-50", "z-10", "data-[state=open]:z-40", "z-[60]", "z-(--layer)", "-z-10"]) expect(NUMERIC_Z.test(bad), bad).toBe(true)
  for (const good of ["z-overlay", "z-popover", "z-tooltip", "focus-visible:z-tooltip", "size-4"]) expect(NUMERIC_Z.test(good), good).toBe(false)
})

// A Vue component is a folder: its classes live in index.ts (cva calls and class constants) and in its templates, as
// static class attributes and as the quoted strings inside :class bindings. Every check above runs on them too.
const vueRoot = path.join(repoRoot, "registry/werewolf/vue/ui")
const vueComponents = fs.existsSync(vueRoot)
  ? fs.readdirSync(vueRoot, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => path.join(vueRoot, e.name))
  : []

export function vueTemplateCandidates(source: string): string[] {
  const template = source.slice(source.indexOf("<template>"))
    .replace(/<!--[\s\S]*?-->/g, "")
  const strings = [...template.matchAll(/(?<![:\w-])class="([^"]*)"/g)].map((m) => m[1])
  for (const binding of template.matchAll(/(?::class|v-bind)="([^"]*)"/g)) {
    // Object keys and data-slot values in a v-bind object are names, not classes.
    const code = binding[1].replace(/'data-slot'\s*:\s*'[^']*'/g, "").replace(/'[^'\n]*'\s*:/g, "")
    for (const m of code.matchAll(/'([^'\n]*)'/g)) strings.push(m[1])
  }
  return [...new Set(strings.flatMap((s) => s.split(/\s+/)))].filter((w) => /[-:]/.test(w) && !/^[@./]/.test(w))
}

function vueCandidates(dir: string): string[] {
  const files = fs.readdirSync(dir).map((name) => path.join(dir, name))
  const scripts = files
    .filter((f) => f.endsWith(".ts"))
    .flatMap((f) => classCandidates(fs.readFileSync(f, "utf8").replace(/Symbol\("[^"]*"\)/g, "")))
  const sfcs = files.filter((f) => f.endsWith(".vue")).flatMap((f) => {
    const source = fs.readFileSync(f, "utf8")
    const script = [...source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
      .map((m) => m[1])
      .join("\n")
      // Slot and event names, injection keys and attribute names are names, not classes.
      .replace(/define(?:Slots|Emits)<[\s\S]*?>\(\)/g, "")
      .replace(/\b(?:slots|attrs)\[["'][^"']*["']\]/g, "")
      .replace(/\bemit\(["'][^"']*["']/g, "")
      // A data or ARIA attribute in a render function, with its value when it is written out.
      .replace(/"(?:data|aria)-[\w-]+"\s*:\s*(?:"[^"]*"|'[^']*')?/g, "")
      // Inline styles hold token values, and a slot field names a data-slot.
      .replace(/\bstyle\s*:\s*\{[^}]*\}/g, "")
      .replace(/\bslot\s*:\s*"[^"]*"/g, "")
    return [...classCandidates(script), ...vueTemplateCandidates(source)]
  })
  return [...new Set([...scripts, ...sfcs])]
}

test("the Vue template reader finds static classes and the strings in class bindings", () => {
  const source = `<template>\n  <div data-slot="x" class="flex gap-sm" :class="cn('p-md', open && 'opacity-0', className)" :data-size="size" />\n</template>`
  expect(vueTemplateCandidates(source).sort()).toEqual(["gap-sm", "opacity-0", "p-md"])
})

describe.each(vueComponents)("%s", (dir) => {
  test("every class resolves against the Werewolf Tailwind theme", async () => {
    const candidates = vueCandidates(dir)
    expect(candidates.length).toBeGreaterThan(0)
    const unknown: string[] = []
    for (const c of candidates) if (!(await generates(c))) unknown.push(c)
    expect(unknown, `${rel(dir)}: classes with no CSS (typo, removed Tailwind default, or wrong property for the token)`).toEqual([])
  }, 120_000)

  test("uses spacing, opacity and z-index tokens", () => {
    const candidates = vueCandidates(dir)
    expect(candidates.filter((c) => NUMERIC_SPACING.test(c) && !safePaddingEdgeMatches(c)), `${rel(dir)}: spacing`).toEqual([])
    expect(candidates.filter((c) => rawOpacity(c, opacityRoles)), `${rel(dir)}: opacity`).toEqual([])
    expect(candidates.filter((c) => NUMERIC_Z.test(c) && !LOCAL_Z.has(c)), `${rel(dir)}: z-index`).toEqual([])
  })
})

// A Svelte component is a folder too: its classes live in index.ts and in its .svelte files, where the markup writes
// them as class="..." and as the double-quoted strings inside class={...} expressions, so the files are read like
// scripts. Comments, inline styles, attribute and data keys, ids made from $props.id() and imports are not classes.
const svelteRoot = path.join(repoRoot, "registry/werewolf/svelte/ui")
const svelteComponents = fs.existsSync(svelteRoot)
  ? fs.readdirSync(svelteRoot, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => path.join(svelteRoot, e.name))
  : []

export function svelteCandidates(source: string): string[] {
  return classCandidates(
    source
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/^\s*import .*$/gm, "")
      .replace(/\bstyle="[^"]*"/g, "")
      .replace(/\bstyle:[\w-]+=\{(?:[^{}]|\{[^{}]*\})*\}/g, "")
      // An inline style built in script for an icon component, which takes no style directive: `color: ${c}; fill: ...`.
      .replace(/`(?:\s*[a-z-]+:\s*[^;`]*;?)+`/g, "``")
      // A CSS value given to a style directive, and a prop read by its attribute name (rest["aria-labelledby"]).
      .replace(/"var\([^"]*\)"/g, "")
      .replace(/\[\s*"[^"]*"\s*\]/g, "")
      // An attribute set by name in an object, with its value (an id or a data-slot), and a part's data-slot read back.
      .replace(/"(?:data|aria)-[\w-]+"\??\s*:(?:\s*"[^"]*")?/g, "")
      .replace(/\bdataset\.\w+\s*[!=]==?\s*"[^"]*"/g, "")
      // A selector for a part, and the attribute names a part drops from the primitive's props.
      .replace(/'\[[^']*'/g, "")
      .replace(/\bomitProps\([^)]*\)/g, "")
      .replace(/\btabindex="[^"]*"/g, "")
      // The attribute names an Omit<> leaves out of a part's own attributes.
      .replace(/\bOmit<[^,]+,(?:\s*\|?\s*"[^"]*")+\s*>/g, "")
      .replace(/\bslot\s*:\s*"[^"]*"/g, "")
      .replace(/`[^`]*\$\{(?:uid|baseId)\}[^`]*`/g, "``")
      .replace(/Symbol\("[^"]*"\)/g, ""),
  )
}

function svelteFolderCandidates(dir: string): string[] {
  const files = fs.readdirSync(dir).map((name) => path.join(dir, name))
  return [...new Set(files.filter((f) => /\.(ts|svelte)$/.test(f)).flatMap((f) => svelteCandidates(fs.readFileSync(f, "utf8"))))]
}

test("the Svelte reader finds static classes and the strings in class expressions, not styles or ids", () => {
  const source = `<script lang="ts">\n  import { x } from "bits-ui"\n  const uid = $props.id()\n  const labelId = \`\${uid}-label\`\n</script>\n\n<!-- a comment -->\n<div data-slot="x" id={labelId} class="flex gap-sm" style="pointer-events:none" style:width={w} class={cn("p-md", open && "opacity-0", className)}></div>\n<script>const glyph = \`color: \${c}; fill: url(#\${id})\`</script>`
  expect(svelteCandidates(source).sort()).toEqual(["gap-sm", "opacity-0", "p-md"])
})

describe.each(svelteComponents)("%s", (dir) => {
  test("every class resolves against the Werewolf Tailwind theme", async () => {
    const candidates = svelteFolderCandidates(dir)
    expect(candidates.length).toBeGreaterThan(0)
    const unknown: string[] = []
    for (const c of candidates) if (!(await generates(c))) unknown.push(c)
    expect(unknown, `${rel(dir)}: classes with no CSS (typo, removed Tailwind default, or wrong property for the token)`).toEqual([])
  }, 120_000)

  test("uses spacing, opacity and z-index tokens", () => {
    const candidates = svelteFolderCandidates(dir)
    expect(candidates.filter((c) => NUMERIC_SPACING.test(c) && !safePaddingEdgeMatches(c)), `${rel(dir)}: spacing`).toEqual([])
    expect(candidates.filter((c) => rawOpacity(c, opacityRoles)), `${rel(dir)}: opacity`).toEqual([])
    expect(candidates.filter((c) => NUMERIC_Z.test(c) && !LOCAL_Z.has(c)), `${rel(dir)}: z-index`).toEqual([])
  })
})

// An Angular component is one file: its classes live in its recipes, in the class expressions of its members, and in its
// inline template, as class="..." and as the quoted strings inside [class] bindings.
const angularFiles = registryFiles.filter((f) => f.includes(`${path.sep}angular${path.sep}ui${path.sep}`) && f.endsWith(".ts"))

export function angularCandidates(source: string): string[] {
  const templates: string[] = []
  const code = source
    .replace(/^@(?:Component|Directive)\(\{[\s\S]*?^\}\)$|^@Directive\(\{.*\}\)$/gm, (decorator) => {
      templates.push(/\btemplate: (`[^`]*`|"[^"]*"|'[^']*')/.exec(decorator)?.[1] ?? "")
      return ""
    })
    // An input's attribute name, a data or ARIA attribute read or set by name, and an id are names, not classes.
    .replace(/\balias: "[^"]*"/g, "")
    .replace(/"data-slot": "[^"]*"|"(?:data|aria)-[\w-]+"/g, "")
    .replace(/\b(?:use(?:Id|Slot)|slotText)\((?:"[^"]*"|`[^`]*`)\)/g, "")
    // The values of data-state and of an input, a part's data-slot read back, and a token given to an inline style.
    .replace(/"(?:(?:delayed|instant)-open|item-aligned|one-time-code|tel-national)"/g, "")
    .replace(/\bslot(?:: string)?\s*[:=]+\s*"[^"]*"|\["slot"\] [!=]== "[^"]*"/g, "")
    .replace(/`\$\{baseId\}[^`]*`/g, "")
    // Markup written as a string (Logo's mark, Image without JavaScript).
    .replace(/`<\w[^`]*`|` fill="[^`]*`|` style="[^`]*`/g, (html) => {
      templates.push(html)
      return ""
    })
    .replace(/"var\([^"]*\)"/g, "")
    .replace(/new InjectionToken(?:<[^\n]*>)?\("[^"]*"/g, "")
    .replace(/\.(?:querySelector(?:All)?|closest)(?:<\w+>)?\(["'`][^\n]*?["'`]\)/g, "")
  const strings: string[] = []
  for (const template of templates.map((text) => text.replace(/<!--[\s\S]*?-->/g, ""))) {
    for (const m of template.matchAll(/(?<![:\w\]-])class="([^"]*)"|\[class\.([^\]]+)\]/g)) strings.push(m[1] ?? m[2])
    for (const binding of template.matchAll(/\[class\]="([^"]*)"/g)) for (const m of binding[1].matchAll(/'([^']*)'/g)) strings.push(m[1])
  }
  const words = strings.flatMap((s) => s.split(/\s+/)).filter((w) => /[-:]/.test(w))
  return [...new Set([...classCandidates(code), ...words])]
}

test("the Angular reader finds the classes of recipes, templates and class bindings, not names", () => {
  const source = `export const boxClassName = "flex gap-sm"\n\n@Component({\n  selector: "ww-box",\n  template: \`\n    <!-- a comment -->\n    <div data-slot="box-inner" class="p-md" [class]="open() ? 'opacity-0' : ''" [class.mt-md]="low()" [attr.data-size]="size()"></div>\n  \`,\n})\nexport class Box {\n  readonly label = input<string>(undefined, { alias: "aria-label" })\n  readonly id = useId("box-part")\n}\n\n@Directive({ selector: "[wwBoxTitle]", host: { "data-slot": "box-title" } })\nexport class BoxTitle {\n  readonly base = "font-medium"\n}`
  expect(angularCandidates(source).sort()).toEqual(["font-medium", "gap-sm", "mt-md", "opacity-0", "p-md"])
})

describe.each(angularFiles)("%s", (file) => {
  test("every class resolves against the Werewolf Tailwind theme", async () => {
    const unknown: string[] = []
    for (const c of angularCandidates(fs.readFileSync(file, "utf8"))) if (!(await generates(c))) unknown.push(c)
    expect(unknown, `${rel(file)}: classes with no CSS (typo, removed Tailwind default, or wrong property for the token)`).toEqual([])
  }, 120_000)

  test("uses spacing, opacity and z-index tokens", () => {
    const candidates = angularCandidates(fs.readFileSync(file, "utf8"))
    expect(candidates.filter((c) => NUMERIC_SPACING.test(c) && !safePaddingEdgeMatches(c)), `${rel(file)}: spacing`).toEqual([])
    expect(candidates.filter((c) => rawOpacity(c, opacityRoles)), `${rel(file)}: opacity`).toEqual([])
    expect(candidates.filter((c) => NUMERIC_Z.test(c) && !LOCAL_Z.has(c)), `${rel(file)}: z-index`).toEqual([])
  })
})
