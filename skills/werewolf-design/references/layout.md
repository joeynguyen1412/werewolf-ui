## Layout

Pair with: `references/glass.md` for phone filter sheets, floating overlays and translucent sticky bars; `references/surfaces.md` for shadowed floating layers, cards and nested radii; `references/size-loading.md` for cover images, opacity and loading states.

### 22. App content sits in one inset panel

Checked by: judgment

An app screen with a Sidebar puts the Sidebar on the sunken canvas and the page content in one panel beside it, so the content reads as one sheet and the navigation recedes. `<Sidebar inset>` takes the sunken fill and drops its edge; `<SidebarInset>` is the panel: a `main` filled with the page color, with the page radius, a border, 8px from the canvas edges and 32px of padding (`p-2xl`), full bleed with `p-lg` below md.

- SidebarInset owns the page padding. Don't pad the content again and don't wrap the page in a Card: it already is the panel.
- Separate sections inside it with `gap-2xl`, the same as its padding.
- Cards on it are borderless `surface-panel` (the Card default): the surface fill and `shadow-panel`, with no `border border-border`. Related metrics share one Card divided by `border-s` or `border-t`, not a row of small Cards. Below md a frame of four metrics becomes a 2 by 2 grid in the same frame (`grid-cols-2 md:grid-cols-4`); three or five stack in one column divided by `border-t`.
- Open a record in a right Sheet when people check it and go back to the list; give it its own page when it has Tabs or history, needs a link to share, or people stay on it.
- An app whose navigation is one flat row, with no groups or nested items, uses the topbar layout instead (DESIGN.md 9.8): a sticky header with a `border-b` and the content straight on the page, with no inset panel.

```tsx
// Do
<SidebarProvider>
  <div className="flex h-dvh bg-background-sunken">
    <Sidebar inset>...</Sidebar>
    <SidebarInset className="gap-2xl">
      <h1 className="text-heading-2">Overview</h1>
      <Card className="grid grid-cols-2 md:grid-cols-4">...</Card>
    </SidebarInset>
  </div>
</SidebarProvider>
// Avoid
<Sidebar>...</Sidebar>
<main className="p-8"><Card className="p-6">...whole page...</Card></main>
```

## Screens

### 27. A dialog with several regions puts each in a sunken well

Checked by: judgment

A dialog holds as much as its task needs. When it shows two or more separate regions (a preview and a list, a summary and a form), each region sits in a well: `bg-background-sunken` with `border border-border` and no shadow, 4px or 8px in from the dialog edge, its radius the dialog's `radius-shell` minus that gap (rule 10). Never put a raised or surface card inside a dialog: no layer is lighter than raised, so a card that lifts off the dialog has nowhere to go in dark mode. The header and footer text lines up with the text inside the wells (rule 26). A dialog with one region and AlertDialog stay flat.

```tsx
// Do
<DialogContent className="gap-xs p-xs">
  <DialogHeader className="px-lg pt-lg">...</DialogHeader>
  <div className="rounded-[max(calc(var(--radius-shell)-var(--spacing-xs)),0px)] border border-border bg-background-sunken p-lg">...</div>
  <div className="rounded-[max(calc(var(--radius-shell)-var(--spacing-xs)),0px)] border border-border bg-background-sunken p-xs">...</div>
  <DialogFooter className="px-lg pb-lg">...</DialogFooter>
</DialogContent>
// Avoid: light cards lifted off a gray dialog
<DialogContent className="bg-background-sunken">
  <Card>...</Card>
  <Card>...</Card>
</DialogContent>
```

### 28. A table on a phone either scrolls or becomes rows

Checked by: judgment

Below md a table takes one of two forms, and the screen says which. A table people compare across columns (prices, metrics, a permission matrix) keeps its columns, scrolls sideways inside its container and pins its first column with `sticky start-0` and `border-e border-border`. A list of records people open (customers, orders, tickets) turns each row into two lines: the name and the main figure first, the details and the status Badge second; the other columns move to the record's page. Rows stay at least 44px tall. Filters fold into the search field and a Filters button that opens a bottom Sheet, and pagination keeps Previous, Next and the range shown. Never shrink the text to make the columns fit.

```tsx
// Do: records become rows below md
<Table className="hidden md:table">...</Table>
<ul className="flex flex-col md:hidden">
  <li className="flex min-h-11 flex-col justify-center gap-2xs border-b border-border py-sm">...</li>
</ul>
// Avoid: every column squeezed onto a phone
<Table className="text-xs">...</Table>
```

### 29. Below md, an overlay changes frame by what it holds

Checked by: judgment

A dialog has no limit on what it holds; on a phone its frame follows its content. AlertDialog stays a centered dialog. A dialog that fits the phone screen stays a dialog, full width minus `spacing-lg` on each side. A dialog that has to scroll on a phone (several regions, a table, a preview) becomes a bottom Sheet that grows with its content, `size="lg"` (up to three quarters of the screen) or `size="full"`. A short choice (sort, pick one) is a bottom Sheet `size="sm"`. A form in a right Sheet opens as a bottom Sheet with a full-width primary Button; a form that needs its own link is a page with a sticky action bar (`border-t`, plus the bottom safe area). Changing the frame at md is a layout change, like the Sidebar turning into a Sheet, so it keeps rule 16: a component's size never changes at a breakpoint.

```tsx
// Do: a dialog that would scroll on a phone
<Sheet open={open} onOpenChange={setOpen}>
  <SheetContent side="bottom" size="lg">...</SheetContent>
</Sheet>
// Avoid: a wide dialog squeezed onto a phone
<DialogContent size="xl">...a table and a preview...</DialogContent>
```

### 30. Hide what a role can never use, explain what it can't use yet

Checked by: judgment

Hide a control, and its navigation item, when the person's role will never be allowed to use it. Keep it visible and disabled when they could get it (ask an admin, change the plan) or when its place explains the screen, and say why: in helper text, or in a Tooltip on a focusable wrapper, because a disabled button takes no focus and its own Tooltip never opens from the keyboard. A value the person can read but not change shows as text (Metadata), not as a disabled Input. A whole page they can't open is an EmptyState that says who can grant access.

```tsx
// Do
<Tooltip content="Only admins can export">
  <span tabIndex={0} className="inline-flex"><Button disabled>Export</Button></span>
</Tooltip>
// Avoid: disabled with no reason, or a disabled field that is only there to be read
<Button disabled>Export</Button>
<Input disabled value="Northwind" />
```

### 31. Cut text only where the slot has a fixed width

Checked by: judgment

Truncate to one line only in slots with a fixed width: table cells, list rows, Sidebar items, tabs. Always leave a way to read the whole text (the record's page, a Tooltip, `title`). Headings, body text, errors and toasts wrap and are never cut. Button labels and Badges stay on one line: write a shorter label instead of cutting it. Format numbers and dates for the page's language with `Intl` (12.480 in Vietnamese, 12,480 in English) and set them in mono with `tabular-nums`. Check every screen with long Vietnamese strings, marks included, at heading sizes.

```tsx
// Do
<TableCell className="max-w-60 truncate" title={name}>{name}</TableCell>
<h2 className="text-heading-2">{title}</h2>
// Avoid
<h2 className="truncate text-heading-2">{title}</h2>
```
