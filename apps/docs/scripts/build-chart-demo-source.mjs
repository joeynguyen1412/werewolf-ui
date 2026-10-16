import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const read = (relative) => readFileSync(new URL(relative, import.meta.url), "utf8")
const samples = read("../lib/chart-samples.ts").replaceAll("@/registry/werewolf/lib/chart/types", "@/components/ui/chart")
const dashboard = read("../components/chart-dashboards.tsx")
  .replace(/^import .* from "@\/lib\/chart-samples"\n/gm, "")
  .replace('"use client"\n\n', "")
  .replaceAll("@/registry/werewolf/ui/", "@/components/ui/")
  .replaceAll("@/registry/werewolf/lib/chart/types", "@/components/ui/chart")
const standalone = `"use client"\n\n${samples}\n${dashboard}`
writeFileSync(fileURLToPath(new URL("../lib/chart-dashboard-source.json", import.meta.url)), `${JSON.stringify(standalone)}\n`)
