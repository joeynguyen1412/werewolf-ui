# Supplied-source lint (C2, pending review)

`createCore({dataUrl})` exposes `await core.lint({files, options})`. Each file has a display path and supplied source text. The operation reads no consumer files, imports or configuration and writes no files. The selected manifest supplies public aliases, token values and the compiler's upstream theme.

Options:

- `seed`: the same three choices as `generateTheme`, inheriting packaged defaults.
- `classHelpers`: extraction helper configuration from C1.
- `rules`: an array of the nine `WW_*` rule codes from `rules.mjs`, defaulting to all nine. Extraction diagnostics remain enabled.
- `maxDiagnostics`: an integer from 1 to 1,000, default 1,000. A truncated result reserves its last slot for `WW_TRUNCATED` with the omitted count. Coverage still covers the supplied files within the file limit.

Results contain `schemaVersion: 1`, the selected `dataVersion`, sorted `checkedFiles`, deterministic `diagnostics` and C1's four coverage counts. Files sort by their supplied path; diagnostics sort by path, original UTF-16 start offset and code. Limits remain 500 files and 1 MiB per file. Repeated paths and invalid options reject with `WW_ARGUMENT`. Oversized or excess source reports `WW_LIMIT`. Parser errors and unresolved expressions retain their locations and coverage.

The rules check hardcoded colors, unknown public tokens, wrong token properties, removed system utility groups, numeric/arbitrary spacing, opacity, dark variants, invalid/responsive control sizes and statically provable solid pairs. Ordinary application classes, private variables, geometry, container widths, zero spacing and supported structural values remain valid. Dimensional formulas can subtract spacing or border terms; border tokens can paint scrollbar thumbs. Transparent background/border structure, SVG currentColor inheritance, reset values and explicit forced-color system colors are not palette choices.

Suggestions have at most three compatible semantic choices, ordered by spelling or color distance with deterministic ties. The compiler derives utility metadata and availability from the generated theme. One design is cached per normalized seed/dataVersion in the owning core instance, with at most four seed designs. No consumer stylesheet is compiled.

A fix is metadata only: `{start,end,replacement}`. Unique one-edit compatible spelling corrections, established text-to-icon equivalents, exact absolute spacing and a corresponding on-solid token in one proven scope can receive fixes. Conditional/variant/state replacements that could affect another known fill remain suggestions. Literal colors receive fixes only when a static solid establishes a single role and the literal matches that role exactly in both modes. Color distance alone never grants a fix. Rem-based numeric utility spacing depends on root sizing, so it remains suggestion-only. Unreliable source mappings omit fixes.

Pairing evaluates only known sites, branches, helper variants, selector targets and states. Mutually exclusive branches, different descendant targets and pseudo-elements are separate. Known foreground overrides suppress inherited-pair claims. Unresolved overrides suppress pairing in their enclosing style context. The result does not claim whole-page contrast compliance, resolve arbitrary runtime expressions or prove the full CSS cascade. C3 owns project scanning, CLI routing, safe edit validation/application and writes; `npx werewolf-ui lint` remains unavailable in C2.
