# Component docs pages: design

Date: 2026-10-05. Status: approved by Joey in chat, 2026-10-05.

## Goal

Every component page in `apps/docs` (`/components/<name>`) reads like a finished design system page: a live example first, every prop and every variant, guidance on when to use the component and when not to, and do / don't rules. The token table goes away from the page. The page has three columns: the docs sidebar on the left, the content in the middle, "On this page" on the right.

## Scope

In:
- `apps/docs/app/components/component-doc.tsx` and `apps/docs/app/components/[name]/page.tsx`.
- New `apps/docs/lib/usage.ts`, `apps/docs/lib/doc-sections.ts`, `apps/docs/app/components/on-this-page.tsx`.
- `apps/docs/lib/previews.ts`: a helper that lists the visual enum props.
- Specs: remove the examples that only enumerate an enum (Button "Variants" and "Sizes", Badge "Variants", Input "Sizes", Token "Colors").
- Tests in `apps/docs/test/`.

Out:
- The Tokens and Colors pages (they can reuse "On this page" later).
- The spec schema. Usage text lives in the docs app (Joey's call), not in the spec.
- Rendered do / don't illustrations. Guidelines stay text.

## Layout

```mermaid
flowchart LR
  subgraph R["Root layout (unchanged)"]
    S[Sidebar, w-60, md and up]
    subgraph CC["Content column"]
      Bar[Sticky settings bar]
      subgraph M["wrapper max-w-6xl: content + 224px column from xl"]
        C[Page content, fills the column]
        T[On this page, sticky, xl and up]
      end
    end
  end
  S --- Bar
```

- Below `xl` (1280px, a Tailwind default breakpoint) the right column is hidden and the content takes the full width. The mobile sheet sidebar is unchanged.
- "On this page" is a `nav` labelled "On this page", sticky under the settings bar. It lists every h2 and, nested one level, the h3 groups of Variants and each Example.
- Scroll spy: an IntersectionObserver on the section headings marks the current item with `aria-current="true"`. Clicking an item is a plain anchor link. Headings get a `scroll-margin-top` so the sticky bar does not cover them.

## Section order

| # | Section (id) | Source | Shown when |
| --- | --- | --- | --- |
| 1 | Header (title, description) | spec | always |
| 2 | Preview (`preview`) | spec + preview template (unchanged playground) | the component has a preview template |
| 3 | Usage (`usage`): When to use / When not to use | `lib/usage.ts` | always (a test requires content) |
| 4 | Variants (`variants`), one h3 per visual enum prop | spec enum props + preview template | at least one visual enum prop |
| 5 | Examples (`examples`), one h3 per example | spec | at least one example |
| 6 | Do and don't (`guidelines`) | spec guidelines | at least one rule |
| 7 | Props (`props`), plus a Slots table | spec props and slots | at least one prop or slot |
| 8 | Anatomy (`anatomy`) | spec | at least one part |
| 9 | Accessibility (`a11y`) | spec | always |
| 10 | Install (`install`) | registry name | always |

Removed: the Tokens section. Token bindings stay in the spec JSON (agents and tests read them), and the `/tokens` page still documents every token.

## Units

- `lib/doc-sections.ts`: `sectionsFor(spec): { id, title, children? }[]`. Pure. Returns only the sections the page renders, in order. Both `ComponentDoc` and `OnThisPage` consume it, so the outline always matches the page.
- `lib/usage.ts`: `usage: Record<string, { when: string[]; whenNot: string[] }>`, keyed by registry name, English, written for all 7 components from each component's spec, `DESIGN.md` and the werewolf-design skill. Plain text only, no token names: `apps/docs/test/usage.test.ts` rejects any word that is a token name (the `token-usage` test scans only `.tsx` files, so it does not cover this copy).
- `lib/previews.ts`: `visualEnums(spec)` returns the enum props worth showing as variants: every enum except native ones (`type`). Values render through the existing preview template with the other controls at their defaults, so each cell is the real component.
- `component-doc.tsx`: new `UsageSection`, `VariantsSection` (a labelled grid of cells per prop, the prop description, one code block per group), restyled `GuidelinesSection` (two cards, Check / X icons, success / danger colors from status tokens), Slots table under Props, `TokensSection` and the `values` prop removed.
- `on-this-page.tsx`: client component, takes the sections list, owns the scroll spy.

## Testing

- Every id in `sectionsFor(spec)` exists in the rendered page, and every h2 / h3 id on the page is in the outline (all specs).
- Every `registry:ui` component has a usage entry with at least one `when` and one `whenNot`, no line is blank or names a token, and every "Use <Name>" names a `registry:ui` component (`apps/docs/test/usage.test.ts`).
- The Variants section renders every value of every visual enum prop, labelled.
- The page has no `id="tokens"`.
- Existing suites stay green: examples round-trip, `token-usage`, `no-references`, component tests that read spec examples.

## Open

- None.
