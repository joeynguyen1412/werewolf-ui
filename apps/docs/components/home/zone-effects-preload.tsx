import { preload } from "react-dom"

import { PRO_EFFECTS_CSS } from "@/lib/site-zone"

export function ProEffectsPreload({ enabled }: { enabled: boolean }) {
  if (enabled) preload(PRO_EFFECTS_CSS, { as: "style" })
  return null
}
