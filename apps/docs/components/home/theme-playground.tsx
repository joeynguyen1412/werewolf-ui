import type { Dictionary } from "@/lib/dictionaries"
import type { HomeCopy } from "@/lib/docs/home"
import { ThemePanel } from "@/components/theme-panel"
import { ThemeSwitch } from "@/components/theme-switch"
import { LiveDemo } from "./live-demo"

export function ThemePlayground({ dict, copy }: { dict: Dictionary; copy: HomeCopy["demoUi"] }) {
  return (
    <div className="flex flex-col gap-lg">
      <div className="flex flex-wrap items-center gap-md">
        <ThemeSwitch dict={dict.header} />
        <ThemePanel dict={dict} trigger="text" />
      </div>
      <LiveDemo copy={copy} />
    </div>
  )
}
