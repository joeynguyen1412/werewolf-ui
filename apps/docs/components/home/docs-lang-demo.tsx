"use client"

import * as React from "react"

import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"
import type { HomeCopy } from "@/lib/docs/home"
import type { Lang } from "@/lib/i18n"

type DocsLang = "en" | "vi"

export function DocsLangDemo({ lang, copy }: { lang: Lang; copy: HomeCopy["inside"] }) {
  const [shown, setShown] = React.useState<DocsLang>(lang === "vi" ? "vi" : "en")
  const select = (value: string) => {
    if (value) setShown(value as DocsLang)
  }
  return (
    <div className="flex flex-wrap items-center gap-md">
      <ToggleGroup type="single" size="sm" value={shown} onValueChange={select} aria-label={copy.demo.language}>
        <ToggleGroupItem value="en" lang="en">
          EN
        </ToggleGroupItem>
        <ToggleGroupItem value="vi" lang="vi">
          VI
        </ToggleGroupItem>
      </ToggleGroup>
      <p lang={shown} aria-live="polite" className="text-md text-text-primary">
        {copy.docsSample[shown]}
      </p>
    </div>
  )
}
