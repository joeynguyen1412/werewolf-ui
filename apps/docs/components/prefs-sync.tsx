"use client"

import { usePathname } from "next/navigation"
import { useEffect, useLayoutEffect } from "react"

import { writeLangCookie, type Lang } from "@/lib/i18n"
import { PREFS_KEY, applyStoredPrefs } from "@/lib/site-prefs"
import { observeMaterialRefraction } from "@/registry/werewolf/lib/material"

/** Keeps theme and the language cookie aligned when a navigation recreates the document element. */
export function PrefsSync({ lang }: { lang: Lang }) {
  const pathname = usePathname()
  useLayoutEffect(() => {
    applyStoredPrefs()
  }, [pathname])
  useEffect(() => {
    return observeMaterialRefraction()
  }, [])
  useEffect(() => {
    writeLangCookie(lang)
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) applyStoredPrefs()
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === PREFS_KEY) applyStoredPrefs()
    }
    window.addEventListener("pageshow", onPageShow)
    window.addEventListener("storage", onStorage)
    return () => {
      window.removeEventListener("pageshow", onPageShow)
      window.removeEventListener("storage", onStorage)
    }
  }, [lang])
  return null
}
