# Component docs pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: use `subagent-parallel-execution` (recommended) or inline execution via `finishing-execution` to implement task-by-task. Steps use `- [ ]` checkboxes.

**Goal:** Every `/components/<name>` page shows Preview, Usage, Variants, Examples, Do and don't, Props (with slots), Anatomy, Accessibility and Install, with "On this page" on the right and no token table.
**Architecture:** A pure `sectionsFor(spec)` decides which sections render; `ComponentDoc` and the new `OnThisPage` both read it, so the outline always matches the page. Variants come from the spec's enum props through the existing preview templates. Usage text is a hand-written map in the docs app.
**Tech Stack:** Next.js 16 app router, React 19, Tailwind v4 with Werewolf token classes, Vitest (`renderToStaticMarkup`), Phosphor icons.

Spec: [docs/specs/2026-10-05-component-docs-pages-design.md](../specs/2026-10-05-component-docs-pages-design.md)

## Global Constraints

- Docs copy in English. No em dash character anywhere (`rg -n "\x{2014}" <files>` prints nothing).
- Never name another design system, library or product in code, docs, tests or commits (`apps/docs/test/no-references.test.ts`).
- No token names in plain text or `<code>` in `.tsx` files; token names only inside `<Token className="font-mono">` (`apps/docs/test/token-usage.test.ts`). Usage copy avoids token names.
- Colors only through token classes (`text-text-success`, `border-border-danger`); no hex, no Tailwind palette, no `dark:`.
- Icons: Phosphor `Icon`-suffixed names, always `size` and `weight="regular"`.
- Breakpoints: Tailwind defaults only (`xl` = 1280px for the right column).
- Do not lower thresholds or delete checks. Keep `npm test` green.
- Commands run from the worktree root unless noted. Docs tests: `npm test -w @werewolf-ui/docs`.

---

### Task 1: Variant trees from enum props

**Files:**

- Modify: `apps/docs/lib/previews.ts` (append after `previewTree`; add `PropSpec` to the spec import)
- Test: `apps/docs/test/component-pages.test.tsx` (append a `describe("variants")` block)

**Interfaces:**

- Produces: `visualEnums(spec: ComponentSpec): [string, PropSpec][]` and `variantTrees(spec: ComponentSpec, prop: string): { value: string; tree: JsxNode[] }[]`.

- [ ] **Step 1: Write the failing test** (append to `component-pages.test.tsx`; extend the `@/lib/previews` import with `variantTrees, visualEnums`)

```tsx
describe("variants", () => {
  const html = (tree: ReturnType<typeof previewTree>) =>
    renderToStaticMarkup(<>{renderJsx(tree, { components: scopeComponents, values: { open: false, setOpen: () => {} } })}</>)

  test("visual enums skip the native type prop", () => {
    const byName = Object.fromEntries(specs.map((s) => [s.name, visualEnums(s).map(([n]) => n)]))
    expect(byName.button).toEqual(["variant", "size"])
    expect(byName.input).toEqual(["size"])
    expect(byName.badge).toEqual(["variant"])
    expect(byName.token).toEqual(["color"])
    expect(byName.card).toEqual([])
  })

  test("one tree per value, in spec order, with unique ids across the group", () => {
    for (const spec of specs) {
      for (const [prop, p] of visualEnums(spec)) {
        const trees = variantTrees(spec, prop)
        expect(trees.map((t) => t.value)).toEqual(p.values)
        const markup = trees.map((t) => html(t.tree)).join("")
        const ids = [...markup.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
        expect(new Set(ids).size, `${spec.name}.${prop}`).toBe(ids.length)
      }
    }
  })

  test("labels follow their suffixed input", () => {
    const input = specs.find((s) => s.name === "input")!
    const sm = variantTrees(input, "size").find((t) => t.value === "sm")!
    expect(html(sm.tree)).toContain('for="preview-input-size-sm"')
    expect(html(sm.tree)).toContain('id="preview-input-size-sm"')
  })

  test("a non-default value shows as a prop in the code", () => {
    const button = specs.find((s) => s.name === "button")!
    const lg = variantTrees(button, "size").find((t) => t.value === "lg")!
    expect(printJsx(lg.tree)).toContain('size="lg"')
  })
})
```

- [ ] **Step 2: Run test, verify it fails** Run: `npm test -w @werewolf-ui/docs -- component-pages` Expected: FAIL, `visualEnums is not a function` (or not exported).

- [ ] **Step 3: Write minimal implementation** (append to `previews.ts`; change the first import to `import type { ComponentSpec, PropSpec } from "@/lib/spec"`)

```ts
// Native HTML enums (button and input type) change behavior, not looks, so Variants skips them.
const NATIVE_ENUMS = new Set(["type"])

/** Enum props shown in the Variants section, in spec order. Needs a preview template to render them. */
export function visualEnums(spec: ComponentSpec): [string, PropSpec][] {
  if (!hasPreview(spec.name)) return []
  return Object.entries(spec.props).filter(
    ([name, p]) => p.type === "enum" && !NATIVE_ENUMS.has(name) && (p.values?.length ?? 0) > 0
  )
}

const ID_ATTRS = new Set(["id", "htmlFor", "aria-describedby"])

/** Suffix every id and id reference, so several copies of one template can share a page. */
function suffixIds(nodes: JsxNode[], suffix: string): JsxNode[] {
  return nodes.map((n) =>
    n.type === "element"
      ? {
          ...n,
          props: Object.fromEntries(
            Object.entries(n.props).map(([k, v]) => [k, ID_ATTRS.has(k) && typeof v === "string" ? `${v}-${suffix}` : v])
          ),
          children: suffixIds(n.children, suffix),
        }
      : n
  )
}

/** One preview per value of an enum prop, every other control at its default. */
export function variantTrees(spec: ComponentSpec, prop: string): { value: string; tree: JsxNode[] }[] {
  const defaults = defaultValues(controlsFor(spec))
  return (spec.props[prop]?.values ?? []).map((value) => ({
    value,
    tree: suffixIds(previewTree(spec, { ...defaults, [prop]: value }), `${prop}-${value}`),
  }))
}
```

- [ ] **Step 4: Run test, verify pass** Run: `npm test -w @werewolf-ui/docs -- component-pages` Expected: PASS.
- [ ] **Step 5: Commit** `git commit -am "feat(docs): variant previews from spec enum props"`

---

### Task 2: Usage copy

**Files:**

- Create: `apps/docs/lib/usage.ts`
- Test: `apps/docs/test/usage.test.ts`

**Interfaces:**

- Produces: `type Usage = { when: string[]; whenNot: string[] }`, `usage: Record<string, Usage>` keyed by registry name.

- [ ] **Step 1: Write the failing test**

```ts
import fs from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"

import { usage } from "@/lib/usage"
import { repoRoot } from "./helpers/tokens"

const registry = JSON.parse(fs.readFileSync(path.join(repoRoot, "registry.json"), "utf8")) as {
  items: { name: string; type: string }[]
}
const uiNames = registry.items.filter((i) => i.type === "registry:ui").map((i) => i.name)

test("every registry:ui component has usage, and nothing else does", () => {
  expect(Object.keys(usage).sort()).toEqual([...uiNames].sort())
  for (const name of uiNames) {
    expect(usage[name].when.length, `${name}.when`).toBeGreaterThan(0)
    expect(usage[name].whenNot.length, `${name}.whenNot`).toBeGreaterThan(0)
  }
})

test("usage copy has no em dash", () => {
  expect(JSON.stringify(usage)).not.toMatch(/\u2014/)
})
```

- [ ] **Step 2: Run test, verify it fails** Run: `npm test -w @werewolf-ui/docs -- usage` Expected: FAIL, cannot resolve `@/lib/usage`.

- [ ] **Step 3: Write minimal implementation** (`apps/docs/lib/usage.ts`)

```ts
// When to use each component and what to use instead, shown on its docs page. English, plain text, no token
// names (the docs show token names only inside Token). Keyed by registry name; a test requires every registry:ui item.
export type Usage = { when: string[]; whenNot: string[] }

export const usage: Record<string, Usage> = {
  "alert-dialog": {
    when: [
      "Confirm an action that destroys data or can't be undone, such as deleting a project or revoking access.",
      "Stop the user before a step with serious consequences, and say what will be lost and for whom.",
    ],
    whenNot: [
      "Actions that are easy to undo. Do the action and offer a way to undo it instead.",
      "Forms, choices or anything that is not destructive. Use Dialog.",
      "Messages that need no decision. Show them inline, next to what they describe.",
    ],
  },
  badge: {
    when: [
      "Show the state of an item next to it: Failed, Ready, Expiring.",
      "Tag an item with a category the user reads but doesn't act on: Design, Pro, Beta.",
    ],
    whenNot: [
      "Anything clickable, toggleable or removable, such as filter chips. Use Button.",
      "Naming a design token or another machine value. Use Token.",
      "Sentences or long labels. A badge holds one or two words.",
    ],
  },
  button: {
    when: [
      "Trigger an action on the current page: save, submit a form, open a dialog, delete an item.",
      "Mark the one main action of a view with the solid variant.",
    ],
    whenNot: [
      "Going to another page. Use a link, or Button with asChild around a link so it stays a real link.",
      "Labels that are not actions, such as a status. Use Badge.",
    ],
  },
  card: {
    when: [
      "Group related content about one subject, such as a dashboard widget, a gallery item or a settings group.",
      "Give a self-contained item its own header, body and at most one main action.",
    ],
    whenNot: [
      "A single line of text or a lone value. Use a list row.",
      "Content that is already inside a card. Use a divider or spacing instead.",
      "Rows of dense data. Show rows edge to edge without a card around each one.",
    ],
  },
  dialog: {
    when: [
      "A short task that should block the page until it is done or cancelled: rename, invite, edit a few fields.",
      "A confirmation that is not destructive.",
    ],
    whenNot: [
      "Confirming a destructive action. Use AlertDialog.",
      "Long forms, multi-step flows or reading. Give them their own page.",
      "Opening another dialog from a dialog.",
    ],
  },
  input: {
    when: [
      "Single-line text the user types: a name, an email address, a search term, a number.",
      "Values the user can copy but not edit, such as an API key, with readOnly.",
    ],
    whenNot: [
      "Text over several lines. Use a textarea.",
      "Picking from a short, known list. Use a native select or radio buttons.",
      "A field without a visible label. Add a label; a placeholder is not one.",
    ],
  },
  token: {
    when: [
      "Show a design token name or another short machine value, in tables or inside running text.",
      "Show the color of a color token with a swatch next to its name.",
    ],
    whenNot: [
      "Status or categories. Use Badge.",
      "Actions or links on their own. Use Button.",
    ],
  },
}
```

- [ ] **Step 4: Run test, verify pass** Run: `npm test -w @werewolf-ui/docs -- usage` Expected: PASS.
- [ ] **Step 5: Commit** `git add apps/docs/lib/usage.ts apps/docs/test/usage.test.ts && git commit -m "feat(docs): when to use copy for every component"`

---

### Task 3: Page outline

**Files:**

- Create: `apps/docs/lib/doc-sections.ts`
- Test: `apps/docs/test/doc-sections.test.ts`

**Interfaces:**

- Consumes: `hasPreview`, `visualEnums` (Task 1).
- Produces: `SECTION_TITLES`, `type SectionId`, `type DocSection = { id: string; title: string; children?: { id: string; title: string }[] }`, `exampleId(title)`, `variantId(prop)`, `sectionsFor(spec): DocSection[]`.

- [ ] **Step 1: Write the failing test**

```ts
import fs from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"

import { exampleId, sectionsFor, variantId } from "@/lib/doc-sections"
import type { ComponentSpec } from "@/lib/spec"
import { repoRoot } from "./helpers/tokens"

const read = (name: string) =>
  JSON.parse(fs.readFileSync(path.join(repoRoot, "components", `${name}.spec.json`), "utf8")) as ComponentSpec

test("button has every section, variants nested by prop, examples nested by title", () => {
  const spec = read("button")
  const sections = sectionsFor(spec)
  expect(sections.map((s) => s.id)).toEqual(["preview", "usage", "variants", "examples", "guidelines", "props", "anatomy", "a11y", "install"])
  expect(sections.find((s) => s.id === "variants")!.children!.map((c) => c.id)).toEqual(["variants-variant", "variants-size"])
  expect(sections.find((s) => s.id === "examples")!.children!.map((c) => c.id)).toEqual(spec.examples.map((e) => exampleId(e.title)))
})

test("a component without visual enums has no variants section", () => {
  expect(sectionsFor(read("card")).map((s) => s.id)).not.toContain("variants")
})

test("ids are slugs", () => {
  expect(exampleId("As a link")).toBe("example-as-a-link")
  expect(variantId("size")).toBe("variants-size")
})
```

- [ ] **Step 2: Run test, verify it fails** Run: `npm test -w @werewolf-ui/docs -- doc-sections` Expected: FAIL, cannot resolve `@/lib/doc-sections`.

- [ ] **Step 3: Write minimal implementation** (`apps/docs/lib/doc-sections.ts`)

```ts
// The sections a component page renders, in order. ComponentDoc renders exactly these and OnThisPage lists them,
// so the outline can't drift from the page.
import type { ComponentSpec } from "@/lib/spec"
import { hasPreview, visualEnums } from "@/lib/previews"

export const SECTION_TITLES = {
  preview: "Preview",
  usage: "Usage",
  variants: "Variants",
  examples: "Examples",
  guidelines: "Do and don't",
  props: "Props",
  anatomy: "Anatomy",
  a11y: "Accessibility",
  install: "Install",
} as const

export type SectionId = keyof typeof SECTION_TITLES
export type DocSection = { id: SectionId; title: string; children?: { id: string; title: string }[] }

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
export const exampleId = (title: string) => `example-${slug(title)}`
export const variantId = (prop: string) => `variants-${slug(prop)}`

export function sectionsFor(spec: ComponentSpec): DocSection[] {
  const enums = visualEnums(spec)
  const rules = (spec.guidelines?.do?.length ?? 0) + (spec.guidelines?.dont?.length ?? 0)
  const api = Object.keys(spec.props).length + Object.keys(spec.slots ?? {}).length
  const shown: Record<SectionId, boolean> = {
    preview: hasPreview(spec.name),
    usage: true,
    variants: enums.length > 0,
    examples: spec.examples.length > 0,
    guidelines: rules > 0,
    props: api > 0,
    anatomy: Object.keys(spec.anatomy).length > 0,
    a11y: true,
    install: true,
  }
  const children: Partial<Record<SectionId, DocSection["children"]>> = {
    variants: enums.map(([name]) => ({ id: variantId(name), title: name })),
    examples: spec.examples.map((e) => ({ id: exampleId(e.title), title: e.title })),
  }
  return (Object.keys(SECTION_TITLES) as SectionId[])
    .filter((id) => shown[id])
    .map((id) => ({ id, title: SECTION_TITLES[id], ...(children[id] ? { children: children[id] } : {}) }))
}
```

- [ ] **Step 4: Run test, verify pass** Run: `npm test -w @werewolf-ui/docs -- doc-sections` Expected: PASS.
- [ ] **Step 5: Commit** `git add apps/docs/lib/doc-sections.ts apps/docs/test/doc-sections.test.ts && git commit -m "feat(docs): component page outline"`

---

### Task 4: Page sections and three-column layout

**Files:**

- Create: `apps/docs/app/components/on-this-page.tsx`
- Modify: `apps/docs/app/components/component-doc.tsx` (rewrite `ComponentDoc`; add `Section`, `UsageSection`, `VariantsSection`, `VariantGroup`, `RuleCard`; ids on example headings; Slots table; delete `TokensSection` and the `values` prop)
- Modify: `apps/docs/app/components/[name]/page.tsx` (drop `readTokenValues`, render `<ComponentDoc spec={spec} />`)
- Test: `apps/docs/test/component-doc.test.tsx`

**Interfaces:**

- Consumes: `sectionsFor`, `SECTION_TITLES`, `SectionId`, `DocSection`, `exampleId`, `variantId` (Task 3); `usage` (Task 2); `visualEnums`, `variantTrees` (Task 1).
- Produces: `ComponentDoc({ spec }: { spec: ComponentSpec })`, `OnThisPage({ sections }: { sections: DocSection[] })`.

- [ ] **Step 1: Write the failing test** (`apps/docs/test/component-doc.test.tsx`)

```tsx
import fs from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import { ComponentDoc } from "@/app/components/component-doc"
import { sectionsFor } from "@/lib/doc-sections"
import { visualEnums } from "@/lib/previews"
import { usage } from "@/lib/usage"
import type { ComponentSpec } from "@/lib/spec"
import { repoRoot } from "./helpers/tokens"

const dir = path.join(repoRoot, "components")
const specs = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith(".spec.json"))
  .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as ComponentSpec)

const outline = (spec: ComponentSpec) => sectionsFor(spec).flatMap((s) => [s.id, ...(s.children ?? []).map((c) => c.id)])

describe.each(specs.map((s) => [s.name, s] as const))("%s page", (_name, spec) => {
  const markup = renderToStaticMarkup(<ComponentDoc spec={spec} />)

  test("every h2 and h3 with an id is in the outline, in order", () => {
    expect([...markup.matchAll(/<h[23][^>]* id="([^"]+)"/g)].map((m) => m[1])).toEqual(outline(spec))
  })

  test("On this page links to every outline item", () => {
    const nav = markup.match(/<nav aria-label="On this page"[\s\S]*?<\/nav>/)?.[0] ?? ""
    for (const id of outline(spec)) expect(nav).toContain(`href="#${id}"`)
  })

  test("ids are unique", () => {
    const ids = [...markup.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
  })

  test("shows the usage copy", () => {
    for (const line of [...usage[spec.name].when, ...usage[spec.name].whenNot]) {
      expect(markup).toContain(line.replace(/'/g, "&#x27;"))
    }
  })

  test("variants show every value of every visual enum, labelled", () => {
    for (const [prop, p] of visualEnums(spec)) {
      const group = markup.match(new RegExp(`<section[^>]*aria-labelledby="variants-${prop}"[^>]*>[\\s\\S]*?</section>`))?.[0] ?? ""
      for (const value of p.values!) expect(group, `${prop}=${value}`).toContain(`>${value}</span>`)
    }
  })

  test("has no token table", () => {
    expect(markup).not.toContain('id="tokens"')
  })
})
```

- [ ] **Step 2: Run test, verify it fails** Run: `npm test -w @werewolf-ui/docs -- component-doc` Expected: FAIL (no "On this page" nav, `id="tokens"` present, no usage).

- [ ] **Step 3a: Create `apps/docs/app/components/on-this-page.tsx`**

```tsx
"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import type { DocSection } from "@/lib/doc-sections"

// Each link draws its own piece of the left rail, so the current one can take the accent.
const linkClassName = [
  "block border-l border-border py-xs pr-sm text-sm text-text-secondary",
  "hover:text-text-primary",
  "aria-[current=true]:border-accent aria-[current=true]:text-text-primary",
  "outline-hidden focus-visible:focus-ring",
].join(" ")

export function OnThisPage({ sections }: { sections: DocSection[] }) {
  const ids = React.useMemo(() => sections.flatMap((s) => [s.id, ...(s.children ?? []).map((c) => c.id)]), [sections])
  const [active, setActive] = React.useState<string | undefined>(ids[0])

  React.useEffect(() => {
    const visible = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id)
          else visible.delete(e.target.id)
        }
        const first = ids.find((id) => visible.has(id))
        if (first) setActive(first)
      },
      // A heading is current while it sits in the top third, under the sticky settings bar (spacing-4xl).
      { rootMargin: "-64px 0px -66% 0px" }
    )
    for (const id of ids) {
      const heading = document.getElementById(id)
      if (heading) observer.observe(heading)
    }
    return () => observer.disconnect()
  }, [ids])

  const link = (id: string, title: string, nested: boolean) => (
    <a
      href={`#${id}`}
      aria-current={active === id ? "true" : undefined}
      onClick={() => setActive(id)}
      className={cn(linkClassName, nested ? "pl-xl" : "pl-md")}
    >
      {title}
    </a>
  )

  return (
    <aside className="sticky top-4xl hidden max-h-[calc(100dvh-var(--spacing-4xl))] w-56 shrink-0 self-start overflow-y-auto xl:block">
      <nav aria-label="On this page" className="flex flex-col gap-sm">
        <p className="text-xs font-medium text-text-secondary">On this page</p>
        <ul>
          {sections.map((s) => (
            <li key={s.id}>
              {link(s.id, s.title, false)}
              {s.children && s.children.length > 0 && (
                <ul>
                  {s.children.map((c) => (
                    <li key={c.id}>{link(c.id, c.title, true)}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}
```

- [ ] **Step 3b: Rewrite the top of `component-doc.tsx`** (imports, `ComponentDoc`, new `Section` helper). Replace the imports and the `ComponentDoc` function with:

```tsx
"use client"

import * as React from "react"
import { CheckCircleIcon, CheckIcon, CopyIcon, XCircleIcon } from "@phosphor-icons/react"

import { Button } from "@/registry/werewolf/ui/button"
import { Input } from "@/registry/werewolf/ui/input"
import { cn } from "@/registry/werewolf/lib/utils"
import type { ComponentSpec } from "@/lib/spec"
import { exampleId, SECTION_TITLES, sectionsFor, variantId, type SectionId } from "@/lib/doc-sections"
import { usage } from "@/lib/usage"
import { namesIn, parseJsx, printJsx, renderJsx } from "@/lib/jsx-lite"
import { importsFor, scopeComponents } from "@/lib/example-scope"
import {
  controlsFor,
  defaultValues,
  inactiveControls,
  previewCode,
  previewTree,
  variantTrees,
  visualEnums,
  type Control,
  type Values,
} from "@/lib/previews"
import { OnThisPage } from "./on-this-page"

// Headings clear the sticky settings bar when reached through an anchor link.
const anchorClassName = "scroll-mt-(--spacing-4xl)"

export function ComponentDoc({ spec }: { spec: ComponentSpec }) {
  const sections = sectionsFor(spec)
  const shown = new Set(sections.map((s) => s.id))
  return (
    <div className="mx-auto flex max-w-6xl gap-2xl px-xl py-2xl">
      <main className="flex min-w-0 flex-1 flex-col gap-3xl">
        <header className="flex flex-col gap-md">
          <h1 className="text-heading-1">{spec.title}</h1>
          <p className="max-w-prose text-body text-text-secondary">{spec.description}</p>
        </header>

        {shown.has("preview") && <PreviewSection spec={spec} />}
        {shown.has("usage") && <UsageSection name={spec.name} />}
        {shown.has("variants") && <VariantsSection spec={spec} />}
        {shown.has("examples") && <ExamplesSection spec={spec} />}
        {shown.has("guidelines") && <GuidelinesSection spec={spec} />}
        {shown.has("props") && <PropsSection spec={spec} />}
        {shown.has("anatomy") && <AnatomySection spec={spec} />}
        {shown.has("a11y") && <A11ySection spec={spec} />}
        {shown.has("install") && <InstallSection name={spec.name} />}
      </main>
      <OnThisPage sections={sections} />
    </div>
  )
}

function Section({ id, className, children }: { id: SectionId; className?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-lg", className)}>
      <h2 id={id} className={cn(anchorClassName, "text-heading-3")}>
        {SECTION_TITLES[id]}
      </h2>
      {children}
    </section>
  )
}

function ListBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="flex flex-col gap-sm">
      <h3 className="text-md font-medium text-text-primary">{title}</h3>
      <ul className="flex list-disc flex-col gap-sm pl-lg text-sm text-text-secondary">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

function UsageSection({ name }: { name: string }) {
  const { when, whenNot } = usage[name] ?? { when: [], whenNot: [] }
  return (
    <Section id="usage">
      <div className="grid gap-xl md:grid-cols-2">
        <ListBlock title="When to use" items={when} />
        <ListBlock title="When not to use" items={whenNot} />
      </div>
    </Section>
  )
}

function VariantsSection({ spec }: { spec: ComponentSpec }) {
  return (
    <Section id="variants" className="gap-2xl">
      {visualEnums(spec).map(([prop, p]) => (
        <VariantGroup key={prop} spec={spec} prop={prop} description={p.description} defaultValue={String(p.default ?? "")} />
      ))}
    </Section>
  )
}

function VariantGroup({ spec, prop, description, defaultValue }: { spec: ComponentSpec; prop: string; description: string; defaultValue: string }) {
  const variants = React.useMemo(() => variantTrees(spec, prop), [spec, prop])
  const all = variants.flatMap((v) => v.tree)
  const id = variantId(prop)
  return (
    <section aria-labelledby={id} className="flex flex-col gap-md">
      <div className="flex flex-col gap-xs">
        <h3 id={id} className={cn(anchorClassName, "font-mono text-md font-medium text-text-primary")}>
          {prop}
        </h3>
        <p className="max-w-prose text-sm text-text-secondary">{description}</p>
      </div>
      <ul className="grid grid-cols-2 gap-md sm:grid-cols-3">
        {variants.map(({ value, tree }) => (
          <li key={value} className="flex flex-col gap-sm">
            <div className="flex min-h-24 items-center justify-center rounded-container border border-border bg-background-page p-lg">
              {renderJsx(tree, { components: scopeComponents, values: { open: false, setOpen: () => {} } })}
            </div>
            <p className="flex items-center gap-sm text-sm">
              <span className="font-mono text-text-primary">{value}</span>
              {value === defaultValue && <span className="text-text-tertiary">default</span>}
            </p>
          </li>
        ))}
      </ul>
      <CodeBlock code={[...importsFor(namesIn(all)), "", printJsx(all)].join("\n")} />
    </section>
  )
}
```

- [ ] **Step 3c: Update the remaining sections in `component-doc.tsx`**
  - `PreviewSection`: replace its `<section aria-labelledby="preview" ...>` and `<h2 id="preview" ...>` with `<Section id="preview">` (keep the grid and `CodeBlock` inside).
  - `ExamplesSection`: `<Section id="examples" className="gap-xl">`; in `ExampleCard`, the `h3` becomes `<h3 id={exampleId(title)} className={cn(anchorClassName, "text-md font-medium text-text-primary")}>`.
  - `AnatomySection`, `A11ySection`, `InstallSection`: swap the hand-written `<section>` + `<h2>` for `<Section id="anatomy">`, `<Section id="a11y">`, `<Section id="install" className="gap-sm">`; drop their `return null` guards (the outline decides).
  - `GuidelinesSection` becomes:

```tsx
function GuidelinesSection({ spec }: { spec: ComponentSpec }) {
  return (
    <Section id="guidelines">
      <div className="grid gap-lg md:grid-cols-2">
        <RuleCard kind="do" items={spec.guidelines?.do ?? []} />
        <RuleCard kind="dont" items={spec.guidelines?.dont ?? []} />
      </div>
    </Section>
  )
}

function RuleCard({ kind, items }: { kind: "do" | "dont"; items: string[] }) {
  if (!items.length) return null
  const Icon = kind === "do" ? CheckCircleIcon : XCircleIcon
  return (
    <div className={cn("flex flex-col gap-md rounded-container border p-lg", kind === "do" ? "border-border-success" : "border-border-danger")}>
      <h3 className="flex items-center gap-sm text-md font-medium text-text-primary">
        <Icon size={20} weight="regular" aria-hidden className={kind === "do" ? "text-text-success" : "text-text-danger"} />
        {kind === "do" ? "Do" : "Don't"}
      </h3>
      <ul className="flex list-disc flex-col gap-sm pl-lg text-sm text-text-secondary">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}
```

  - `PropsSection` becomes (same props table, plus platforms note and a Slots table):

```tsx
function PropsSection({ spec }: { spec: ComponentSpec }) {
  const rows = Object.entries(spec.props)
  const slots = Object.entries(spec.slots ?? {})
  return (
    <Section id="props">
      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border-strong font-mono text-xs text-text-tertiary">
                {["Name", "Type", "Values", "Default", "Description"].map((h) => (
                  <th key={h} scope="col" className="py-sm pr-lg font-regular">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([name, prop]) => (
                <tr key={name} className="border-b border-border align-top">
                  <td className="py-sm pr-lg font-mono text-text-primary">
                    {name}
                    {prop.required && <span className="text-text-tertiary"> required</span>}
                  </td>
                  <td className="py-sm pr-lg font-mono text-xs text-text-secondary">{prop.type}</td>
                  <td className="py-sm pr-lg font-mono text-xs text-text-secondary">{prop.values?.join(" | ") ?? "-"}</td>
                  <td className="py-sm pr-lg font-mono text-xs text-text-secondary">
                    {prop.default === undefined ? "-" : String(prop.default)}
                  </td>
                  <td className="py-sm text-text-secondary">
                    {prop.description}
                    {prop.platforms && <span className="text-text-tertiary"> Only on {prop.platforms.join(", ")}.</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {slots.length > 0 && (
        <div className="flex flex-col gap-sm">
          <h3 className="text-md font-medium text-text-primary">Slots</h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-strong font-mono text-xs text-text-tertiary">
                  {["Name", "Required", "Description"].map((h) => (
                    <th key={h} scope="col" className="py-sm pr-lg font-regular">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {slots.map(([name, slot]) => (
                  <tr key={name} className="border-b border-border align-top">
                    <td className="py-sm pr-lg font-mono text-text-primary">{name}</td>
                    <td className="py-sm pr-lg font-mono text-xs text-text-secondary">{slot.required ? "yes" : "no"}</td>
                    <td className="py-sm text-text-secondary">{slot.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Section>
  )
}
```

  - Delete `TokensSection`, the `TokenValues` type, and the `Token` and `bindingsFor` imports.

- [ ] **Step 3d: Update `apps/docs/app/components/[name]/page.tsx`** remove `import { readTokenValues } from "@/lib/token-values"`; the last line of `ComponentPage` becomes `return <ComponentDoc spec={spec} />`.

- [ ] **Step 4: Run tests, verify pass** Run: `npm test -w @werewolf-ui/docs` Expected: all files pass (component-doc, sidebar, token-usage, no-references included). Then `npm run typecheck -w @werewolf-ui/docs` Expected: no errors.
- [ ] **Step 5: Commit** `git add apps/docs && git commit -m "feat(docs): component pages with usage, variants, rules and an On this page outline"`

---

### Task 5: Drop enum-only examples from specs, record the decision

**Files:**

- Modify: `components/button.spec.json` (remove examples "Variants" and "Sizes")
- Modify: `components/badge.spec.json` (remove example "Variants")
- Modify: `components/input.spec.json` (remove example "Sizes")
- Modify: `components/token.spec.json` (remove example "Colors"; keep "Color token")
- Modify: `docs/DECISIONS.md` (new dated heading before `## Open`)
- Test: `apps/docs/test/specs.test.ts` (append one test)

- [ ] **Step 1: Write the failing test** (append to `specs.test.ts`; reuse its spec loading, or load as below)

```ts
test("no example only lists the values of an enum prop (the Variants section shows them)", () => {
  const dir = path.join(repoRoot, "components")
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".spec.json"))) {
    const spec = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as { examples: { title: string }[] }
    for (const e of spec.examples) expect(["Variants", "Sizes", "Colors"], `${f}: ${e.title}`).not.toContain(e.title)
  }
})
```

- [ ] **Step 2: Run test, verify it fails** Run: `npm test -w @werewolf-ui/docs -- specs` Expected: FAIL on `button.spec.json: Variants`.
- [ ] **Step 3: Edit the four specs** delete exactly those example objects (and the trailing comma) by hand, keep formatting. Append to `docs/DECISIONS.md` before `## Open`:

```markdown
## 2026-10-05 (docs)
- Component pages (Joey, 2026-10-05): every `/components/<name>` page shows Preview, Usage (when to use, when not to use), Variants, Examples, Do and don't, Props with slots, Anatomy, Accessibility and Install, with "On this page" on the right from the `xl` breakpoint. The token table is gone from component pages; token bindings stay in the spec JSON and the Tokens page lists every token. Usage copy lives in `apps/docs/lib/usage.ts`, not in the spec. Variants render every value of every enum prop except the native `type`, so spec examples no longer list enum values one by one.
```

- [ ] **Step 4: Run tests, verify pass** Run: `npm test` (root, all workspaces) Expected: every workspace passes; note the counts for the PR body.
- [ ] **Step 5: Commit** `git commit -am "docs(specs): drop enum-only examples now that Variants renders them"`

---

### Task 6: Verify in the browser

- [ ] Create `.claude/launch.json` with a `docs` configuration (`npm run dev -w @werewolf-ui/docs`, port 3100) if missing, start it with `preview_start`.
- [ ] Open `/components/button` at desktop width (1440): three columns, the outline highlights while scrolling, anchor clicks land below the settings bar.
- [ ] Check 1024 (no right column), mobile preset (sheet sidebar, no overflow), light and dark theme.
- [ ] Open every other component page once; read console errors (none expected).
- [ ] `rg -n "\x{2014}" apps/docs docs/specs docs/plans docs/DECISIONS.md components` prints nothing.
