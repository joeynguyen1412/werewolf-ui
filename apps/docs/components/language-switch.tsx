"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import { IconWorld } from "@tabler/icons-react"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/werewolf/ui/select"
import type { Dictionary } from "@/lib/dictionaries"
import { localePath, parsePathname, writeLangCookie, type Lang } from "@/lib/i18n"

/**
 * The site language as a Select (Joey, 2026-10-29), each language named in itself. The choice is saved in a cookie,
 * which only the root `/` reads. Deeper paths keep the language in the URL.
 */
export function LanguageSwitch({ lang, dict }: { lang: Lang; dict: Dictionary["header"] }) {
  const pathname = usePathname()
  const router = useRouter()
  const options: { value: Lang; name: string }[] = [
    { value: "en", name: dict.english },
    { value: "vi", name: dict.vietnamese },
  ]

  React.useEffect(() => {
    writeLangCookie(lang)
  }, [lang])

  return (
    <Select
      value={lang}
      onValueChange={(value) => {
        const next = value as Lang
        writeLangCookie(next)
        router.push(localePath(next, parsePathname(pathname).path))
      }}
    >
      <SelectTrigger size="md" aria-label={dict.language} leadingIcon={<IconWorld size={16} />} className="w-auto">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(({ value, name }) => (
          <SelectItem key={value} value={value} lang={value}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
