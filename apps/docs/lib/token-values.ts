import fs from "node:fs"
import path from "node:path"
import { readBuiltTokens } from "@werewolf-ui/tokens/build"

/** Built token JSON. Next runs with cwd apps/docs; vitest often runs from the monorepo root. */
function findJsonDir(): string {
  const candidates = [
    path.join(process.cwd(), "dist/tokens/json"),
    path.join(process.cwd(), "../../dist/tokens/json"),
  ]
  const dir = candidates.find((d) => fs.existsSync(path.join(d, "werewolf.resolver.json")))
  if (!dir) throw new Error(`token JSON not found (cwd ${process.cwd()})`)
  return dir
}

function readBuilt(mode: "dark" | "light"): { tokens: Record<string, string>; chartPalette: string[] } {
  return readBuiltTokens(findJsonDir(), { theme: mode }) as unknown as {
    tokens: Record<string, string>
    chartPalette: string[]
  }
}

export const readTokenValues = (mode: "dark" | "light"): Record<string, string> => readBuilt(mode).tokens

/** Chart series role tokens from the build, e.g. ["color-chart-1", "color-chart-2", ...]. Same in both modes. */
export const readChartPalette = (): string[] => readBuilt("dark").chartPalette

/** Hue names behind the chart role aliases, for ordering the Hue comparison matrix. */
export function readChartHues(): string[] {
  const tokens = readTokenValues("dark")
  const chartPalette = readChartPalette()
  const hues = ["gray", "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"]
  return chartPalette.flatMap((chart) => {
    const hue = hues.find((name) => tokens[chart] === tokens[`color-${name}`])
    return hue ? [hue] : []
  })
}
