# Inset app layout

Date: 2026-10-20. Owner: Joey. Status: draft, waiting for approval.

## Goal

Every app built with Werewolf gets one page layout: the Sidebar sits directly on the page canvas, and the page content sits in one inset surface with large corners and 32px of padding. Werewolf ships it as a free primitive so agents never assemble the classes by hand. Pro screens (separate private repository) use the same primitive for their app chrome.

## Decisions

| Question | Decision |
| --- | --- |
| Scope | Free primitive in this repository (Sidebar `inset` prop, new `SidebarInset`), a new DESIGN.md section and a composition rule. The docs site keeps its current layout. Pro screens are a separate PR in the Pro repository (Joey, 2026-10-20). |
| API | Extend the existing Sidebar, no new registry item (Joey, 2026-10-20). Rejected: a standalone `AppShell` component (new spec, registry item and docs page for no extra capability today); a class recipe only (agents drift on padding and radius). |
| Where the rule lives | DESIGN.md in this repository only. The Pro repository follows it and keeps only screen recipes. |
| New tokens | None. The layout uses `color-background-page`, `color-background-surface`, `color-border`, `radius-page`, `spacing-sm`, `spacing-lg` and `spacing-2xl`. |

## Anatomy

```mermaid
flowchart LR
  subgraph Page["SidebarProvider root: bg-background-page"]
    S["Sidebar inset<br/>bg-background-page, no border"]
    subgraph M["SidebarInset (main)<br/>bg-background-surface, border, rounded-page, m-sm"]
      C["Page content<br/>p-2xl (p-lg below md)<br/>sections gap-2xl"]
      K["Cards: border, no shadow"]
    end
  end
  S --- M
  C --> K
```

Layer order stays page, surface, raised (DESIGN.md 5.1). Cards inside the inset keep `bg-background-surface` with `border border-border`, so the border carries the structure, as principle 6 asks.

## API

```tsx
<SidebarProvider defaultValue="overview">
  <div className="flex h-dvh bg-background-page">
    <Sidebar inset>...</Sidebar>
    <SidebarInset>
      <h1 className="text-heading-2">Overview</h1>
      ...
    </SidebarInset>
  </div>
</SidebarProvider>
```

`Sidebar`:
- New boolean prop `inset` (default `false`). When set: `bg-background-page`, no border on the content edge, `--ring-offset-color` follows the page. Everything else (rail, offcanvas, mobile Sheet, `variant`) is unchanged. `inset` and `variant` are independent: `variant` sets the navigation structure, `inset` sets the chrome.

`SidebarInset` (new export from `sidebar.tsx`):
- Renders `<main data-slot="sidebar-inset">`, accepts `React.ComponentProps<"main">`.
- From md up: `m-sm` (the inset from the canvas edge, so the surface edge sits 8px from the screen and from the sidebar), `rounded-page`, `border border-border`, `bg-background-surface`, `p-2xl`, `min-w-0 flex-1 overflow-y-auto`.
- Below md (the Sidebar is a Sheet there): full bleed, `m-0 rounded-none border-0 p-lg`.
- Sets `--ring-offset-color` to the surface.
- On the side that touches the screen edge on mobile, adds the safe area inset with the allowed calc form.
- No motion of its own (static container, exempt by DESIGN.md 11). The Sidebar width transition already moves its edge.

## DESIGN.md and skill changes

- New section "App layout" (after 9.3): the anatomy above, the token list, and when to use it (every app screen with a Sidebar; marketing pages and the docs site are out of scope).
- Composition rule 22 in DESIGN.md 15 and in `skills/werewolf-design/SKILL.md`: "App content sits in one inset surface". Binding: `Sidebar inset` with `SidebarInset`; content padding comes from SidebarInset, never re-padded; sections inside it are separated by `gap-2xl`; related metrics share one bordered frame divided by `border-s` / `border-t` instead of a row of small Cards.
- `docs/DECISIONS.md`: a dated entry for the layout and the 32px padding.

## Spec, docs and tests

- `components/sidebar.spec.json`: the `inset` prop, the `inset` slot in anatomy, token bindings for SidebarInset, one example.
- Docs page `/components/sidebar`: one "Inset layout" example.
- New test `apps/docs/test/sidebar-inset.test.tsx`: `inset` drops the edge border and uses the page fill; SidebarInset renders a `main` with the bound classes; the existing token-binding check passes for the new bindings.
- `npm test`, docs typecheck and `npm run build:cli` pass before the PR.

## Out of scope

- The docs site layout.
- A page header component (title plus actions). Pro screens compose it from heading classes and Button.
- Pro screens: spec in the Pro repository (`docs/specs/2026-10-20-app-shell-design.md`).
