// The default seed, without the color math: the accent picker needs these on every page, and the math (lib/theme.ts)
// loads only when someone uses the picker.
import seedFile from "../../../tokens/seed.json"

export const DENSITIES = ["compact", "default", "comfortable"] as const
export type Density = (typeof DENSITIES)[number]

type SeedFile = { seed: Record<string, { $value: string | number }> }
const rawSeed = Object.fromEntries(Object.entries((seedFile as SeedFile).seed).map(([k, v]) => [k, v.$value]))

export type Seed = {
  accent: string
  "gray-tint": number
  "radius-base": string
  density: string
}
export const DEFAULT_SEED = rawSeed as unknown as Seed
export const DEFAULT_ACCENT = DEFAULT_SEED.accent
export const DEFAULT_DENSITY = DEFAULT_SEED.density as Density
