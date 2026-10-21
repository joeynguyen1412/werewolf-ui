"use client"

import { writeLangCookie, type Lang } from "@/lib/i18n"

export function ZoneLink({ lang, ...props }: React.ComponentProps<"a"> & { lang: Lang }) {
  return (
    <a
      {...props}
      onClick={(event) => {
        writeLangCookie(lang)
        props.onClick?.(event)
      }}
    />
  )
}
