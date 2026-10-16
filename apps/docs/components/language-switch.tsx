"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"

import { Tabs, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import type { Dictionary } from "@/lib/dictionaries"
import { LANG_COOKIE, localePath, parsePathname, type Lang } from "@/lib/i18n"

const YEAR = 60 * 60 * 24 * 365

/** EN / VI. The choice is saved in a cookie, which only the root `/` reads. Deeper paths keep the language in the URL. */
export function LanguageSwitch({ lang, dict }: { lang: Lang; dict: Dictionary["header"] }) {
  const pathname = usePathname()
  const router = useRouter()
  const options: { value: Lang; short: string; name: string }[] = [
    { value: "en", short: "EN", name: dict.english },
    { value: "vi", short: "VI", name: dict.vietnamese },
  ]

  return (
    <Tabs
      value={lang}
      onValueChange={(value) => {
        document.cookie = `${LANG_COOKIE}=${value}; path=/; max-age=${YEAR}; samesite=lax`
        router.push(localePath(value as Lang, parsePathname(pathname).path))
      }}
    >
      <TabsList variant="segmented" size="md" aria-label={dict.language}>
        {options.map(({ value, short, name }) => (
          <TabsTrigger key={value} value={value} aria-label={name} title={name} lang={value} aria-controls={undefined}>
            {short}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
