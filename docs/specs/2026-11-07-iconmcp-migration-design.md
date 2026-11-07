# Replace Tabler with IconMCP icons

Date: 2026-11-07. Status: decided by Joey, ready to plan. Pro has its own spec in werewolf-pro (`docs/specs/2026-11-07-iconmcp-migration-design.md`), which depends on this one.

## Decisions (Joey)

- 2026-11-05: replace Tabler Icons with IconMCP (https://iconmcp.com, MIT, about 6,500 original icons on a 16 unit grid) in the docs site and the registry.
- 2026-11-05: icons on the site must always be the latest drawings. Icons in a user's project are a snapshot from install time, like any registry file.
- 2026-11-07: stroke is 1.25px at every size. This replaces "never change the stroke" in DESIGN.md 9.1.
- 2026-11-07: **outline only, with a short fill list.** IconMCP's solid style still has drawing errors, so the system never fetches it and there is no `Filled` variant any more. A selected or on state is shown by the element around the icon, not by a second icon. The exception is a short list of icons whose filled shape is the state itself, starting with `star` and `heart`: these take a `filled` prop that fills their own outline drawing with the icon color (section 3).
- 2026-11-07: the pilot on the Pro planner calendar screen passed (25 icons, dark and light). Evidence: werewolf-pro branch `chore/iconmcp-calendar-pilot`.

## What is true on `main` today

Checked against `origin/main` on 2026-11-07:

- 84 files import `@tabler/icons-react`: 42 in `registry/werewolf`, 42 in `apps/docs`. They use 153 distinct icons; 73 of them are used in `registry/`.
- 12 filled icons: `CircleCheck`, `Eye`, `Heart`, `Home`, `LayoutGrid`, `Mail`, `Moon`, `Pin`, `Search`, `Star`, `Sun`, `User`. In the registry they appear in three components:
  - `checklist.tsx`: `IconCircleCheckFilled` for a completed item in read-only mode.
  - `message-actions.tsx`: `IconPinFilled` for a pinned message.
  - `rating.tsx`: `IconStarFilled` for a full star. A half star already uses the outline `IconStar` with a gradient `<defs>` passed as children, and the star color comes from `fill-*` and `stroke-*` classes.
- `sidebar.tsx` has a `leadingIconOn` prop, documented as "the filled-variant icon for the active item".
- `registry.json` lists `@tabler/icons-react` as a dependency of 42 items. `components.json` has `"iconLibrary": "tabler"`.
- Some code types icons with `TablerIcon` (`apps/docs/lib/group-icons.tsx`, `registry/werewolf/ui/attachment-preview.tsx`).
- Tests assert Tabler class names such as `tabler-icon-plus` (attachment-preview, button, counter, data-trend and others), and some tests import Tabler icons directly.
- IconMCP has no npm package. Icons come only from its MCP server (`https://iconmcp.com/mcp`, tool `get_icon`) as an SVG string or a TSX component.

## Design

### 1. Icons are generated files in this repository

There is no package to install, so the repository keeps the drawings as source:

- `registry/werewolf/lib/icons.json`: the manifest for the registry. Each entry is `{ "export": "IconPlus", "name": "plus" }`, plus `"fillable": true` for the icons on the fill list (section 3). There is no style field: every entry is fetched with `style: "outline"`.
- `registry/werewolf/lib/icons.tsx`: generated from the manifest and committed. It is a new registry item, `icons` (`registry:lib`), installed as `@/lib/icons`.
- `apps/docs/lib/icons.json` and `apps/docs/lib/icons.tsx`: the same for icons that only the docs site uses. The docs file re-exports the registry file, so one icon is never drawn twice.

Every registry component that uses an icon imports it from `@/registry/werewolf/lib/icons` and lists `icons` in `registryDependencies`. `@tabler/icons-react` leaves every item's `dependencies` and `apps/docs/package.json`. Each component's npm dependency count drops by one; record the lower ceiling in DECISIONS (the ceiling only moves down).

### 2. The icon component

The generator writes one factory and one export per manifest entry:

```tsx
type IconProps = Omit<SVGProps<SVGSVGElement>, "stroke" | "strokeWidth" | "fill"> & { size?: number }
type FillableIconProps = IconProps & { filled?: boolean }
```

- Fillable icons (manifest `"fillable": true`) use `FillableIconProps`; every other icon uses `IconProps`, so `filled` on a non-fillable icon is a type error. `filled` sets `fill="currentColor"` on the `<svg>`, so the closed shape fills with the same color as its line, and sets `data-filled`. The stroke stays, so filled and outline have the same size and edge.
- `size` defaults to 16. Width and height are `size`. The viewBox stays `0 0 16 16`.
- `fill="none"`, `stroke="currentColor"`. `strokeWidth` is `1.25 * 16 / size`, so the line is 1.25px on screen at 12, 16 and 20px. Callers cannot pass `stroke` or `strokeWidth` (the type omits them).
- `children` render after the drawing, inside the `<svg>`, so Rating can keep passing its gradient `<defs>`.
- Color comes only from the `text-icon-*` class on the icon or its parent, as today.
- The `<svg>` sets `data-slot="icon"` and `data-icon="<name>"`. `className` is the caller's class string, unchanged. Tests assert `data-icon` instead of `tabler-icon-*`.
- No hooks and no `"use client"`, so icons work in Server Components, as the Tabler imports do today.
- Export the type `IconComponent` for props that take an icon. It replaces `TablerIcon`.

### 3. Names, the selected state and the fill list

Export names are `Icon` plus the IconMCP name in PascalCase, so an agent can find the source drawing from the code (`more-horizontal` is `IconMoreHorizontal`, not `IconDots`). There are no `Filled` names: a filled star is `<IconStar filled />`.

**The fill list.** An icon may be filled only when the filled shape is the state itself, the way a user reads a rating or a like. The list starts with two entries, both one closed path in IconMCP (checked 2026-11-07):

| Icon | Filled means | Used by |
| --- | --- | --- |
| `star` | Rated, favorited | Rating (full star), favorites |
| `heart` | Liked, saved | Like and save toggles in docs examples and Pro screens |

Adding an icon to the list is a design decision for Joey, recorded in DECISIONS. A candidate must be a single closed shape in IconMCP's drawing (otherwise its inner details fill solid). Candidates to bring up: `bookmark` (one closed path, checked) and `pin` (MessageActions).

**Everything else** shows a selected or on state with the element that holds the icon, never with a filled icon:

| Place | Off | On |
| --- | --- | --- |
| Nav item (Sidebar, BottomNav, Tabs with icons) | `text-icon-secondary` | Active item background and `text-icon-primary` on the same outline icon, as the item's own active styles already set |
| Toggled icon button (Toggle, ToggleGroup) | Outline icon | Same outline icon; the pressed fill of the button marks the state. A star or heart toggle may also pass `filled` |
| Rating star | `IconStar`, `stroke-icon-secondary` | `IconStar filled` with `text-warning`, or the existing `fill-warning stroke-warning` classes; a half star keeps its gradient `<defs>` |
| Checklist, completed | `IconCircleDashed` | `IconCircleCheck` (outline) in `text-success`, or the closest outline check-in-circle in the mapping |
| MessageActions, pinned | Outline pushpin, name Pin | Same outline pushpin and the same name Pin; `aria-pressed` and the selected fill (`bg-accent-muted`, as Toggle when on) mark the state, unless Joey adds `pin` to the fill list |

Nothing outside the fill list is filled, whether with `filled`, a `fill-*` class or a `fill` attribute.

`Sidebar`'s `leadingIconOn` stays in the API so existing code compiles, but nothing in the registry or the docs passes it, its doc comment says it is not needed, and the Sidebar spec marks it deprecated. Removing it is a later breaking change for Joey.

### 4. The generator

`scripts/icons/sync.mjs` (Node, no new dependency), with `npm run icons:sync` and `npm run icons:check`:

- `sync` reads both manifests and calls `get_icon` for each entry (`format: "svg"`, `style: "outline"`, `size: 16`, `stroke: 1.25`, `radius: 2`). It converts the SVG body to JSX and rewrites both `.tsx` files. It prints the icons whose drawing changed.
- Validate every drawing before writing it. Allow only `g`, `path`, `line`, `rect`, `circle`, `ellipse`, `polyline` and `polygon`, the geometry attributes, `transform`, `fill` and `stroke` with values `none` or `currentColor`, and `stroke-linecap` and `stroke-linejoin`. The viewBox must be `0 0 16 16`. A drawing that fails validation, or a network error, keeps the committed drawing for that icon and prints a warning. `sync` never fails the build because of IconMCP.
- `check` makes no network call. It fails when an export is missing from the manifest or the `.tsx` file, when a file does not match what the generator would write from the drawings it holds, when any manifest entry or export asks for another style or ends in `Filled`, when a `fillable` entry's drawing is not a single closed shape, when a non-fillable icon is passed `filled` or a `fill-*` class anywhere in `registry/` or `apps/docs`, or when any file in the repository still imports `@tabler/icons-react`. Add it to `npm test`.
- Keep the pilot script (`gen-icons.mjs` on the Pro pilot branch) as the starting point; this generator is its general form.

### 5. Always the latest drawings on the site

- The docs `prebuild` runs `icons:sync`. Every Vercel build of the docs therefore renders the latest drawings, and `/r/icons.json` serves them, so `npx werewolf-ui add` installs the latest drawing at that moment.
- A daily rebuild picks up new drawings without a code change: a Vercel cron or a scheduled call to a Production Deploy Hook. Not GitHub Actions (Joey saves Actions minutes, 2026-10-14). The hook secret name is open.
- `npm run dev` and `npm test` use the committed files and make no network call, so tests stay offline and repeatable. Set `ICONS_SYNC=1` to fetch in dev.
- The committed files fall behind the site between syncs. An agent runs `npm run icons:sync` and opens a PR when Joey asks, so git catches up and the change shows in a diff.

### 6. Mapping, and icons that do not match

The first deliverable is a table of all 141 outline icons (153 minus the 12 filled names; `star` and `heart` become `filled` uses of their outline icon, the other ten follow section 3): Tabler name, IconMCP name, and the rendered pair at 16px in both themes (the pilot's `compare.mjs` renders such a sheet). Joey approves it before any import is swapped. Use `search_icons` with the icon's meaning, not only its Tabler name.

The pilot found four poor matches. Do not pick for them silently; bring them to Joey with options:

| Tabler | IconMCP candidate | Problem |
| --- | --- | --- |
| `circle-dot` | `radio-button` | Empty circle, no center dot |
| `timeline` | `timeline` | Different idea: a list with dots, not a line chart |
| `dots` | `more-horizontal` | Dots are small and faint at 1.25 |
| `selector` | `chevron-up-down` | Has a middle bar |

When nothing fits, `request_icon` asks IconMCP to draw it (they say usually within a day). Until then keep the closest match and note it in the table. Never hand-draw an icon.

### 7. Rules to rewrite, with the new text

Change every place below in the same PR as the swap. The wording is final unless Joey edits it; keep it plain and without em dashes.

**DESIGN.md, line 33 (principles list):**

> - **Icons:** IconMCP outline icons (MIT) in the docs and registry, shipped as the `icons` registry item. The system does not depend on any one icon set: consumers can use any icon set or icon font.

**DESIGN.md, 9.1 (whole section):**

> ### 9.1 Icons
>
> The docs and registry use IconMCP icons (MIT) in their outline style only, generated into the `icons` registry item (`@/lib/icons` in a project). The system has no icon dependency: any icon set or icon font works, because components take any SVG-capable React node.
>
> One variant: outline. There are no solid icons and no `*Filled` names. A selected or on state is shown by the element around the icon (the active nav item's background, a pressed button's fill) on the same outline icon.
>
> The fill list is the one exception: icons whose filled shape is the state itself. Today it is `star` (rated, favorited) and `heart` (liked, saved). They take a `filled` prop that fills their own outline drawing with the icon color: `<IconStar filled />`. The off state is the same icon without `filled`. No other icon is filled, by prop, class or attribute. Adding an icon to the list is a design decision, and it must be one closed shape.
>
> Stroke is 1.25px at every size. The icon component sets it from `size`; never pass `stroke` or `strokeWidth`, and never scale an icon with CSS.
>
> | Where | Icon size |
> | --- | --- |
> | Badges (next to `font-size-xs` text) | 12px |
> | Inputs, selects, `sm`, `md` and `lg` controls, menu items | 16px |
> | `xl` controls (inputs and selects too), navigation (sidebar, tab bar) | 20px |
>
> Always pass `size` on every icon. Import the `Icon`-prefixed names (`IconHome`) from `@/lib/icons`; they work in both Server and client components. An icon the file does not have is added to the manifest (`registry/werewolf/lib/icons.json`) and generated with `npm run icons:sync`, never drawn by hand. Color comes from `color-icon-*` (or `color-text-<hue>` for hue icons, `color-icon-on-*` on solids). Any other size (empty states, illustrations) needs a design decision and must be a multiple of 4px.

**DESIGN.md, rule 23 (section 15 table), the "Do" column:**

> One icon set (IconMCP outline, from `@/lib/icons`), `size` on every icon, the stroke the component sets, color from `text-icon-*`; a selected state comes from the element around it, and only the fill list (star, heart) takes `filled` (9.1). No hand-drawn inline SVG icons. Other products' marks come from `Logo`; a product with no mark is its name in plain text, never a letter in a colored square

**AGENTS.md, Hard rules, Sources, licenses and brand.** Replace the three icon bullets with:

> - Icons: the docs and registry use IconMCP icons (MIT), outline style only, generated into `registry/werewolf/lib/icons.tsx` (registry item `icons`, `@/lib/icons` in a project) from `registry/werewolf/lib/icons.json` by `npm run icons:sync`. Never edit the generated file and never hand-draw an icon: add the name to the manifest and run the sync. Keep IconMCP's MIT notice in the generated file header. The system has no icon dependency: the docs tell users they can use any icon set or icon font. Icon color comes from `color-icon-*` tokens, never a hardcoded fill.
> - Icon variant, stroke and size: outline only, no solid icons and no `*Filled` names (IconMCP's solid style has drawing errors; Joey, 2026-11-07). A selected or on state is shown by the element around the icon. Exception, the fill list: `star` and `heart` take `filled` (`<IconStar filled />`) for rated, favorited, liked or saved; nothing else is filled. Adding to the list is Joey's call. Stroke is 1.25px at every size, set by the component; never pass `stroke` or `strokeWidth`. Size is 16px in inputs, selects and `sm`/`md`/`lg` controls, 20px in `xl` controls and navigation, 12px next to badge text. Always pass `size`.
> - Icon imports: `Icon` plus the IconMCP name in PascalCase (`IconPlus`, `IconChevronDown`, `IconMoreHorizontal`) from `@/registry/werewolf/lib/icons` in the registry and `@/lib/icons` in docs examples. They work in both Server and client components. Full rules in `DESIGN.md` 9.1.

**AGENTS.md, Hard rules, Tailwind classes and components.** In the "Touch and icons in components" bullet, replace "icons are Tabler with `size`, 16px in sm, md and lg, 20px in xl" with "icons come from `@/registry/werewolf/lib/icons` with `size`, 16px in sm, md and lg, 20px in xl, outline only". **AGENTS.md repo map:** add a row for `registry/werewolf/lib/icons.json`, `icons.tsx` and `scripts/icons/`.

**AGENTS.md, Workflow or Commands:** add `npm run icons:sync` (fetch the latest drawings) and `npm run icons:check` (offline, part of `npm test`).

**`skills/werewolf-design/SKILL.md`, line 94:**

> - Icons come from one set, IconMCP outline from `@/lib/icons`, with `size` on each; a selected state comes from the element around the icon, and only star and heart take `filled`; none drawn by hand; logos are `Logo` or plain text, never a letter in a colored square (rule 23).

Line 24 ("a hand-drawn icon") stays as it is.

**`skills/werewolf-design/references/identity.md`, rule 23, the first sentence of line 7** (keep the rest of the paragraph):

> Use one icon set for the whole product (the docs and registry use IconMCP outline icons from `@/lib/icons`), at the 1.25px stroke the component sets, with `size` on every icon and color from `text-icon-*`. Outline only: a selected or on state comes from the element around the icon; only the fill list (star, heart) takes `filled`, for rated, favorited, liked or saved.

Check its examples (lines 47 and 49 use `IconFileText` and `IconSparkles`): keep them as examples with names from the new manifest.

**`apps/docs/lib/docs/iconography.ts`, English** (Vietnamese gets the same meaning in the existing Vietnamese style):

- `description` and `intro`: "One icon set, one variant, three sizes." / "One icon set, one variant, three sizes. Every icon is an outline at the same 1.25px stroke, so a screen never mixes weights."
- `set.text`: "The docs and registry use IconMCP outline icons (MIT), installed with the components as the `icons` item. You can use any icon set or font you like."
- `weights.title`: "Variant". `weights.text`: "Outline everywhere. A selected or on state comes from the element around the icon: the active nav item's background, a pressed button's fill. Two icons can also fill, because their filled shape is the state: a star and a heart."
- `weights.rows`: `["outline", "Every icon, in every state."]` and `["`filled`", "Only `IconStar` and `IconHeart`: rated, favorited, liked, saved. The off state is the same icon without `filled`."]`.
- `weights.never`: "Never pass `stroke` or `strokeWidth`, never fill any other icon, and never draw an icon by hand; add it to the manifest instead."
- `weights.demo`: "An active nav item and an inactive one use the same outline icon; only the item's background and the icon color change. A liked heart beside an unliked one." Change the demo on the page to match: a nav pair with no filled icon, and a heart pair.
- `code.text`: "Always pass `size`. Import the `Icon`-prefixed names from `@/lib/icons`; they work in both Server and client components."
- `code.note`: "The stroke is 1.25px at every size; the component sets it from `size`. This is the set the docs and registry use, but any icon set or icon font works: the components take any SVG-capable React node."

**`apps/docs/lib/docs/usage.ts`, `icons.text`**, English and Vietnamese: "Components and docs use IconMCP outline icons, but any icon set works. Always pass a size: 16px in `sm`, `md` and `lg` controls, 20px in `xl` controls and navigation. See [Iconography](/docs/iconography)."

**`apps/docs/lib/docs/troubleshooting.ts`, `faq-icons`**, English and Vietnamese: title "Do I have to use the built-in icons?", text "No. The docs and components use IconMCP outline icons from the `icons` item, but any icon set or icon font works. Follow the sizes on [Iconography](/docs/iconography)."

**Component code comments and specs:** `sidebar.tsx` ("The Tabler icon before the label", the `leadingIconOn` comment), `components/*.spec.json` descriptions that name Tabler or a filled icon, and docs examples that pass `leadingIconOn` or a `Filled` icon.

**Also:** `components.json` `iconLibrary`: check what the CLI and the registry tooling read from it before changing it. If nothing reads it, remove it; otherwise raise it. `docs/DECISIONS.md`: a dated entry with the decisions above, the outline-only rule and its reason, the fill list (star, heart) and how an icon joins it, `leadingIconOn` deprecated, and the new dependency ceiling. Do not rewrite past DECISIONS entries that mention Tabler.

### 8. License and attribution

IconMCP is MIT, so its copyright notice must ship with the drawings. Put the notice in the header of each generated `.tsx` file and in a third-party section of `LICENSE`. Copy the exact copyright line from IconMCP's licence page; do not invent one. The docs already name Tabler as the icon set and pass `apps/docs/test/no-references.test.ts`; naming IconMCP the same way should pass too. If the test flags it, raise it with Joey instead of loosening the test.

## Order of work

1. Generator, manifests built from the inventory, the `icons` item, the mapping table and the comparison sheet. No import changes. Stop for Joey's review of the table, the four poor matches and the two filled replacements (Checklist, MessageActions).
2. Swap every import in `registry/` and `apps/docs`, replace the filled icons as in section 3, update `registry.json`, types, tests and every rule in section 7. Screenshots of every changed component page in dark and light, including Rating, Checklist, MessageActions and Sidebar active items.
3. Build-time sync and the daily rebuild (section 5).

## Tests

- `icons:check` in `npm test`: no file imports `@tabler/icons-react`, no `Filled` export, every manifest entry exported, no fill on a non-fillable icon.
- Unit tests for the generator: validation rejects a disallowed element, a hex color, a wrong viewBox, and a `fillable` entry that is not one closed shape; a network failure keeps the old drawing; JSX conversion of hyphenated attributes.
- The icon component: `strokeWidth` at 12, 16 and 20; `className` passed through unchanged; `children` render inside the svg; `data-slot="icon"` and `data-icon` set the name; `filled` sets `fill="currentColor"` and `data-filled` on star and heart; a type test that `filled` on `IconPlus` does not compile; renders in a Server Component test.
- Rating: full, half and empty stars still render with the right fill. Checklist and MessageActions: the completed and pinned states still differ visibly and in their accessible names.
- Update the existing tests that assert `tabler-icon-*` classes or import Tabler icons. Step 2 asserts `data-icon` instead.
- Every registry item that imports from `lib/icons` lists `icons` in `registryDependencies` (extend the registry test).
- Before the PR: `npm run build:cli`, `npm test` with the pass count, `npm run typecheck -w @werewolf-ui/docs`, `node packages/cli/scripts/pro-guard.mjs`, render check on the component pages, and `rg -n "\x{2014}"` on changed docs.

## Open items for Joey

- The four poor matches in section 6, and the Checklist and MessageActions replacements in section 3.
- More icons for the fill list: `bookmark` and `pin` are candidates.
- When to remove `leadingIconOn` (a breaking change).
- The daily rebuild mechanism and the secret name.
- Whether `components.json` keeps an `iconLibrary` value.
- Release note wording: components installed after the next release import `@/lib/icons` instead of `@tabler/icons-react`, and filled icons other than star and heart are gone. Projects that installed earlier keep working; `add` of a new component pulls the `icons` item.
- When IconMCP fixes its solid style, whether to use it for the fill list instead of filling the outline. Until then, outline plus `filled`.

## Workflow

Follow AGENTS.md: own worktree from the latest `origin/main`, branch `feat/iconmcp-icons`, Conventional Commits, Joey approves before every push, draft PR with test counts and "Do not merge before Chief of Staff review".
