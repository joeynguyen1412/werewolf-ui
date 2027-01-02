// The default seed and the theme choices, without the color math, which lib/theme.ts loads only when the panel is used.
import { RADIUS_PRESET_NAMES } from "@werewolf-ui/tokens/radius"
import seedFile from "../../../tokens/seed.json"

type SeedFile = {
  seed: {
    accent: { $value: { hex: string } }
    "gray-tint": { $value: number }
    "radius-base": {
      $value: { value: number; unit: string }
      $extensions?: { "dev.werewolf-ui"?: { preset?: string } }
    }
  }
}

const seedTokens = (seedFile as SeedFile).seed
const radiusBase = seedTokens["radius-base"]

export type RadiusLevel = "sharp" | "default" | "round" | "pill"
export type Seed = {
  accent: string
  "gray-tint": number
  "radius-base": string
}
export const DEFAULT_SEED: Seed = {
  accent: seedTokens.accent.$value.hex,
  "gray-tint": seedTokens["gray-tint"].$value,
  "radius-base":
    radiusBase.$extensions?.["dev.werewolf-ui"]?.preset ?? `${radiusBase.$value.value}${radiusBase.$value.unit}`,
}
export const DEFAULT_ACCENT = DEFAULT_SEED.accent

/** Radius levels from square to round, as the token build names them. */
export const RADIUS_LEVELS = RADIUS_PRESET_NAMES as readonly RadiusLevel[]
/** The gray tint steps the panel offers: none, subtle, strong. */
export const TINT_STEPS = [0, 0.5, 1] as const

const HEX = /^#[0-9a-f]{6}$/

/** False for an exact gray (r = g = b): it has no hue for the greys to take, so the generator ignores gray tint. */
export function hasHue(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  return !(r === g && g === b)
}

/** Choices as the prefs store them, unchecked: they come from localStorage. */
export type StoredChoices = { accent?: unknown; tint?: unknown; radius?: unknown }

/** The seed for stored choices. A missing or malformed choice falls back to the default seed's value. */
export function seedFromPrefs({ accent, tint, radius }: StoredChoices): Seed {
  const hex = typeof accent === "string" ? accent.toLowerCase() : ""
  return {
    accent: HEX.test(hex) ? hex : DEFAULT_SEED.accent,
    "gray-tint": typeof tint === "number" && tint >= 0 && tint <= 1 ? tint : DEFAULT_SEED["gray-tint"],
    "radius-base":
      typeof radius === "string" && (RADIUS_LEVELS as readonly string[]).includes(radius)
        ? radius
        : DEFAULT_SEED["radius-base"],
  }
}

/** The choices to store for a seed. A value equal to the default seed's is stored as "" or null, so it follows the default. */
export function prefsFromSeed(seed: Seed): { accent: string; tint: number | null; radius: string } {
  return {
    accent: seed.accent === DEFAULT_SEED.accent ? "" : seed.accent,
    tint: seed["gray-tint"] === DEFAULT_SEED["gray-tint"] ? null : seed["gray-tint"],
    radius: seed["radius-base"] === DEFAULT_SEED["radius-base"] ? "" : seed["radius-base"],
  }
}

export const isDefaultSeed = (seed: Seed) =>
  seed.accent === DEFAULT_SEED.accent &&
  seed["gray-tint"] === DEFAULT_SEED["gray-tint"] &&
  seed["radius-base"] === DEFAULT_SEED["radius-base"]

/** The command that gives a project this exact theme. All three choices, so the project's own seed can't differ. */
export const themeCommand = (seed: Seed) =>
  `npx werewolf-ui theme --accent "${seed.accent}" --gray-tint ${seed["gray-tint"]} --radius-base ${seed["radius-base"]}`
