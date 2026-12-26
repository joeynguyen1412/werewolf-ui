# Werewolf Dot

The display face of the Werewolf visual language. Every letter sits on the dot grid of the logo mark, doubled: one logo dot is a 2 by 2 block of the text grid, so a capital is 14 rows tall (the logo's 7, twice) and every stroke is two dots wide. The docs site uses it through the `font-display` class (homepage titles and the H1 of every page). It is not a token, and registry components never use it.

Status: pending review (2026-12-05). License: MIT, like the rest of this repository.

## Files

| Path | What is there |
| --- | --- |
| `src/werewolf-dot.json` | The source: metrics, axes, every glyph as a bitmap, the combining marks and how they stack, the characters the font must cover |
| `scripts/build.py` | Builds the fonts with fontTools (MIT) |
| `fonts/WerewolfDot.woff2` | The web font (about 8 KB): plain outlines, without the `GRID` axis and its color layer |
| `fonts/WerewolfDot[GRID,ROND,wght].ttf` | The font for design tools, with all three axes |
| `fonts/build-info.json` | Hashes of the source and the build script; the test fails when either changed and the fonts were not rebuilt |

## The grid

- One grid step is 50 units (0.05em). A dot sits in the middle of its cell.
- Capitals and figures: rows 0 to 13. Lowercase x-height: rows 0 to 9. Ascenders reach row 13, descenders rows -1 to -4. Strokes are two dots wide.
- Each glyph is whole columns wide, plus two empty columns after it. There is no kerning, so the dots of a line stay on one grid. Keep `letter-spacing: 0` for the same reason.
- A line height of 1.2 is 24 rows, so the lines of a wrapped title share the vertical grid too.
- The logo mark (U+E000) keeps the logo's own dots: one dot twice the size per 2 by 2 block.
- The source was drawn on the 7-row grid first and doubled with a scale2x pass, which rounds corners and smooths diagonals. The marks and the letters `ơ ư Ơ Ư đ Đ` are drawn on the doubled grid by hand.

## Axes

| Axis | Range | Default | What it does |
| --- | --- | --- | --- |
| `wght` | 100 to 900 | 400 | Dot diameter, from 30% to 96% of the grid step. At 400 (55%) each stroke reads as two rows of separate dots; from about 600 they merge into a solid line. |
| `ROND` | 0 to 100 | 100 | Dot shape, from square (0) to round (100) |
| `GRID` | 0 to 100 | 0 | Shows the unlit dots of every cell in the text color, up to 22% alpha (COLRv1). Off by default, and only in the TTF |

```css
.title { font-family: var(--font-display); font-weight: 400; }
.title-pixel { font-variation-settings: "ROND" 0; }
```

The unlit dots of `GRID` use the text color. Renderers without COLRv1 support draw the lit dots only.

The web font has no color layer because Safari on iOS 27 fills the bounding box of every COLRv1 glyph, so a title showed as a row of solid blocks ([WebKit bug 337117](https://bugs.webkit.org/show_bug.cgi?id=337117)). The site never turned `GRID` on, so its titles look the same without it. A test keeps color tables out of the web font.

## OpenType features

- `ccmp`: decomposed input (a base letter followed by combining marks, as in NFD text) shows the precomposed glyph. Vietnamese typed as `ê` + combining acute shows `ế`.
- `case`: raises the hyphen, dashes, `+ = × ÷ < >` to the middle of the capitals.
- `zero`: slashed zero.

## Coverage

Basic Latin, the full Vietnamese alphabet with every tone, the common Latin-1 letters, typographic quotes, dashes, arrows, `€ £ © ° × ÷`, and the logo mark at U+E000.

## Edit a glyph

1. Change its rows in `src/werewolf-dot.json` (each glyph's rows are listed one per line, so the shape is visible in the file). `#` is a lit dot, `.` an empty cell. Rows run top to bottom; `top` is the grid row of the first line, and without it the last line sits on the baseline.
2. Accented letters are composed from the base glyph and the marks in `marks`. Draw a letter yourself only when composition can't place the marks well (`ỵ`, the horned `ơ ư`).
3. Rebuild and test:

```bash
pip install -r packages/font/requirements.txt
npm run build -w @werewolf-ui/font
npm test -w @werewolf-ui/font
```

The fonts are committed. CI and `npm test` need Node only.
