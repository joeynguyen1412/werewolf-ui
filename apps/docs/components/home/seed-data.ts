import { DEFAULT_ACCENT } from "@/site-kit/theme-defaults"

/**
 * The accents the seed section offers. A seed is a hex by definition, so these are the only color values in the
 * section; the screen itself reads tokens. Any other accent is one click away in the full theme panel.
 */
export const ACCENT_PRESETS = [
  { id: "neutral", seed: DEFAULT_ACCENT },
  { id: "blue", seed: "#127eee" },
  { id: "purple", seed: "#914de6" },
  { id: "green", seed: "#17a750" },
  { id: "orange", seed: "#ec6f00" },
  { id: "pink", seed: "#e652a3" },
] as const

export type AccentPresetId = (typeof ACCENT_PRESETS)[number]["id"]

const channel = (value: number) => {
  const s = value / 255
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

/** Relative luminance of a `#rrggbb` color (an alpha pair after it is ignored). */
function luminance(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16)
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}

/** The WCAG 2 contrast ratio between two `#rrggbb` colors, 1 to 21. */
export function contrastRatio(a: string, b: string) {
  const x = luminance(a)
  const y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** AAA from 7, AA from 4.5; below that the pair fails text contrast. */
export const grade = (ratio: number) => (ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : null)

/** The pairs the readout checks, as token names: the text, then what it sits on. */
export const CONTRAST_PAIRS = {
  accent: ["color-text-on-accent", "color-accent"],
  primary: ["color-text-primary", "color-background-page"],
  secondary: ["color-text-secondary", "color-background-surface"],
} as const

export type ContrastKey = keyof typeof CONTRAST_PAIRS

/** The readout for a built mode: each pair's ratio from that mode's own token values. */
export function contrastRows(tokens: Record<string, string>): Record<ContrastKey, number> {
  const ratio = ([text, ground]: readonly [string, string]) => contrastRatio(tokens[text], tokens[ground])
  return {
    accent: ratio(CONTRAST_PAIRS.accent),
    primary: ratio(CONTRAST_PAIRS.primary),
    secondary: ratio(CONTRAST_PAIRS.secondary),
  }
}
