# Foundation token evidence

Joey's decisions: 2026-10-15. Base: `fe92169e63734869a68961ddd5df02b8614e9850` from `origin/main`. Both captures use the default seed, the same 1120px browser viewport and Geist from the local docs build. This is a controlled token fixture compiled with each revision's generated CSS. The locally drawn image uses token colors.

| View | Before | After |
| --- | --- | --- |
| Type, light and dark | ![Type before](type-before.png) | ![Type after](type-after.png) |
| Focus, light and dark | ![Focus before](focus-before.png) | ![Focus after](focus-after.png) |
| Glass blur, light and dark | ![Blur before](blur-before.png) | ![Blur after](blur-after.png) |
| Light shadows | ![Shadows before](shadows-before.png) | ![Shadows after](shadows-after.png) |

The focus fixture covers the page, Card surface, raised surface, glass, a colored banner and an image. The gap uses an opaque surface color in every case. The browser assertions check a 2px outline and offset, a retained elevation shadow and outline-only forced colors. Live docs checks also focus the real glossy Button and a focusable Card carrying shadow-med; both retain elevation.

To reproduce, save a baseline snapshot on the base revision with `node apps/docs/scripts/foundation-evidence.mjs --snapshot /tmp/foundations-before.json` (using this capture script), then run it on the updated revision:

```bash
node apps/docs/scripts/foundation-evidence.mjs --baseline /tmp/foundations-before.json --out /tmp/foundations-capture --font <local-docs-build-Geist-latin.woff2>
```

The optional font argument uses the docs build's cached Geist file; no font files are copied into this evidence directory. The script captures all four views and checks shadow composition and forced colors. The EN and VI token and typography pages use the same generated values.

## Multiline field follow-up

Joey reports fully rounded Textarea and Tokenizer boxes under the pill preset. The live component index is captured in dark mode before and after using radius-container for these two boxes. Pill fields now use 20px corners; their inner Tokens remain fully round. Browser checks also cover sharp/default/round/pill at 6/12/16/20px and verify typing, token addition and removal.

| Field | Before | After |
| --- | --- | --- |
| Textarea, pill | ![Textarea before](textarea-pill-before.png) | ![Textarea after](textarea-pill-after.png) |
| Tokenizer, pill | ![Tokenizer before](tokenizer-pill-before.png) | ![Tokenizer after](tokenizer-pill-after.png) |
