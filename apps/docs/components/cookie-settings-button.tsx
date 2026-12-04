"use client"

import { openConsentSettings } from "@/lib/consent"

/** The footer link that reopens the cookie settings. A button, because it opens a dialog and goes nowhere. */
export function CookieSettingsButton({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={openConsentSettings} className={className}>
      {children}
    </button>
  )
}
