"use client"

import { usePathname } from "next/navigation"
import { useEffect, useLayoutEffect } from "react"

import { writeLangCookie, type Lang } from "@/lib/i18n"
import { applyStoredPrefs } from "@/lib/site-prefs"

/** Keeps theme and the language cookie aligned when a navigation recreates the document element. */
export function PrefsSync({ lang }: { lang: Lang }) {
  const pathname = usePathname()
  useLayoutEffect(() => {
    applyStoredPrefs()
  }, [pathname])
  useEffect(() => {
    writeLangCookie(lang)
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) applyStoredPrefs()
    }
    window.addEventListener("pageshow", onPageShow)
    return () => window.removeEventListener("pageshow", onPageShow)
  }, [lang])
  return null
}
