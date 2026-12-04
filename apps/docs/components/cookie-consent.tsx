"use client"

import * as React from "react"
import Link from "next/link"

import { Button } from "@/registry/werewolf/ui/button"
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/registry/werewolf/ui/dialog"
import { Switch } from "@/registry/werewolf/ui/switch"
import { useConsentStatus } from "@/lib/analytics-client"
import { CONSENT_OPEN_EVENT, readConsent, writeConsent } from "@/lib/consent"
import type { Dictionary } from "@/lib/dictionaries"
import { localePath, type Lang } from "@/lib/i18n"

const textLinkClassName =
  "rounded-inner font-medium text-text-primary underline underline-offset-4 outline-hidden hover:decoration-2 focus-visible:focus-ring"

/**
 * The cookie notice and its settings dialog. The banner shows until a choice is stored and never blocks the page.
 * Accept and Reject have the same look, so refusing is as easy as agreeing. The footer link opens the dialog again.
 */
export function CookieConsent({ lang, dict }: { lang: Lang; dict: Dictionary["cookies"] }) {
  const status = useConsentStatus()
  const [open, setOpen] = React.useState(false)
  const [analytics, setAnalytics] = React.useState(false)

  React.useEffect(() => {
    // Start from what is stored each time the dialog opens from the footer link.
    const show = () => {
      setAnalytics(readConsent() === "granted")
      setOpen(true)
    }
    window.addEventListener(CONSENT_OPEN_EVENT, show)
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, show)
  }, [])

  const choose = (granted: boolean) => {
    writeConsent(granted)
    // The banner unmounts under the focused button; send focus to the page like the site notice does.
    document.getElementById("content")?.focus()
  }

  const privacyHref = `${localePath(lang, "/privacy")}#section-5`
  const signal = status === "signal"

  return (
    <>
      {status === "pending" && !open ? (
        <section
          data-slot="cookie-banner"
          aria-label={dict.bannerLabel}
          className="pointer-events-none fixed inset-x-0 bottom-0 z-popover flex justify-center px-md pb-[calc(var(--spacing-md)+var(--spacing-safe-bottom))]"
        >
          <div className="material-thick pointer-events-auto flex w-full max-w-2xl flex-col gap-md rounded-page p-lg shadow-high transition-[translate,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:translate-y-md">
            <div className="flex flex-col gap-xs">
              <h2 className="text-md font-medium text-text-primary">{dict.title}</h2>
              <p className="text-sm text-text-secondary text-pretty">
                {dict.text}{" "}
                <Link href={privacyHref} className={textLinkClassName}>
                  {dict.privacyLink}
                </Link>
              </p>
            </div>
            <div className="flex flex-col-reverse gap-sm sm:flex-row sm:justify-end">
              <Button
                variant="ghost"
                onClick={() => {
                  setAnalytics(false)
                  setOpen(true)
                }}
              >
                {dict.settings}
              </Button>
              <Button variant="secondary" onClick={() => choose(false)}>
                {dict.reject}
              </Button>
              <Button variant="secondary" onClick={() => choose(true)}>
                {dict.accept}
              </Button>
            </div>
          </div>
        </section>
      ) : null}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="md" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{dict.dialogTitle}</DialogTitle>
            <DialogDescription>{dict.dialogDescription}</DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-lg">
            <Switch checked disabled label={dict.necessaryLabel} description={dict.necessaryText} />
            <Switch
              checked={signal ? false : analytics}
              disabled={signal}
              onCheckedChange={setAnalytics}
              label={dict.analyticsLabel}
              description={signal ? dict.signalNote : dict.analyticsText}
            />
            <p className="text-sm text-text-secondary">
              <Link href={privacyHref} className={textLinkClassName}>
                {dict.privacyLink}
              </Link>
            </p>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary">{dict.cancel}</Button>
            </DialogClose>
            <Button
              onClick={() => {
                if (!signal) writeConsent(analytics)
                setOpen(false)
              }}
            >
              {dict.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
