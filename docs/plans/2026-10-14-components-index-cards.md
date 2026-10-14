# Components index cards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: use `subagent-parallel-execution` (recommended) or inline execution via `finishing-execution` to implement task-by-task. Steps use `- [ ]` checkboxes.

**Goal:** Every card on `/components` has the same height, a short summary, and a live preview that responds in place; only the card's footer opens the component page.
**Architecture:** Two pure helpers (`cardSummary` in `lib/nav.ts`, `fitScale` in a new `fit-stage.tsx`) carry the logic and get unit tests. A `FitStage` client component scales a preview into a fixed-height stage. The preview state hook moves out of `component-doc.tsx` into `lib/example-state.ts`, so each card owns live state the same way the component page does.
**Tech Stack:** Next.js 16, React 19, Tailwind v4 with Werewolf tokens, Vitest 5 (jsdom for component tests).

Spec: [docs/specs/2026-10-14-components-index-cards-design.md](../specs/2026-10-14-components-index-cards-design.md).

## Global Constraints

- Commands run from `apps/docs` unless stated: `npx vitest run <file>`; the full suite is `npm test -w @werewolf-ui/docs` from the repo root.
- No hardcoded colors, no numeric or arbitrary padding, margin, gap or space classes (`p-4`, `gap-1.5`) in `apps/docs/app` and `apps/docs/lib`: `test/registry-classes.test.ts` checks both. Sizes use the numeric scale (`h-64`).
- Opacity only through `opacity-pending|disabled|subtle`; never on text.
- Interactive surfaces: `transition-control duration-fast ease-standard` with `hover:overlay-hover`; focus with `focus-visible:focus-ring`.
- Icons: Tabler `Icon*` names, always pass `size` (16 here), color from `text-icon-*`.
- Docs and comments in English, no em dash character (`rg -n "\x{2014}" <files>` prints nothing), no names of other design systems or products (`test/no-references.test.ts`).
- Never write `npx wolf`; this change has no CLI copy.

---

### Task 1: Card summary helper

**Files:**

- Modify: `apps/docs/lib/nav.ts:42` (add `cardSummary` below `firstSentence`)
- Test: `apps/docs/test/card-helpers.test.ts` (create)

**Interfaces:**

- Consumes: `firstSentence(text: string): string` (existing, `lib/nav.ts:42`).
- Produces: `cardSummary(text: string): string`.

- [ ] **Step 1: Write the failing test** in `apps/docs/test/card-helpers.test.ts`:

```ts
// The components index shortens registry descriptions (written for agents, often listing the API) to one summary.
import { describe, expect, test } from "vitest"

import { cardSummary, components } from "@/lib/nav"

const description = (name: string) => components.find((c) => c.name === name)!.description

describe("cardSummary", () => {
  test.each([
    ["dropdown-menu", "A menu of actions behind a button."],
    ["pagination", "Moves between pages."],
    ["table", "Rows of data."],
    ["sheet", "A dialog that slides in from an edge."],
    ["sidebar", "App shell navigation."],
    ["button", "Triggers an action."],
  ])("%s", (name, summary) => {
    expect(cardSummary(description(name))).toBe(summary)
  })

  test("a colon after the first sentence does not cut it", () => {
    expect(cardSummary("Picks a date. Parts: Calendar, Popover.")).toBe("Picks a date.")
  })

  test("text with no sentence end and no colon comes back whole", () => {
    expect(cardSummary("A pill")).toBe("A pill")
  })
})
```

- [ ] **Step 2: Run test, verify it fails** — Run: `npx vitest run test/card-helpers.test.ts` Expected: FAIL, `cardSummary` is not exported (`is not a function`).
- [ ] **Step 3: Write minimal implementation** in `apps/docs/lib/nav.ts`, right after `firstSentence`:

```ts
/** A card's summary: the description up to its first sentence end or its first ": ", where a list of parts or props begins. */
export function cardSummary(text: string): string {
  const sentence = firstSentence(text)
  const colon = text.indexOf(": ")
  return colon >= 0 && colon < sentence.length ? `${text.slice(0, colon)}.` : sentence
}
```

- [ ] **Step 4: Run test, verify pass** — Run: `npx vitest run test/card-helpers.test.ts` Expected: PASS (8 tests).
- [ ] **Step 5: Commit** — `git commit -m "feat(docs): card summary cuts registry descriptions before their API lists"`

### Task 2: Fit-to-stage helper and component

**Files:**

- Create: `apps/docs/app/[lang]/(docs)/components/fit-stage.tsx`
- Test: `apps/docs/test/card-helpers.test.ts` (append)

**Interfaces:**

- Produces: `fitScale(content: Size, box: Size): number` with `type Size = { width: number; height: number }`; `FitStage(props: React.ComponentProps<"div">)`, a `div` that is the fixed-size stage (the caller sets height, padding, colors) and scales its children to fit its content box. It forwards every `div` prop (including `onClickCapture` and `data-*`).

- [ ] **Step 1: Write the failing test**, appended to `apps/docs/test/card-helpers.test.ts` (add the import at the top):

```ts
import { fitScale } from "@/app/[lang]/(docs)/components/fit-stage"

describe("fitScale", () => {
  const box = { width: 280, height: 224 }
  test("content that fits keeps its size", () => expect(fitScale({ width: 120, height: 32 }, box)).toBe(1))
  test("taller content shrinks to the box height", () => expect(fitScale({ width: 280, height: 448 }, box)).toBe(0.5))
  test("wider content shrinks to the box width", () => expect(fitScale({ width: 560, height: 100 }, box)).toBe(0.5))
  test("both: the tighter side wins", () => expect(fitScale({ width: 560, height: 896 }, box)).toBe(0.25))
  test("zero-size content (nothing rendered yet) stays at 1", () => {
    expect(fitScale({ width: 0, height: 0 }, box)).toBe(1)
    expect(fitScale({ width: 100, height: 0 }, box)).toBe(1)
  })
})
```

- [ ] **Step 2: Run test, verify it fails** — Run: `npx vitest run test/card-helpers.test.ts` Expected: FAIL, cannot resolve `fit-stage`.
- [ ] **Step 3: Write minimal implementation** in `apps/docs/app/[lang]/(docs)/components/fit-stage.tsx`:

```tsx
"use client"

// A fixed-size stage for a live preview. A preview taller or wider than the stage scales down as a whole, so every card
// on the components index keeps one height and still shows the entire component. The preview keeps working while
// scaled: anchored layers position from the trigger's transformed box.
import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

type Size = { width: number; height: number }

/** The uniform scale that fits content into a box, never above 1. Content not laid out yet (zero size) stays at 1. */
export function fitScale(content: Size, box: Size): number {
  if (content.width <= 0 || content.height <= 0) return 1
  return Math.min(1, box.width / content.width, box.height / content.height)
}

export function FitStage({ className, children, ...props }: React.ComponentProps<"div">) {
  const boxRef = React.useRef<HTMLDivElement>(null)
  const contentRef = React.useRef<HTMLDivElement>(null)
  const [scale, setScale] = React.useState(1)

  React.useLayoutEffect(() => {
    const box = boxRef.current
    const content = contentRef.current
    if (!box || !content) return
    // offset and scroll sizes ignore transforms, so measuring never feeds back into the scale it sets.
    const update = () =>
      setScale(
        fitScale(
          { width: Math.max(content.offsetWidth, content.scrollWidth), height: content.offsetHeight },
          { width: box.clientWidth, height: box.clientHeight }
        )
      )
    update()
    const observer = new ResizeObserver(update)
    observer.observe(box)
    observer.observe(content)
    return () => observer.disconnect()
  }, [])

  return (
    <div className={cn("overflow-hidden", className)} {...props}>
      {/* Flex centering lets a tall preview overflow evenly above and below, so scaling from its centre brings it back
          inside the box. */}
      <div ref={boxRef} className="flex size-full items-center justify-center">
        <div
          ref={contentRef}
          className="flex w-full shrink-0 items-center justify-center"
          style={scale < 1 ? { transform: `scale(${scale})` } : undefined}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Run test, verify pass** — Run: `npx vitest run test/card-helpers.test.ts` Expected: PASS (13 tests).
- [ ] **Step 5: Commit** — `git commit -m "feat(docs): FitStage scales a live preview into a fixed stage"`

### Task 3: Share the live preview state hook

**Files:**

- Create: `apps/docs/lib/example-state.ts`
- Modify: `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:234-250` (remove the local `useExampleValues`, import the shared one)

**Interfaces:**

- Produces: `useExampleValues(initialOpen: boolean): { values, alertVisible: boolean, setAlertVisible: (v: boolean) => void, selectedCommand: string }`, where `values` is `exampleHandlers` plus `open`, `setOpen`, `commandOpen`, `setCommandOpen`, `openCommand`, `dismissAlert`, `selectCommand`. Same behavior as today.

- [ ] **Step 1: Write the module** `apps/docs/lib/example-state.ts`, moving the function body unchanged:

```ts
import * as React from "react"

import { exampleHandlers } from "@/lib/example-scope"

/**
 * The state behind one live preview: an overlay or toast shown by state, the command palette, a dismissible alert and
 * the last chosen command. The component page and each card on the components index own one each.
 */
export function useExampleValues(initialOpen: boolean) {
  const [open, setOpen] = React.useState(initialOpen)
  const [commandOpen, setCommandOpen] = React.useState(false)
  const [alertVisible, setAlertVisible] = React.useState(true)
  const [selectedCommand, setSelectedCommand] = React.useState("")
  const values = {
    ...exampleHandlers,
    open,
    setOpen,
    commandOpen,
    setCommandOpen,
    openCommand: () => setCommandOpen(true),
    dismissAlert: () => setAlertVisible(false),
    selectCommand: (value: string) => setSelectedCommand(value),
  }
  return { values, alertVisible, setAlertVisible, selectedCommand }
}
```

- [ ] **Step 2: Update `component-doc.tsx`** — delete `function useExampleValues(...) { ... }` (lines 234-250) and add `import { useExampleValues } from "@/lib/example-state"` next to the `@/lib/example-scope` import. `exampleHandlers` stays imported there (the variants grid still uses it).
- [ ] **Step 3: Run the page tests, verify pass (refactor, no behavior change)** — Run: `npx vitest run test/component-doc.test.tsx test/preview-panel.test.tsx test/feedback-command-doc-actions.test.tsx` Expected: PASS, same counts as before the move.
- [ ] **Step 4: Commit** — `git commit -m "refactor(docs): share the live preview state hook"`

### Task 4: Live, equal-height cards

**Files:**

- Modify: `apps/docs/app/[lang]/(docs)/components/component-cards.tsx` (rewrite `CardPreview`, `ComponentCard`; pass the new string through `ComponentCards`)
- Modify: `apps/docs/lib/dictionaries/en.ts:77-80`, `apps/docs/lib/dictionaries/vi.ts:77-80` (add `index.showAgain`)
- Test: `apps/docs/test/component-cards.test.tsx` (rewrite the first two tests, add three)

**Interfaces:**

- Consumes: `cardSummary` (Task 1), `FitStage` (Task 2), `useExampleValues` (Task 3), `previewTree(spec, values, lang)` (`lib/previews.ts:1206`).
- Produces: card markup `li > article[aria-labelledby] > (div > h3 > a, p) + div[data-preview]`; dictionary key `index.showAgain`.

- [ ] **Step 1: Write the failing tests.** Replace the header comment and the first two tests of `apps/docs/test/component-cards.test.tsx`, keep the toast test, and add the new ones (setup, `render` and imports stay; add `import { cardSummary } from "@/lib/nav"` is not needed):

```tsx
// The components index renders every registry component with a preview template live inside its card, the same tree
// the component page's Preview tab renders. The card's footer (its h3 link) opens the component page; the preview
// above it responds in place and never navigates.

  const cardFor = (name: string) =>
    [...container.querySelectorAll("li")].find((li) => li.querySelector(`h3 a[href$="/components/${name}"]`))!

  test("every card has one heading with one link to its page, and no other link to a component page", () => {
    render()
    const links = container.querySelectorAll<HTMLAnchorElement>("li > article h3 > a")
    expect(links.length, "one title link per card").toBe(components.length)
    for (const link of links) {
      expect(link.getAttribute("href"), link.textContent!).toMatch(/^\/(en\/)?components\/[a-z-]+$/)
      expect(link.textContent!.trim().length).toBeGreaterThan(0)
      const article = link.closest("article")!
      expect(article.getAttribute("aria-labelledby")).toBe(link.closest("h3")!.id)
    }
    for (const preview of container.querySelectorAll("[data-preview]")) {
      expect(preview.querySelector('a[href*="/components/"]')).toBeNull()
    }
  })

  test("previews are live: nothing is inert and a preview control takes focus", () => {
    render()
    expect(container.querySelector("[inert]")).toBeNull()
    const button = cardFor("button").querySelector<HTMLButtonElement>("[data-preview] button")!
    act(() => button.focus())
    expect(document.activeElement).toBe(button)
  })

  test("a link inside a preview does not navigate", () => {
    render()
    const link = cardFor("link").querySelector<HTMLAnchorElement>("[data-preview] a")!
    const click = new MouseEvent("click", { bubbles: true, cancelable: true })
    act(() => {
      link.dispatchEvent(click)
    })
    expect(click.defaultPrevented).toBe(true)
  })

  test("every component with a preview template renders its real parts inside the card", () => {
    render()
    for (const name of Object.keys(SPECS)) {
      if (!hasPreview(name)) continue
      const preview = cardFor(name)?.querySelector("[data-preview]")
      expect(preview, `${name}: the card renders the component, not only text`).toBeTruthy()
      // Closed overlays (dialog, alert-dialog) render only their trigger, so the component's own root slot is not
      // always in the markup; some rendered registry part is.
      expect(preview!.querySelector("[data-slot]"), name).not.toBeNull()
    }
  })

  test("a dismissed toast comes back with Show again", () => {
    render()
    const card = cardFor("toast")
    act(() => card.querySelector<HTMLButtonElement>('[data-slot="toast-close"]')!.click())
    const again = [...card.querySelectorAll("button")].find((b) => b.textContent === "Show again")!
    expect(again, "Show again appears once the toast is closed").toBeTruthy()
    act(() => again.click())
    expect(card.querySelector('[data-slot="toast"]')).not.toBeNull()
    expect([...card.querySelectorAll("button")].some((b) => b.textContent === "Show again")).toBe(false)
  })
```

- [ ] **Step 2: Run test, verify it fails** — Run: `npx vitest run test/component-cards.test.tsx` Expected: FAIL (no `article`, previews are inert, no "Show again").
- [ ] **Step 3: Add the dictionary strings.** In `en.ts` under `index`: `showAgain: "Show again",`. In `vi.ts` under `index`: `showAgain: "Hiện lại",`.
- [ ] **Step 4: Rewrite `component-cards.tsx`** (imports, header comment, `CardPreview`, `ComponentCard`, the `ComponentCards` call site):

```tsx
"use client"

// The cards on the components index. Each card renders the same preview the component page renders (the spec template
// at its defaults), live: it responds in place and keeps its own state. The footer below it, the card's heading and
// summary, is the link to the component page. This is a client component because the previews hold state and several
// templates pass handlers (onRemove, onClick) that cannot cross the server boundary.
import * as React from "react"
import Link from "next/link"
import { IconArrowRight, IconChevronDown } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import { getDictionary } from "@/lib/dictionaries"
import { renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { useExampleValues } from "@/lib/example-state"
import { COMPONENT_GROUPS, cardSummary, componentHref, componentsIn } from "@/lib/nav"
import { controlsFor, defaultValues, hasPreview, previewTree } from "@/lib/previews"
import { SPECS } from "@/lib/specs"
import type { Lang } from "@/lib/i18n"

import { FitStage } from "./fit-stage"

// Links in a preview (Link, Breadcrumb, Pagination, an Alert action) point at in-page hashes; a click keeps the page.
function keepPage(event: React.MouseEvent) {
  if ((event.target as Element).closest("a[href]")) event.preventDefault()
}

function CardPreview({ name, lang, showAgain }: { name: string; lang: Lang; showAgain: string }) {
  const example = useExampleValues(true)
  const spec = SPECS[name]
  if (!spec || !hasPreview(name)) return null
  const values = defaultValues(controlsFor(spec))
  // A toast dismisses itself and the card has no control to bring it back, so it never times out here.
  const tree = previewTree(spec, name === "toast" ? { ...values, duration: "Infinity" } : values, lang)
  // A preview that removed itself (a closed toast, a dismissed alert) leaves the stage empty: offer it back.
  const dismissed = (name === "toast" && !example.values.open) || !example.alertVisible
  const restore = () => {
    example.values.setOpen(true)
    example.setAlertVisible(true)
  }
  return (
    <FitStage
      data-preview=""
      onClickCapture={keepPage}
      className="order-1 h-64 shrink-0 border-b border-border bg-background-page p-lg [&_[data-slot=toast-viewport]]:static [&_[data-slot=toast-viewport]]:w-full [&_[data-slot=toast-viewport]]:max-w-sm [&_[data-slot=toast-viewport]]:p-0"
    >
      {/* The closing toast stays in the tree so it can animate out; the button joins it. */}
      {(name !== "alert" || example.alertVisible) && renderJsx(tree, { components: scopeComponents, values: example.values })}
      {dismissed && (
        <Button size="sm" variant="secondary" onClick={restore}>
          {showAgain}
        </Button>
      )}
    </FitStage>
  )
}

function ComponentCard({
  name,
  title,
  description,
  lang,
  showAgain,
}: {
  name: string
  title: string
  description: string
  lang: Lang
  showAgain: string
}) {
  const id = React.useId()
  return (
    <li>
      {/* The footer comes first in the DOM, so the component's name is read before its controls; order-1 on the stage
          draws the preview on top. */}
      <article
        aria-labelledby={id}
        className="flex h-full flex-col overflow-hidden rounded-container border border-border bg-background-surface"
      >
        <div className="relative order-2 flex flex-1 flex-col gap-xs p-lg transition-control duration-fast ease-standard hover:overlay-hover">
          <h3 id={id} className="flex items-center justify-between gap-sm text-md font-medium text-text-primary">
            {/* The link stretches over the footer only (after:inset-0): the footer opens the page, the preview stays live. */}
            <Link
              href={componentHref(name, lang)}
              className="outline-hidden after:absolute after:inset-0 focus-visible:focus-ring"
            >
              {title}
            </Link>
            <IconArrowRight size={16} className="shrink-0 text-icon-secondary" aria-hidden />
          </h3>
          {/* Two lines are always reserved, so every footer, and every card, has the same height. */}
          <p className="line-clamp-2 min-h-[2lh] text-sm text-text-secondary">{cardSummary(description)}</p>
        </div>
        <CardPreview name={name} lang={lang} showAgain={showAgain} />
      </article>
    </li>
  )
}
```

and in `ComponentCards`, pass the string:

```tsx
<ComponentCard
  key={c.name}
  name={c.name}
  title={c.title}
  description={c.description}
  lang={lang}
  showAgain={dict.index.showAgain}
/>
```

Remove the now unused `FIT` map, the `firstSentence` import and the `exampleHandlers` import.

- [ ] **Step 5: Run test, verify pass** — Run: `npx vitest run test/component-cards.test.tsx test/card-helpers.test.ts test/i18n.test.ts test/registry-classes.test.ts test/no-references.test.ts` Expected: PASS. If the toast close button does not render in jsdom, check `toast.test.tsx:76` for the selector it uses and match it.
- [ ] **Step 6: Commit** — `git commit -m "feat(docs): live, equal-height cards on the components index"`

### Task 5: Browser verification, docs and PR

**Files:**

- Modify: `AGENTS.md` only if a status row covers the components index (none does today; leave it).

- [ ] **Step 1: Full suite** — From the repo root: `npm run build:cli && npm test`. Expected: every workspace passes; note the docs pass count for the PR body.
- [ ] **Step 2: Run the docs** — `npm run dev` (port 3100), open `http://localhost:3100/components`.
- [ ] **Step 3: Measure** — In the browser console at desktop width, every card height in the grid must be equal:

```js
new Set([...document.querySelectorAll("li > article")].map((a) => Math.round(a.getBoundingClientRect().height))).size === 1
```

Repeat at tablet (two columns) and mobile (one column) widths, and in light and dark. Expected: `true` each time. Also list each stage's scale (`[data-preview] > div > div` `style.transform`) and confirm none is below `scale(0.75)`; if one is, raise the stage from `h-64` to `h-72` and re-measure.
- [ ] **Step 4: Interact** — Switch toggles; DropdownMenu, Select, Combobox, DatePicker, ColorPicker, Popover and Tooltip open anchored to their trigger, including in a scaled card (Calendar, Command); Dialog, AlertDialog and Sheet open over the page; closing the toast shows "Show again"; the footer hover shows the overlay and a click on it opens the page; Tab order goes title link, then preview controls.
- [ ] **Step 5: Em dash and references check** — `rg -n "\x{2014}" docs/specs/2026-10-14-components-index-cards-design.md docs/plans/2026-10-14-components-index-cards.md apps/docs/app/[lang]/\(docs\)/components apps/docs/lib/example-state.ts` prints nothing.
- [ ] **Step 6: Push and open a draft PR** — Title `feat(docs): live, equal-height component cards`. Body: what changed, tests run with the pass count, screenshots before and after, what is still open (VI summaries), "Do not merge before Chief of Staff review".
