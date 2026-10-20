"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"

import { Tabs, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import type { Dictionary } from "@/lib/dictionaries"
import { localePath, parsePathname, writeLangCookie, type Lang } from "@/lib/i18n"

/** EN / VI. The choice is saved in a cookie, which only the root `/` reads. Deeper paths keep the language in the URL. */
export function LanguageSwitch({ lang, dict }: { lang: Lang; dict: Dictionary["header"] }) {
  const pathname = usePathname()
  const router = useRouter()
  const options: { value: Lang; short: string; name: string }[] = [
    { value: "en", short: "EN", name: dict.english },
    { value: "vi", short: "VI", name: dict.vietnamese },
  ]

  React.useEffect(() => {
    writeLangCookie(lang)
  }, [lang])

  return (
    <Tabs
      value={lang}
      onValueChange={(value) => {
        const next = value as Lang
        writeLangCookie(next)
        router.push(localePath(next, parsePathname(pathname).path))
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
