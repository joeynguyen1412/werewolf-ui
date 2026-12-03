"use client"

import * as React from "react"
import { IconX } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import type { Dictionary } from "@/lib/dictionaries"
import { writeLangCookie, type Lang } from "@/lib/i18n"
import { PRESALE_KEY } from "@/lib/site-prefs"
import { proHref } from "@/lib/site-zone"

export { PRESALE_KEY }
// Bump this when the offer text changes, so a bar dismissed under an earlier offer shows again.
export const PRESALE_VERSION = "2026-12-03"

export function PresaleBar({ lang, dict }: { lang: Lang; dict: Dictionary["presale"] }) {
  const [dismissed, setDismissed] = React.useState(false)
  if (dismissed) return null
  return (
    <div
      data-slot="presale-bar"
      className="[[data-presale-dismissed='2026-12-03']_&]:hidden border-b border-border bg-background-surface"
    >
      <div className="flex items-center justify-center gap-sm px-md py-xs text-sm text-text-secondary">
        <p className="min-w-0 text-center text-pretty">
          {dict.text}{" "}
          <a
            href={proHref(lang, "/pricing")}
            onClick={() => writeLangCookie(lang)}
            className="rounded-inner font-medium text-text-primary underline-offset-4 outline-hidden hover:underline focus-visible:focus-ring"
          >
            {dict.link}
          </a>
        </p>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label={dict.dismiss}
          onClick={() => {
            document.getElementById("content")?.focus()
            setDismissed(true)
            document.documentElement.setAttribute("data-presale-dismissed", PRESALE_VERSION)
            try {
              localStorage.setItem(PRESALE_KEY, PRESALE_VERSION)
            } catch {}
          }}
        >
          <IconX size={16} aria-hidden />
        </Button>
      </div>
    </div>
  )
}
