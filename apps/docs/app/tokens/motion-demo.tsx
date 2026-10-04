"use client"

import * as React from "react"

import { Button } from "@/registry/werewolf/ui/button"
import { cn } from "@/registry/werewolf/lib/utils"

// Literal class strings so Tailwind sees them.
const DURATIONS = [
  { token: "duration-fast", className: "duration-fast" },
  { token: "duration-medium", className: "duration-medium" },
  { token: "duration-slow", className: "duration-slow" },
]
const EASES = [
  { token: "ease-standard", className: "ease-standard" },
  { token: "ease-enter", className: "ease-enter" },
  { token: "ease-exit", className: "ease-exit" },
]

export function MotionDemo() {
  const [moved, setMoved] = React.useState(false)
  return (
    <div className="flex flex-col gap-lg">
      <div className="flex items-center gap-md">
        <Button variant="secondary" size="sm" onClick={() => setMoved((m) => !m)}>
          Play
        </Button>
        <span className="text-sm text-text-secondary">Each dot travels the same distance with one duration and one easing.</span>
      </div>
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-border font-mono text-xs text-text-tertiary">
            <th scope="col" className="py-sm pr-md font-regular" />
            {EASES.map((e) => (
              <th key={e.token} scope="col" className="py-sm pr-md font-regular">{e.token}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DURATIONS.map((d) => (
            <tr key={d.token} className="border-b border-border last:border-b-0">
              <th scope="row" className="py-md pr-md font-mono text-xs font-regular text-text-secondary">{d.token}</th>
              {EASES.map((e) => (
                <td key={e.token} className="py-md pr-md">
                  <div className="relative h-element-sm rounded-full bg-background-sunken">
                    <span
                      className={cn(
                        "absolute top-xs left-xs size-5 rounded-full bg-accent transition-[translate]",
                        "motion-reduce:transition-none",
                        d.className,
                        e.className,
                        moved && "translate-x-32"
                      )}
                    />
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-center gap-md text-sm text-text-secondary">
        <Button>Press me</Button>
        <span>
          Press feedback: <code className="font-mono text-text-primary">scale-pressed</code> with{" "}
          <code className="font-mono text-text-primary">duration-fast</code> and{" "}
          <code className="font-mono text-text-primary">ease-standard</code>, plus the pressed overlay. No movement under
          reduced motion.
        </span>
      </div>
    </div>
  )
}
