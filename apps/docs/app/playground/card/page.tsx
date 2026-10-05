import fs from "node:fs"
import path from "node:path"
import type { Metadata } from "next"

import cardSpec from "@/specs/card.spec.json"
import type { ComponentSpec } from "@/lib/spec"
import { CardPlayground } from "../card-playground"

export const metadata: Metadata = { title: "Card · Werewolf playground" }

function readTokens(mode: "dark" | "light"): Record<string, string> {
  const file = path.join(process.cwd(), "../../dist/tokens/json", `${mode}.json`)
  return JSON.parse(fs.readFileSync(file, "utf8")).tokens
}

export default function CardPlaygroundPage() {
  return (
    <CardPlayground
      spec={cardSpec as ComponentSpec}
      values={{ dark: readTokens("dark"), light: readTokens("light") }}
    />
  )
}
