# Homepage "Specimen" direction

Status: direction, Pro effects, brand imagery and display face decided by Joey in chat on 2026-10-22. The implementation is pending review.

This spec changes parts of [2026-10-21-homepage-redesign-design.md](2026-10-21-homepage-redesign-design.md): the hero layout, the before and after section, the Pro section without the zone and the closing banner. The header, footer, language detection, effects contract and section order stay as that spec says. Decision log: [docs/DECISIONS.md](../DECISIONS.md), 2026-10-22.

## Why

A visual review of the homepage found that it used the common defaults of developer tool sites: one centered sans title, floating component tiles, a bordered card for every block and a glow layer. The product promises the opposite, an app that looks designed. The review also found three faults on `main`:

- The before and after slider split one centered card down the middle, so neither side could be read, and the Werewolf side showed only an input.
- Without the Pro zone the Pro section was four empty title cards and the closing banner kept a tall empty floor.
- The H1 was 32px at weight 500, twice the subhead, so the hero had no focal point.

## Direction

- **A, Specimen (base).** Show the system at work: real components on the 4px grid, labelled with their tokens and measured on the page. The generator's contrast check is the product's strongest claim, so the page shows contrast ratios next to the element.
- **B, Night (one detail).** The specimen shows the current mode with the moon or sun icon. Moon and night imagery are allowed for the brand; a new logo or mascot is a separate proposal.
- **C, Whole screens (one detail).** The Pro section always shows a browser frame. With the zone it holds the live screens; without it, the screen names and Explore Pro.

## Display face

Zalando Sans Expanded, weight 600, SIL OFL 1.1, Latin and Vietnamese subsets, loaded with `next/font/google` as `--next-font-display`. Chosen after testing stacked Vietnamese marks (Ẩ, Ể, Ỗ, Ợ, Ừ, ặ, ự) at display sizes.

| Class | Used on | Size | Leading | Tracking |
| --- | --- | --- | --- | --- |
| `font-display text-display-1` | Hero H1, closing banner | 36px to 64px, fluid | 1.08 | -0.035em |
| `font-display text-display-2` | Homepage section titles | 26px to 38px, fluid | 1.15 | -0.025em |

These are docs site classes in `apps/docs/app/globals.css`, not tokens. Body text, components and docs pages keep Geist and JetBrains Mono. The leading leaves room for stacked marks.

## Hero

```
┌ hero (aurora + grain from /pro) ───────────────────────────────────────┐
│ [Open source · MIT]                    ┌ specimen (inert) ───────────┐ │
│ Ship apps that look                    │ Button · size lg     ☾ dark │ │
│ designed from the                      │      w 125 · px 16 · sp-lg  │ │
│ first prompt.            (display-1)   │ h 36 │[ Save changes ]│ r 8 │ │
│ Your AI writes the code. ...           │      18.1:1 ✓ AA on-accent  │ │
│ [Get Started] [Browse components]      │ Secondary text on a surface │ │
│ Prefer the terminal? npx werewolf-...  │ 7.5:1 ✓ AA text-secondary   │ │
│                                        └─────────────────────────────┘ │
│ ┌ copy-prompt (beam) ─────────────┐                                    │
│ └─────────────────────────────────┘                                    │
└────────────────────────────────────────────────────────────────────────┘
```

- Two columns from `lg`, one column below. The text column is left aligned; the copy-prompt card sits under both columns.
- The specimen (`components/home/hero-specimen.tsx`) is decorative (`aria-hidden`, `inert`). It renders a registry Button, `size="lg"`, solid. After mount it reads the button's box and computed style: height, width, left padding, top-left radius, and the WCAG 2 ratio of label on fill and of `text-text-secondary` on the surface behind it. Colors resolve to sRGB through a 1px canvas, so oklch values work. It measures again when `data-theme` changes, when the Theme panel rewrites its style element and when the button resizes (touch raises `lg` to 44px).
- Before mount the labels show only token names, so the server markup is complete. A ratio of 4.5:1 or more is shown on the success soft fill, below it on the danger soft fill.
- Dimension lines use `text-text-blue` and `border-border-blue`. Below `sm` the radius line and the height token name are hidden so nothing is clipped.
- The H1 keeps `data-shimmer`; the primary button keeps `data-glow`; the copy-prompt keeps `data-beam`.
- With the Pro zone the hero keeps an empty floor (`pb` of two `spacing-5xl`) so no text sits on the aurora. Without it the section ends with `pb-4xl`.

## Same prompt, different result

- Two figures side by side from `md`, stacked below. Each has its label badge, the screen on the grid (decorative, `inert`) and a list of notes with an X or check icon.
- The default screen really has the flaws its notes name: three corner roles (`rounded-container`, `rounded-full`, `rounded-inner`), one 4px gap for everything, title and description at one size and weight, Save styled like Cancel, buttons below the minimum target. `apps/docs/test/home-compare.test.tsx` checks the corner roles and the missing size scale.
- The Werewolf screen is the registry Card, Field, Input, Switch and Buttons. Its notes describe the type steps, one radius per layer, spacing tokens, one raised action and the control sizes.
- Notes are written in EN and VI in `lib/docs/home.ts` (`beforeNotes`, `afterNotes`), the same count on both sides.

## Pro section without the zone

The browser frame of the live section (three dots, then content), sized to its content: the four screen names on the grid, the fallback line and Explore Pro. No iframe and no beam. With the zone nothing changes.

## Closing banner

The H1 again in `text-display-1`, then Get Started. The aurora floor below it is added only with the Pro zone.

## 2026-10-23 audit pass

Supersedes the hero diagram and the section notes above where they differ (docs/DECISIONS.md, 2026-10-23).

```
┌ page ────────────────────────────────────────────────────────────────────┐
│ header                                                                   │
│ ┌ hero panel: surface, border, radius-page, shadow-low, inset 24px ────┐ │
│ │  Ship apps that look            . . . . . . . . . . . . . . . . . .  │ │
│ │  designed from the               w 125  px 16  spacing-lg            │ │
│ │  first prompt.   (display-1)     h 36 [ Save changes ] r 8           │ │
│ │  Your AI writes the code. ...    18.1:1 ✓ AA text-on-accent          │ │
│ │  [Get Started] [Browse components]                                   │ │
│ └──────────────────────────────────────────────────────────────────────┘ │
│  Set it up from your agent        ┌ copy-prompt (beam) ──────────────┐   │
│  Paste this into your coding ...  │ Your coding agent  [Cursor] ...  │   │
│  Prefer the terminal? npx ...     └──────────────────────────────────┘   │
│  (whitespace only between sections, no rules, no eyebrows)               │
└──────────────────────────────────────────────────────────────────────────┘
```

- Order: hero panel, setup, compare, what's in the box, theme, Pro, FAQ, closing banner. The guides section is gone from the page and stays in the Markdown version.
- The panel is inset `spacing-sm` on phones, `spacing-lg` from `md` and `spacing-xl` (24px) from `lg`, where it fills the screen under the header (`100dvh` minus the header and both insets) and centers its content. With the Pro zone the content keeps the empty aurora floor inside the panel.
- The specimen has no frame of its own inside the panel: the dot grid marks its area. Annotation parts are separated by space, never by middle dots.
- Sections: `py-4xl`, the first one `pt-5xl`; heads `font-display text-display-2` (28px to 48px) with `text-pretty`; `split` sections (setup, FAQ) put the head in a 2 to 3 column split from `lg`.
- No containers inside containers: the compare screens and the theme demo cards sit on the page. Each bento cell keeps its frame (`radius-container`, border, surface) so the cells read as separate boxes; the demos inside are plain fills, except the token preview, which keeps a hairline edge because it renders the other mode's page. The live Pro frame keeps its tab row but no drawn window dots; without the zone the four screen names are a two by two set with the fallback line and Explore Pro.
- Components cell: `components/home/components-marquee.tsx`. Three rows (Button, Badge, Switch, Checkbox, Kbd, Avatar, Input, Progress, Slider, Spinner, all `md`, `gap-xl` within a row, `gap-lg` between rows, cell at least 288px tall), each set rendered twice and moved by half its width (`animate-marquee`, 30s at the default `duration-loop`), the middle row reversed. Over them `fade-surface-down` (surface from 0 to 22%, clear by 70%) and `mask-fade-x` on the ends; the title is painted last. A ghost icon button pauses and plays; hover pauses; reduced motion stops the rows and hides the button.
- Words: about 80 per screen at 1440. Compare keeps three notes per side; the bento shows each feature's title and demo, its line only in the Markdown version.

## Out of scope

- A new logo or mascot (moon imagery is allowed; needs its own proposal).
- The display face on docs pages, the Pro library or the site footer.
