# Supplied-source lint (C2 shipped in #128)

`createCore({dataUrl})` exposes `await core.lint({files, options})`. Each file has a display path and supplied source text. The operation reads no consumer files, imports or configuration and writes no files. The selected manifest supplies public aliases, token values and the compiler's upstream theme.

Options:

- `seed`: the same three choices as `generateTheme`, inheriting packaged defaults.
- `classHelpers`: extraction helper configuration from C1.
- `rules`: an array of the sixteen `WW_*` rule codes from `rules.mjs`, defaulting to all sixteen. Extraction diagnostics remain enabled.
- `maxDiagnostics`: an integer from 1 to 1,000, default 1,000. A truncated result reserves its last slot for `WW_TRUNCATED` with the omitted count. Coverage still covers the supplied files within the file limit.

Results contain `schemaVersion: 1`, the selected `dataVersion`, sorted `checkedFiles`, deterministic `diagnostics` and C1's four coverage counts. Files sort by their supplied path; diagnostics sort by path, original UTF-16 start offset and code. Limits remain 500 files and 1 MiB per file. Repeated paths and invalid options reject with `WW_ARGUMENT`. Oversized or excess source reports `WW_LIMIT`. Parser errors and unresolved expressions retain their locations and coverage.

The rules check hardcoded colors, unknown public tokens, wrong token properties, removed system utility groups, numeric/arbitrary spacing, opacity, dark variants, invalid/responsive control sizes and statically provable solid pairs, page heights in `vh` instead of `dvh` (`WW_VIEWPORT_HEIGHT`), placeholder copy (`WW_PLACEHOLDER`: filler text in any string, TODO or FIXME in shown text, links and images that point nowhere; comments are not read), `transition-all` and `transition-colors` (`WW_TRANSITION`: they include `outline-color`, so the focus ring fades in) and numeric or arbitrary `z-index` (`WW_Z_INDEX`: stacking uses `z-base`, `z-sticky`, `z-overlay`, `z-popover`, `z-toast` and `z-tooltip`; a value that is only `var(--z-index-*)` stays valid; `after:-z-1` under a label stays allowed), plus three v2 design warnings: `WW_SURFACE` (v1 bordered `bg-background-surface` instead of `surface-panel`, extra border/ring/shadow on `<Card>` or `surface-panel`, paused `bevel-raised`, `shadow-inset` outside recessed rails, or `ring-accent`/`glow-accent` on `<Card>` or field focus), `WW_SHADOW_BORDER` (visible `border` paired with `shadow-low`/`shadow-med`/`shadow-high` instead of `ring-1 ring-border`), and `WW_GLASS` (`backdrop-blur-*` without `material-*`, `material-*` on `<li>`/`<main>`/`<body>`, or a `bg-*` fill overriding `material-*`). `WW_MOTION`, also a warning, covers motion outside the system: a raw duration, `animate-bounce` and `animate-ping`, a hover that scales, a loop or movement without `motion-safe:` (a `motion-reduce:transition-none` or `motion-reduce:animate-none` in the same class list counts as safe), a duration left outside a `motion-safe:` transition (under reduced motion it animates every property; add `transition-none`), and `ease-tactile`, `ease-seat` or `ease-spring` without its own duration. An `animation` of one second or longer may keep its raw time. Ordinary application classes, private variables, geometry, container widths, zero spacing and supported structural values remain valid. Dimensional formulas can subtract spacing or border terms; border tokens can paint scrollbar thumbs. Transparent background/border structure, SVG currentColor inheritance, reset values and explicit forced-color system colors are not palette choices.

Suggestions have at most three compatible semantic choices, ordered by spelling or color distance with deterministic ties. The compiler derives utility metadata and availability from the generated theme. One design is cached per normalized seed/dataVersion in the owning core instance, with at most four seed designs. No consumer stylesheet is compiled.

A fix is metadata only: `{start,end,replacement}`. Unique one-edit compatible spelling corrections, established text-to-icon equivalents, exact absolute spacing and a corresponding on-solid token in one proven scope can receive fixes. Conditional/variant/state replacements that could affect another known fill remain suggestions. Literal colors receive fixes only when a static solid establishes a single role and the literal matches that role exactly in both modes. Color distance alone never grants a fix. Rem-based numeric utility spacing depends on root sizing, so it remains suggestion-only. Unreliable source mappings omit fixes.

Pairing evaluates only known sites, branches, helper variants, selector targets and states. Mutually exclusive branches, different descendant targets and pseudo-elements are separate. Known foreground overrides suppress inherited-pair claims. Unresolved overrides suppress pairing in their enclosing style context. The result does not claim whole-page contrast compliance, resolve arbitrary runtime expressions or prove the full CSS cascade. C3 scanning, CLI routing, safe edit application and writes are implemented in this PR, pending review. The source-only core.lint contract remains unchanged.

The root core module also exports `applyFixes({source,diagnostics})` and
`readProjectFiles({root,paths,exclude,signal})` for C3, pending review.
The scanner returns `{files,guards,diagnostics,skippedFiles,coverage}` rather than
just source records, so callers retain partial-scan diagnostics and policy
snapshots. Loaded files contain path, content, bytes and physicalPath.
Core lint still performs no consumer IO. The mechanical fixer returns
`{content,applied,remaining}` and accepts nonempty in-bounds UTF-16 ranges.
An optional original field verifies the expected substring. Callers supply
metadata from analysis of the exact source; the CLI proves this with byte guards
and a second analysis before its transaction.
