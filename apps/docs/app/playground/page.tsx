import fs from "node:fs"
import path from "node:path"
import type { Metadata } from "next"

import buttonSpec from "@/specs/button.spec.json"
import type { ComponentSpec } from "@/lib/spec"
import { ButtonPlayground } from "./button-playground"

export const metadata: Metadata = { title: "Button · Werewolf playground" }

// Built token values, only to print hex values next to token names. Styling never reads them.
function readTokens(mode: "dark" | "light"): Record<string, string> {
  const file = path.join(process.cwd(), "../../dist/tokens/json", `${mode}.json`)
  return JSON.parse(fs.readFileSync(file, "utf8")).tokens
}

export default function PlaygroundPage() {
  return (
    <ButtonPlayground
      spec={buttonSpec as ComponentSpec}
      values={{ dark: readTokens("dark"), light: readTokens("light") }}
    />
  )
}
