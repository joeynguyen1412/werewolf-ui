"use client"

import * as React from "react"

import { Button } from "@/registry/werewolf/ui/button"
import { Token } from "@/registry/werewolf/ui/token"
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

export function MotionDemo({
  play,
  caption,
  pressMe,
  pressLead,
  pressWith,
  pressAnd,
  pressTail,
}: {
  play: string
  caption: string
  pressMe: string
  pressLead: string
  pressWith: string
  pressAnd: string
  pressTail: string
}) {
  const [moved, setMoved] = React.useState(false)
  return (
    <div className="flex flex-col gap-lg">
      <div className="flex items-center gap-md">
        <Button variant="secondary" size="sm" onClick={() => setMoved((m) => !m)}>
          {play}
        </Button>
        <span className="text-sm text-text-secondary">{caption}</span>
      </div>
      {/* The dots travel translate-x-32, so each track keeps room for that on a phone and the table scrolls instead. */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] border-collapse text-left">
          <thead>
            <tr className="border-b border-border font-mono text-xs text-text-tertiary">
              <th scope="col" className="py-sm pr-md font-regular" />
              {EASES.map((e) => (
                <th key={e.token} scope="col" className="py-sm pr-md font-regular"><Token className="font-mono">{e.token}</Token></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DURATIONS.map((d) => (
              <tr key={d.token} className="border-b border-border last:border-b-0">
                <th scope="row" className="py-md pr-md font-regular"><Token className="font-mono">{d.token}</Token></th>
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
      </div>
      <div className="flex items-center gap-md text-sm leading-5 text-text-secondary">
        <Button>{pressMe}</Button>
        <span>
          {pressLead} <Token className="font-mono">scale-pressed</Token> {pressWith}{" "}
          <Token className="font-mono">duration-fast</Token> {pressAnd}{" "}
          <Token className="font-mono">ease-standard</Token>
          {pressTail}
        </span>
      </div>
    </div>
  )
}
