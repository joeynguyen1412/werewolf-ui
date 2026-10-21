"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"
import type { HomeCopy } from "@/lib/docs/home"

type Mode = "dark" | "light"

const ROWS = [
  { name: "color-accent", swatch: "bg-accent" },
  { name: "color-background-raised", swatch: "bg-background-raised border border-border" },
  { name: "color-success", swatch: "bg-success" },
]

export function TokensModeDemo({ copy }: { copy: HomeCopy["inside"] }) {
  const [mode, setMode] = React.useState<Mode>("dark")
  const select = (value: string) => {
    if (value) setMode(value as Mode)
  }
  return (
    <div className="flex flex-col gap-md">
      <ToggleGroup type="single" size="sm" value={mode} onValueChange={select} aria-label={copy.demo.mode}>
        <ToggleGroupItem value="dark">{copy.demo.dark}</ToggleGroupItem>
        <ToggleGroupItem value="light">{copy.demo.light}</ToggleGroupItem>
      </ToggleGroup>
      <ul
        data-slot="tokens-sample"
        data-theme={mode}
        className="flex flex-col gap-sm rounded-element border border-border p-md transition-[background-color,border-color,color] duration-medium ease-standard"
      >
        {ROWS.map((row) => (
          <li key={row.name} className="flex items-center gap-sm font-mono text-sm text-text-secondary">
            <span
              aria-hidden
              className={cn(
                "size-6 rounded-inner transition-[background-color] duration-medium ease-standard",
                row.swatch,
              )}
            />
            {row.name}
          </li>
        ))}
      </ul>
    </div>
  )
}
