# Chart design

Status: approved by Joey on 2026-10-16, with implementation authorized in the same reply. Survey completed on 2026-10-16 against seven live dashboard previews. Interactive motion only, without chart drawing or number animation, is approved by Joey on 2026-10-16.

Update 2026-10-18: the dashboard screens described below no longer ship with Chart. They moved to the private Pro repository as a page block; see the 2026-10-18 entry in [DECISIONS](../DECISIONS.md).

## Purpose and confirmed scope

Build handwritten chart rendering with an independent Werewolf API and existing tokens. Cover the chart forms across all seven dashboard compositions and the supporting tables inside those demos. Separate table templates are outside scope.

Deliver the registry item, draft component spec, component page, live playground, component index preview, seven practical dashboard examples and regression coverage together. Every dashboard uses original, explicitly illustrative datasets and copy. Reference screenshots, implementation code, brand assets, product names and sample datasets do not enter the repository.

DataTrend is already on main through PR #169. Reuse its whole metric block: optional leading icon, label, value, trend, change and comparison. Up uses success, down uses danger and flat is neutral. Do not add a tone override or use the sparkline color to change that contract. Card supplies its own surface, border and padding.

## Survey coverage

This is a structural inventory, not a claim that Chart is implemented. Full live previews were inspected, including their lower sections. Chart forms take precedence over template directory summaries: the asset view currently renders one filled value series, while its directory summary also describes stacked composition through time. Support both.

| Demo to build | Plot forms and variations | Supporting data and controls |
| --- | --- | --- |
| Product activity | Three-series time line; metric sparklines; normalized horizontal composition bars; proportional bars inside table cells | Page activity and event tables; refresh keeps current values visible |
| Audience comparisons | Metric sparklines with several comparison periods; multiple filled time series; audience composition bars | Acquisition table with proportional cells and changes; shared period, audience and device controls |
| Business review | Filled current period with a dashed comparison line; plain current/prior lines; goal attainment bars | Scorecards, owner and target metadata, commentary rail; comparison period control |
| Conversion and retention | Ordered horizontal funnel bars; stage conversion and drop-off summaries; multi-series conversion line; triangular cohort matrix | Cohort sizes, percentages, explicit unobserved cells and bucket legend; period and segment controls |
| Asset allocation | Single area and stacked area variation; metric and table-cell sparklines | Ranked contributors, market summary and sortable asset table; period control |
| Delivery tracking | Horizontal range timeline with a current-position marker; segmented donut; actual/ideal burndown with a dashed comparison | Workstream table with progress, owner, due position and status; blocker detail; phase filter |
| Service operations | Metric sparklines; percentile time lines; region time lines; per-service daily uptime strips | Alert rail and service breakdown rows; time window, environment and region filters |

The resulting type inventory is `line`, `area`, `bar`, `sparkline`, `composition`, `donut`, `funnel`, `timeline`, `cohort`, `uptime` and `activity`. Bar supports horizontal and vertical orientation plus grouped, stacked and percentage layouts. Area supports overlaid and stacked series. Inline proportional data bars reuse compact bar rendering; goal and completion bars reuse Progress.

Live interaction sampling confirmed time-window changes update time-axis labels and hovering a time plot reveals a shared point label with formatted series values. Other reference interactions are not assumed to work merely because their controls are present. Our demo controls must change the relevant local dataset and its derived metric/table views.

## Alternatives and recommendation

1. **One typed Chart component, recommended.** `type` selects a discriminated TypeScript contract. The registry, neutral spec and playground expose one entry. Internal renderers remain separate, so one large component does not own every geometry algorithm.
2. **Separate public components for each family.** Names are explicit, but common interactions, docs and props multiply across ten entry points.
3. **A public grammar of axes, marks and series children.** Flexible for arbitrary visualization, but exposes more concepts and permits invalid combinations that agents must diagnose.

Choose the first approach for the surveyed dashboard scope. Do not build a general visualization language, backend analytics engine, custom expression language or arbitrary color API.

## Architecture and composition

```mermaid
flowchart TD
  D[Caller data and series] --> V[Validate and normalize by chart type]
  V --> M[Stable identities, domains and display model]
  M --> G[Family geometry: Cartesian, radial, range or matrix]
  M --> T[Accessible data table and formatting]
  G --> F[Responsive figure and interaction layer]
  M --> F
  F --> L[Legend and shared tooltip]
  C[Dashboard Card] --> DT[Existing DataTrend]
  C --> F
  C --> TB[Existing Table and Progress compositions]
```

`registry/werewolf/ui/chart.tsx` is the public entry. Private helpers in `registry/werewolf/lib/chart/` handle validation, scales, paths, layout and interaction without a public second API. The registry item includes every helper file and installation dependency. Split renderer files when needed rather than putting every family into a large switch body.

Use native SVG for line, area, bar, radial and range geometry; use semantic tables for the cohort matrix and native layout plus SVG for uptime. Geometry is calculated from data, not hardcoded screenshots. No new chart dependency is proposed. Existing Button, Table and related registry primitives provide controls and data views.

A figure supplies its accessible name, description and chart state. A tooltip is a raised floating surface with a ring and shadow, outside the SVG. Text uses text-role tokens rather than inheriting a series color. A legend sits outside the plot. Card remains optional and does not get nested inside another Card.

## Public API proposal

The public component is `Chart`. Common options live in a shared base type; type-specific options form a discriminated union. A line chart cannot accidentally accept timeline data. Object props in the draft neutral spec use `tsType` for their exact shape. No spec-schema relaxation is planned.

| Common prop | Contract |
| --- | --- |
| `type` | Required chart form from the ten types above |
| `label` | Required accessible chart name |
| `description` | Optional explanatory text, available in the figure description |
| `height` | Plot height in CSS pixels, default 256; sparkline default 48 and compact bar default 32. Chart geometry is not a control height. Width follows its parent. |
| `legend` | Show the type's legend; default true except sparkline and single-series bar. More than four categories always retain direct labels or distinct patterns. |
| `interactive` | Default true except sparkline. Enables pointer, touch and keyboard point inspection. |
| `pending` | Keep current data visible, dim only the plot with opacity-pending and mark the figure busy |
| `table` | `toggle` (default), `visible` or `hidden`. Hidden keeps the semantic data table accessible through visually hidden presentation. Sparkline defaults to hidden to avoid a control in every table cell. |
| `labels` | Localized strings for view/hide data, loading, empty data, missing value, unobserved, invalid input and no visible series; defaults supplied |
| `locale` | Number-formatting locale, default `en`. The same explicit locale is used on server and client. |
| `formatValue` | Format a finite number and series or item id; default number formatting with locale. Formatting never changes geometry. |
| `className`, native figure attributes | Style and describe the figure without replacing required internal semantics |

A data refresh is owned by the caller. The demos use a transition and retain the previous dataset while pending. Initial loads compose SkeletonGroup and useSkeletonDelay outside Chart. Fetch failures appear through an adjacent Alert with retry, while existing data remains readable. No fetch, request cancellation or remote service is built into Chart.

### Cartesian data

Line, area, bar and sparkline use:

```ts
type ChartSeries = {
  id: string
  label: string
  comparison?: boolean
}

type ChartRow = {
  id: string
  label: string
  x?: number
  values: Record<string, number | null>
}
```

`data` is an ordered array of rows. `series` fixes identities and palette positions. Series values reference `series.id`, not arbitrary object paths. Ids are unique. A missing series value is treated as null and is shown as missing, never zero. Comparison series use a dashed stroke and their own ordered chart color. No generic gray comparison series: gray remains reserved for Other and no data.

Cartesian options:

- `xScale`: `category` by default, or `linear` / `time`. Numeric modes require finite, strictly ascending `x` values; time uses epoch milliseconds. Formatting and display timezone belong to `formatX`. Category mode spaces rows evenly and uses their labels.
- `formatX`: optional numeric-axis label formatter. Tooltip and table always retain the full point label even when ticks are thinned.
- `domain`: optional finite ascending `[min, max]` for the value axis. A bar domain must include zero and every finite value; clipping a bar baseline would misrepresent its size. A line or area domain must contain its values too. Auto domains handle constant and empty ranges without division by zero.
- `axes`: defaults true except sparkline. `grid` follows the same default. Turning off axes does not remove accessible values.
- `hiddenSeries`, `defaultHiddenSeries`, `onHiddenSeriesChange`: controlled or uncontrolled legend visibility, keyed by stable series ids. Palette roles retain their positions when a series is hidden. Hiding every series keeps the legend and a clear message so it can be restored.
- `stack`: area only, `none` (overlaid, default) or `normal` (sum). Stacked area accepts nonnegative values; null splits a stack at that row rather than implying zero.
- `layout`: bar only, `grouped` (default), `stacked` or `percentage`. Grouped and stacked bars support signed values with separate positive/negative accumulators; percentage requires nonnegative values. A zero-total row produces no segments and a zero-total label.
- `orientation`: bar only, `vertical` (default) or `horizontal`.
- `compact`: bar only, removes axes and legend and uses a short plot for a numeric table cell. Still exposes its full value, label and domain in accessible text. It does not turn arbitrary amounts into a progress percentage.

Sparkline is the line renderer without axes, grid or legend, with exactly one series. Do not color it by price direction or reuse DataTrend status colors. Its series uses color-chart-1; DataTrend separately expresses the change direction. All types draw their final geometry immediately.

### Part-to-whole and funnel data

Composition, donut and funnel use ordered items:

```ts
type ChartItem = {
  id: string
  label: string
  value: number
  role?: "series" | "other"
}
```

Each item is nonnegative. `role="other"` is available only to composition and donut and uses neutral styling; it does not consume a palette position. The component never invents an Other total or silently groups categories. More than eight colored categories requires the caller to aggregate explicitly.

Composition renders one normalized horizontal bar with segment values and percentages outside the fill. Donut uses the same parts and total; its hole can show a formatted total on a neutral surface. Values and labels never sit on colored sectors. Direct labels with leaders or distinct patterns identify more than four parts. A zero-total dataset shows an explicit empty-total message, not a full ring or a fabricated percentage.

Funnel keeps the input stage order and renders a horizontal bar per stage on one shared zero baseline. It is not a centered trapezoid. Stages must be non-increasing; invalid increases are reported rather than clamped. Every stage shows its raw amount, share of the first stage and conversion from the previous stage. Zero denominators render the localized missing-rate label. A zero stage followed by a positive value is invalid. It can have more than eight stages by keeping one chart color and using direct stage labels.

### Timeline data

```ts
type ChartRange = {
  id: string
  label: string
  start: number
  end: number
  status?: "neutral" | "success" | "warning" | "danger"
  statusLabel?: string
}
```

Timeline takes `data`, a required finite ascending `range` and optional `marker: { value: number; label: string }`. Values share caller-defined units, such as project days or epoch milliseconds. `formatX` formats ticks and inspected ranges. Status text defaults to On track, At risk, Blocked or No status, with localized replacements in labels and a per-entry statusLabel override. Entries must fit the range and start no later than they end; a zero-length entry draws a milestone marker.

Uncategorized ranges use color-chart-1. An explicitly provided status uses the corresponding status solid plus a readable external status label and distinctive mark. Neutral uses a neutral boundary. The component does not infer status from time or DataTrend direction. A marker outside the range is omitted visually but its labeled position remains in the description. Range bars are read-only; drag scheduling is outside scope.

### Cohort data and intensity

```ts
type ChartCohortRow = {
  id: string
  label: string
  size: number
  values: Array<number | null>
}
```

Cohort takes row data and a `columns` array of unique `{ id, label }` objects. Values are percentages from 0 through 100. Every row has one cell per column; null means not yet observed and has different accessible text from zero percent. Cohort sizes are nonnegative integers. This matrix does not invent values for recent cohorts.

Existing tokens have categorical chart roles and no sequential lightness ramp. Use five ordered pattern-density buckets in color-chart-1 on a neutral surface, with an explicit legend. Default bounds are `[20, 40, 60, 80]`; a `thresholds` tuple of four strictly increasing bounds inside (0, 100) can replace them. These are presentation bands, not business success thresholds.

Place the density glyph in a dedicated part of each cell and the numeric label on the neutral surface beside it, never over a solid series fill. Bucket density increases monotonically; null has a labeled neutral missing marker. This preserves a heatmap scan pattern without new colors, free opacity or color blending. A conventional shaded heatmap would require a separate token decision; this proposal does not fabricate that scale.

### Uptime data

```ts
type ChartUptimeSample = {
  id: string
  label: string
  status: "success" | "warning" | "danger" | "unknown"
  availability: number | null
}

type ChartUptimeRow = {
  id: string
  label: string
  samples: ChartUptimeSample[]
}
```

Uptime draws one chronological strip per row, with status solids and distinct marks for operational, degraded and down states; unknown uses a neutral missing marker. Localized status labels are available through `labels`. Availability is 0 through 100, null for unknown. Known states require a finite availability, while unknown requires null. Sample ids and labels align across rows. A missing period is an explicit unknown sample, not a shortened row.

A row's summary is the arithmetic mean of known, equal-duration samples, with coverage stated. An all-unknown row has no computed availability. Do not equate the count of green cells with uptime. Unequal periods must be normalized by the caller before using this equal-period strip.

Cells are square, at least 8px, use the theme inner radius and keep a fixed gap. They do not stretch to the plot width. Rows still share one horizontal scroller, and a 44px target picks the period under the pointer.

### Activity data

```ts
type ChartActivityDay = {
  id: string
  label: string
  date: string
  value: number | null
}
```

Activity draws one calendar: columns are weeks and rows are the seven weekdays. `weekStartsOn` is 0 (Sunday) or 1 (Monday). Dates are real `YYYY-MM-DD` days and are unique. A value is null or a finite number from 0 up. Null is unobserved and draws an empty cell with a dashed edge. Zero draws an empty neutral cell. Positive values use four strength bands of color-green, and the strongest band is the solid, because no text sits on the cell. The legend reads Less to More. The figure title prefixes the sum of known values. Month names sit on the first week of a month when the next name is at least two columns away. Monday, Wednesday and Friday are labeled. Activity does not replace uptime: uptime stays a per-service status strip.

## Visual rules and token bindings

- Series consume color-chart-1 through color-chart-8 in chartPalette order. No hue picking, arbitrary color prop, alpha fill or inferred good/bad chart color. Soft backgrounds follow the same roles; opaque gradients may fade from the soft role to the neutral surface (approved visual revision below).
- Axes and readable labels use color-text-secondary; important values use color-text-primary. Ticks and inspected values use the UI font with tabular figures; technical tables may use font-family-mono. Ticks and captions use font-size-xs; body and controls use font-size-sm.
- Grid uses color-border. Joey's later 2026-10-16 decision removes backing contours from data lines and borders from bars. Inspected line and area points use series fill, a 2px color-border-chart-marker border (white in both themes) and drop-shadow-low. Isolated observations use the same visible point treatment. This supersedes the previous backing-contour requirement; token math and contrast thresholds remain unchanged.
- Line styles, marker shapes, fill patterns and direct labels distinguish series. More than four series always get patterns or direct labels even when a legend is hidden. Stacked and overlaid areas use approved soft background fills and colored lines. More than four series use patterns. Do not approximate translucent fills with a free opacity value.
- Other uses neutral styling and its explicit label. No data never consumes a colored series slot.
- Tooltip uses color-background-raised, text-role tokens, ring-border, shadow-med and z-tooltip. The focus outline uses focus-visible:focus-ring and is never faded.
- Layout uses spacing tokens. Plot geometry, dash lengths, SVG marker shapes and stroke multiples are visualization dimensions, not padding or control heights. Legend and table buttons use existing control sizing and hit-area extensions.
- Dark is default and light follows data-theme; no dark variants. The visual revision adds only the eight approved soft background aliases. It preserves the seed, approved palette order, fonts and color math.

## Interaction, accessibility and responsive layout

The plot has one keyboard entry point rather than a Tab stop per datum. Cartesian Left/Right moves rows; Up/Down moves visible series; Home/End goes to the first/last row. Part-to-whole and funnel use arrow keys between items. Timeline uses Up/Down between ranges. Matrix and uptime use two-dimensional arrows. Point focus and tooltip text expose the full label and formatted value. No rapid arrow action waits for an animation.

Pointer hover inspects the nearest relevant datum; Cartesian inspection shares the row across visible series. Touch taps pin inspection and a second tap or outside tap dismisses it without blocking normal page scrolling. Escape closes inspection, restores focus to the plot and keeps it closed until another intentional navigation or pointer action. Moving to a legend control does not steal focus. Tooltip content is read-only; interactive actions belong outside it.

Legends use buttons with aria-pressed for Cartesian series visibility. Static part/status legends are lists. Patterns or labels carry the same identity as colors. Announcements are limited to active keyboard inspection and meaningful pending changes, not pointer movement. The figure does not use role=application.

Every Chart exposes its raw values through a semantic data table with headers and a caption; null and unobserved meanings are preserved. An always-visible toggle reveals it by default. Hidden presentation is still available to assistive technology for dense sparklines and table bars. Do not place interactive controls inside role=img; SVG marks can be hidden from assistive technology when the keyboard surface and table expose their information.

ResizeObserver measures the parent and recomputes geometry without shrinking text through a scaled text viewBox. Tick thinning preserves first and last positions without dropping data. The first server render reserves plot height and exposes its table; measurement does not generate random ids or a hydration mismatch. Multiple instances have unique, stable pattern, clipping and accessible-label ids.

At narrow widths, demo grids become a single column using default layout breakpoints. Legend items and headers wrap. Cohort tables and uptime strips scroll inside their own region; they never compress values into unreadable cells or create page-wide overflow. Fine daily bars are inspected through the shared interaction region, not overlapping small buttons. Controls keep the existing input-based size scale.

## Motion decision

Joey approves light interaction motion only on 2026-10-16. Draw lines, filled regions, bars, segments and numeric values at their final geometry immediately. No entrance trace, count-up, animated axes, path morphing or looping chart decoration.

Tooltip arrival/departure, legend control hover/press and pending dim use the existing duration and easing tokens. Keyboard inspection changes immediately. Respect reduced motion for all optional movement and transitions. Existing Button, Table, Tabs and Progress retain their approved behavior when composed in the demos.

## Validation and failure behavior

Validate data before geometry. Reject duplicate ids, non-finite values, invalid shapes, out-of-domain values, too many colored categories, invalid bucket bounds and invalid ranges with the localized invalid-input message and useful accessible detail. Do not silently remove rows, clamp facts, reorder series or render NaN/Infinity coordinates. Readable valid input remains exposed in the data view when practical, but invalid values are never formatted as real measurements.

Empty datasets, all-null series, zero totals and all-hidden series have distinct states. A gap breaks a line or area; it never connects across unknown values. One finite point gets a visible marker. Signed bar values extend from zero correctly. Signed unstacked area uses the zero baseline, and signed stacked area is rejected until its semantics are explicitly supported. Extremely narrow containers retain labels and the data view even when no useful plot can fit.

## Documentation, demos and delivery gate

The component page includes all ten types, area overlay/stack variants, grouped/stacked/percentage bars in both orientations, compact table bars, current/prior comparison, missing data, empty totals, signed values, eight labeled or patterned series, pending and localization. Playground controls change the chart and its copyable code together. Original sample data and its setup are included in copied examples.

Seven dashboard examples match the coverage table above. Reuse existing Card, DataTrend, Table, Progress, Select, Tabs, Badge, Avatar, Alert and HoverCard where appropriate. Multi-period metric comparisons compose one primary DataTrend with labeled supplementary changes; no new DataTrend prop is needed. Status lists and supporting tables use original names and data.

Dashboard period and segment controls filter or replace deterministic local fixtures, then derive chart values, primary metrics and tables from the same selection. Table sorting changes actual rows. Refresh demonstrates pending while preserving old content. Export, when shown, downloads the selected illustrative dataset locally; do not ship inert controls or fabricate an external service connection.

Verification covers:

- Pure geometry: finite coordinates, domains, zero baselines, signed stacks, null gaps, percentage totals, radial closure, timeline bounds and cohort buckets.
- Behavior: every family, formatting, empty/invalid states, controlled and uncontrolled legends, palette identity, keyboard/touch inspection, tooltip dismissal, pending retention, unique ids and independent instances.
- Accessibility: data table values and headers, names, focus recovery, localized missing/status text, pattern identity, high-contrast mark boundaries and reduced motion.
- Integration: registry installation closure, draft spec schema and token bindings, generated utility resolution, no hardcoded colors or forbidden spacing, both locale routes and copyable demo setup.
- Browser review: all ten forms plus seven dashboards in both themes, desktop and narrow touch layout; tooltip edges, keyboard operation, long labels, internal scrolling, filter effects and table sorting. Capture original Werewolf screenshots only for PR evidence.

Before a draft implementation PR, run npm run build:cli, npm test and npm run typecheck -w @werewolf-ui/docs, plus a production docs build. Record actual pass counts and browser evidence. Update AGENTS.md and the backlog to reflect shipped DataTrend and chart aliases, remove the superseded chart exclusion, and append only confirmed decisions to docs/DECISIONS.md. Keep the component spec draft. The PR must say "Do not merge before Chief of Staff review"; Joey merges.

## Approval record

Joey approves the typed Chart entry point, the coverage matrix and the neutral-surface pattern treatment for area and cohort on 2026-10-16, and explicitly requests continued implementation. Interaction-only motion is also approved. Registry, draft spec, playground, dashboard examples, tests and the draft PR are the authorized implementation deliverables.


## Approved palette update, 2026-10-16

Joey places red last after reviewing the Chart page. Chart roles now follow orange, blue, green, pink, yellow, teal, purple, red. The generator reserves red for series 8 and includes pink in the greedy pool. Existing hue values, status roles, contrast requirements and the first-four CVD threshold remain unchanged.


## Approved visual revision (2026-10-16)

Joey requests a new presentation for all chart types and the seven dashboards. Keep the public API, data semantics and keyboard access. Use quiet axes, continuous normal-series lines, point markers during inspection, compact anchored tooltips, clean metric cards and full-width chart previews. Use the theme radius inside SVG marks; stacked marks round only the outside perimeter. Parts have integrated labels. Funnel bars share one value scale; timeline labels align beside thicker ranges.

Joey approves eight `color-background-chart-1..8` aliases, each referencing the existing soft hue background in palette order. Area fills use these opaque soft backgrounds and may fade to the surface with an opaque gradient. These aliases add no color solver or sequential ramp. Red remains last. More than four series retain patterns or direct labels. Motion remains limited to interaction and pending states.


## Pointer inspection correction (2026-10-16)

Mouse hover uses the pointer position for the tooltip and never paints a keyboard focus contour. Moving from keyboard inspection to pointer inspection clears keyboard framing immediately. Line and area charts inspect a shared row and show all observed series markers. Bar charts inspect the actual painted segment; gaps and axes clear pointer inspection. Other chart forms retain direct mark inspection without focus-colored hover outlines. Keyboard navigation and Escape retain visible focus until the user changes input or leaves the plot. Touch pinning and ordinary scrolling remain separate.
