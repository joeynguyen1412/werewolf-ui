import fs from "node:fs"
import path from "node:path"

/** Built token JSON. Next runs with cwd apps/docs; vitest often runs from the monorepo root. */
function readBuilt(mode: "dark" | "light"): { tokens: Record<string, string>; chartPalette: string[] } {
  const candidates = [
    path.join(process.cwd(), "dist/tokens/json", `${mode}.json`),
    path.join(process.cwd(), "../../dist/tokens/json", `${mode}.json`),
  ]
  const file = candidates.find((f) => fs.existsSync(f))
  if (!file) throw new Error(`token JSON not found for ${mode} (cwd ${process.cwd()})`)
  return JSON.parse(fs.readFileSync(file, "utf8"))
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
