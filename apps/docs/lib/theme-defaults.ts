// The default seed without the color math, which lib/theme.ts loads only when the picker is used.
import seedFile from "../../../tokens/seed.json"

type SeedFile = { seed: Record<string, { $value: string | number }> }
const rawSeed = Object.fromEntries(Object.entries((seedFile as SeedFile).seed).map(([k, v]) => [k, v.$value]))

export type Seed = {
  accent: string
  "gray-tint": number
  "radius-base": string
}
export const DEFAULT_SEED = rawSeed as unknown as Seed
export const DEFAULT_ACCENT = DEFAULT_SEED.accent
