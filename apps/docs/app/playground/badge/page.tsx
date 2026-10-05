import fs from "node:fs"
import path from "node:path"
import type { Metadata } from "next"

import badgeSpec from "@/specs/badge.spec.json"
import type { ComponentSpec } from "@/lib/spec"
import { BadgePlayground } from "../badge-playground"

export const metadata: Metadata = { title: "Badge · Werewolf playground" }

function readTokens(mode: "dark" | "light"): Record<string, string> {
  const file = path.join(process.cwd(), "../../dist/tokens/json", `${mode}.json`)
  return JSON.parse(fs.readFileSync(file, "utf8")).tokens
}

export default function BadgePlaygroundPage() {
  return (
    <BadgePlayground
      spec={badgeSpec as ComponentSpec}
      values={{ dark: readTokens("dark"), light: readTokens("light") }}
    />
  )
}
