# Werewolf Dot

The display face of the Werewolf visual language. Every letter sits on the dot grid of the logo mark: the mark is 7 columns by 8 rows, and a capital is 7 rows tall. The docs site uses it through the `font-display` class (homepage titles and the H1 of every page). It is not a token, and registry components never use it.

Status: pending review (2026-12-05). License: MIT, like the rest of this repository.

## Files

| Path | What is there |
| --- | --- |
| `src/werewolf-dot.json` | The source: metrics, axes, every glyph as a bitmap, the combining marks and how they stack, the characters the font must cover |
| `scripts/build.py` | Builds the fonts with fontTools (MIT) |
| `fonts/WerewolfDot.woff2` | The web font (about 9 KB) |
| `fonts/WerewolfDot[GRID,ROND,wght].ttf` | The same font for design tools |
| `fonts/build-info.json` | Hashes of the source and the build script; the test fails when either changed and the fonts were not rebuilt |

## The grid

- One grid step is 100 units (0.1em). A dot sits in the middle of its cell.
- Capitals and figures: rows 0 to 6. Lowercase x-height: rows 0 to 4. Ascenders reach row 6, descenders rows -1 and -2.
- Each glyph is whole columns wide, plus one empty column after it. There is no kerning, so the dots of a line stay on one grid. Keep `letter-spacing: 0` for the same reason.
- A line height of 1.2 is twelve rows, so the lines of a wrapped title share the vertical grid too.

## Axes

| Axis | Range | Default | What it does |
| --- | --- | --- | --- |
| `wght` | 100 to 900 | 400 | Dot diameter, from 45% to 96% of the grid step. 600 is the logo's 77%. |
| `ROND` | 0 to 100 | 100 | Dot shape, from square (0) to round (100) |
| `GRID` | 0 to 100 | 0 | Shows the unlit dots of every cell in the text color, up to 22% alpha (COLRv1). Off by default |

```css
.title { font-family: var(--font-display); font-weight: 600; }
.title-led { font-variation-settings: "GRID" 100; }
.title-pixel { font-variation-settings: "ROND" 0; }
```

The unlit dots use the text color, so they follow `color-text-*` tokens and both themes. Browsers without COLRv1 support draw the lit dots only.

## OpenType features

- `ccmp`: decomposed input (a base letter followed by combining marks, as in NFD text) shows the precomposed glyph. Vietnamese typed as `ê` + combining acute shows `ế`.
- `case`: raises the hyphen, dashes, `+ = × ÷ < >` to the middle of the capitals.
- `zero`: slashed zero.

## Coverage

Basic Latin, the full Vietnamese alphabet with every tone, the common Latin-1 letters, typographic quotes, dashes, arrows, `€ £ © ° × ÷`, and the logo mark at U+E000.

## Edit a glyph

1. Change its rows in `src/werewolf-dot.json`. `#` is a lit dot, `.` an empty cell. Rows run top to bottom; `top` is the grid row of the first line, and without it the last line sits on the baseline.
2. Accented letters are composed from the base glyph and the marks in `marks`. Draw a letter yourself only when composition can't place the marks well (`ỵ`, the horned `ơ ư`).
3. Rebuild and test:

```bash
pip install -r packages/font/requirements.txt
npm run build -w @werewolf-ui/font
npm test -w @werewolf-ui/font
```

The fonts are committed. CI and `npm test` need Node only.
