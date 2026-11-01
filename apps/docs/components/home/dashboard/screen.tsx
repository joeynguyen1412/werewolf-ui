import type { HomeCopy } from "@/lib/docs/home"
import type { Lang } from "@/lib/i18n"
import { DashboardBlock } from "./blocks"
import { DASHBOARD_BLOCKS } from "./data"
import { DASHBOARD_GRID, DashboardShell, gridArea } from "./shell"

/** The whole "after" screen at its canvas size: the shell with the six blocks in place. */
export function DashboardScreen({ lang, copy }: { lang: Lang; copy: HomeCopy["dashboard"] }) {
  return (
    <DashboardShell copy={copy} className="size-full rounded-none border-0">
      <div className="grid min-h-0 flex-1 gap-x-md gap-y-xl" style={DASHBOARD_GRID}>
        {DASHBOARD_BLOCKS.map((id) => (
          <div key={id} className="min-h-0 min-w-0" style={gridArea(id)}>
            <DashboardBlock id={id} lang={lang} copy={copy} />
          </div>
        ))}
      </div>
    </DashboardShell>
  )
}
