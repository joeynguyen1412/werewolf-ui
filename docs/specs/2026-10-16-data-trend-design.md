# DataTrend design

Status: proposed, awaiting Joey's design approval.

## Purpose and scope

DataTrend presents a metric label, its current value and its change against a comparison period. Joey requests the whole metric block, optional icon support and upward and downward trends. Build this component before Chart, then compose it into dashboard examples with charts and supporting data tables.

The component is a read-only data display. It belongs to the Data display registry category. Its implementation, draft component spec, documentation, index preview, playground and regression coverage ship together. Chart rendering and separate table templates remain outside this first change.

## Alternatives

1. A standalone change indicator is small and reusable, but does not meet the requested whole metric block.
2. A metric block with a label, value and change row meets the request and works inside cards, tables and dashboard headers. Recommended.
3. A metric card that owns a sparkline couples this component to chart rendering. Defer sparklines to the Chart work and compose them beside DataTrend.

## Anatomy and composition

```mermaid
flowchart TD
  A[Card or dashboard region] --> B[DataTrend]
  B --> C[Optional leading icon and metric label]
  B --> D[Current value]
  B --> E[Direction icon and change]
  B --> F[Optional comparison text]
  A --> G[Future chart or supporting table]
```

DataTrend owns the content stack, not a card surface, border or shadow. A Card wrapper supplies those when needed. Comparison text can wrap under the change on narrow surfaces. The value stays readable and does not truncate meaningful digits.

## Proposed API

| Prop | Contract |
| --- | --- |
| `label` | Required string naming the metric. |
| `value` | Required formatted string or number. The caller controls currency, units and locale formatting. |
| `leadingIcon` | Optional React node before the metric label. Decorative, hidden from assistive technology. Docs use an outline icon with explicit `size={16}`. |
| `trend` | Required `up`, `down` or `flat`. Controls the direction icon and accessible direction text. |
| `change` | Required formatted string or number, such as `12.5%`, `2.4 pts` or `240`. Provide a magnitude; the direction icon and accessible text express its direction. |
| `tone` | `positive`, `negative` or `neutral`, default `neutral`. Independent of direction: falling costs may be positive. A flat trend always renders neutral. |
| `comparison` | Optional string, such as `vs. previous month`. |
| `size` | `sm`, `md` (default) or `lg`. Sizes the metric value, not a control height. |
| `trendLabels` | Optional localized strings for `up`, `down` and `flat`. Defaults: `Increased by`, `Decreased by`, `No change`. |
| Native span/div attributes | Root uses a div and accepts native div attributes and `className`. |

The direction icon is built in: outline arrow up, arrow down or minus, 16px. `leadingIcon` identifies the metric independently of this trend icon. Neither is interactive.

Examples of the contract:

```tsx
<DataTrend
  label="Revenue"
  value="$24,800"
  leadingIcon={<IconCurrencyDollar size={16} />}
  trend="up"
  change="12.5%"
  tone="positive"
  comparison="vs. previous month"
/>

<DataTrend
  label="Cost per request"
  value="$0.08"
  trend="down"
  change="8.2%"
  tone="positive"
  comparison="vs. previous month"
/>
```

## Token bindings

| Part | Existing tokens and utilities |
| --- | --- |
| Label | `font-family-sans`, `font-size-sm`, `color-text-secondary` |
| Leading icon | `color-icon-secondary`, 16px |
| Value | `font-family-sans`, tabular numerals, `color-text-primary`; `text-heading-3` for sm, `text-heading-2` for md, `text-heading-1` for lg |
| Positive change and direction icon | `color-text-success` |
| Negative change and direction icon | `color-text-danger` |
| Neutral or flat change | `color-text-secondary`, `color-icon-secondary` |
| Comparison | `font-size-sm`, `color-text-secondary` |
| Content and icon gaps | `spacing-xs` and `spacing-sm` |

The change row uses `font-size-sm` at every size. Dark and light modes follow inherited token variables. Chart series colors do not express metric improvement or deterioration. No new public token, seed choice, dependency or color math is proposed.

## Accessibility and state

The metric label and value remain text in reading order. Each built-in direction icon is decorative; visually hidden text announces the direction before the change. Flat displays `No change` instead of an upward or downward claim. Comparison text follows it. Color is an extra cue, never the only one.

The root has no live-region role by default. A caller may opt into announcements for meaningful live updates. Loading is composed outside with the existing Skeleton pattern for first load; refreshing data keeps the current block visible. No new loading or error API is needed for this static display. Missing values use an explicit caller-supplied label rather than fabricated numbers.

This static component has no entrance animation or count-up effect. Any later animated number or trend transition requires a separate motion decision.

## Verification and delivery

Behavioral coverage checks up, down and flat, the full direction/tone combinations, positive downward trends, localized direction labels, optional leading icons, native attributes and independent instances. Existing schema, token-binding, registry class and packed catalog checks apply.

Docs include each direction, neutral and status tones, all value sizes, an optional metric icon, a positive decrease, a Card composition and a table-cell composition. Demo numbers are explicitly sample data. Browser review covers both themes and a narrow viewport.

Before an implementation PR: run `npm run build:cli`, `npm test` and `npm run typecheck -w @werewolf-ui/docs`; record actual results and pass counts. Append the approved decision to `docs/DECISIONS.md`, update the backlog and repository status, and open a draft PR for Chief of Staff review. Agents do not merge.
