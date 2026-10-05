import fs from "node:fs"
import path from "node:path"
import type { Metadata } from "next"

import inputSpec from "@/specs/input.spec.json"
import type { ComponentSpec } from "@/lib/spec"
import { InputPlayground } from "../input-playground"

export const metadata: Metadata = { title: "Input · Werewolf playground" }

function readTokens(mode: "dark" | "light"): Record<string, string> {
  const file = path.join(process.cwd(), "../../dist/tokens/json", `${mode}.json`)
  return JSON.parse(fs.readFileSync(file, "utf8")).tokens
}

export default function InputPlaygroundPage() {
  return (
    <InputPlayground
      spec={inputSpec as ComponentSpec}
      values={{ dark: readTokens("dark"), light: readTokens("light") }}
    />
  )
}
