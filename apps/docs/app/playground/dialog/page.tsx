import fs from "node:fs"
import path from "node:path"
import type { Metadata } from "next"

import dialogSpec from "@/specs/dialog.spec.json"
import type { ComponentSpec } from "@/lib/spec"
import { DialogPlayground } from "../dialog-playground"

export const metadata: Metadata = { title: "Dialog · Werewolf playground" }

function readTokens(mode: "dark" | "light"): Record<string, string> {
  const file = path.join(process.cwd(), "../../dist/tokens/json", `${mode}.json`)
  return JSON.parse(fs.readFileSync(file, "utf8")).tokens
}

export default function DialogPlaygroundPage() {
  return (
    <DialogPlayground
      spec={dialogSpec as ComponentSpec}
      values={{ dark: readTokens("dark"), light: readTokens("light") }}
    />
  )
}
