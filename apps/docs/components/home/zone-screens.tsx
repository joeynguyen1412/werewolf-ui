"use client"

import * as React from "react"

import { Button } from "@/registry/werewolf/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import { ZoneLink } from "@/components/zone-link"
import { PRO_SCREENS, type HomeCopy, type ProScreen } from "@/lib/docs/home"
import { proPath, type Lang } from "@/lib/i18n"
import { proHref } from "@/lib/site-zone"
import { PREFS_STYLE_ID, prefersLight, resolveTheme, storedTheme, subscribePrefs } from "@/lib/site-prefs"

const FRAME_HEIGHT = "h-[min(75dvh,720px)]"

const subscribeNothing = () => () => {}

function useMounted() {
  return React.useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  )
}

function currentMode(): "light" | "dark" {
  const attr = document.documentElement.getAttribute("data-theme")
  if (attr === "light" || attr === "dark") return attr
  try {
    return resolveTheme(storedTheme(), prefersLight())
  } catch {
    return "dark"
  }
}

function syncFrame(frame: HTMLIFrameElement | null) {
  try {
    const doc = frame?.contentDocument
    if (!doc) return
    doc.documentElement.setAttribute("data-theme", currentMode())
    let style = doc.getElementById(PREFS_STYLE_ID)
    if (!style) {
      style = doc.createElement("style")
      style.id = PREFS_STYLE_ID
      doc.head.append(style)
    }
    style.textContent = document.getElementById(PREFS_STYLE_ID)?.textContent ?? ""
  } catch {
    return
  }
}

function rendered(frame: HTMLIFrameElement) {
  return Boolean(frame.contentDocument?.querySelector("[data-render]"))
}

function ExplorePro({ lang, copy }: { lang: Lang; copy: HomeCopy["pro"] }) {
  return (
    <Button asChild variant="secondary" size="md">
      <ZoneLink lang={lang} href={proPath(lang)}>
        {copy.cta}
      </ZoneLink>
    </Button>
  )
}

function FrameBar({ children }: { children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-md overflow-x-auto border-b border-border px-md py-sm">
      <span aria-hidden className="flex gap-xs">
        <span className="size-2 rounded-full bg-background-raised" />
        <span className="size-2 rounded-full bg-background-raised" />
        <span className="size-2 rounded-full bg-background-raised" />
      </span>
      {children}
    </div>
  )
}

function FramePlaceholder({ title }: { title: string }) {
  return (
    <div className={`flex ${FRAME_HEIGHT} items-center justify-center p-lg text-center`}>
      <p className="text-md font-medium text-text-secondary">{title}</p>
    </div>
  )
}

function ProFrame({
  lang,
  screen,
  title,
  onFail,
}: {
  lang: Lang
  screen: ProScreen
  title: string
  onFail: () => void
}) {
  const ref = React.useRef<HTMLIFrameElement>(null)
  const [src] = React.useState(() => `${proHref(lang, `/render/screens/${screen}`)}?theme=${currentMode()}`)
  const failRef = React.useRef(onFail)
  React.useEffect(() => {
    failRef.current = onFail
  })

  React.useEffect(() => {
    const frame = ref.current
    const doc = frame?.contentDocument
    if (frame && doc?.readyState === "complete" && doc.URL !== "about:blank") {
      if (rendered(frame)) syncFrame(frame)
      else failRef.current()
    }
    const sync = () => syncFrame(ref.current)
    const unsubscribe = subscribePrefs(sync)
    const observer = new MutationObserver(sync)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] })
    return () => {
      unsubscribe()
      observer.disconnect()
    }
  }, [])

  return (
    <iframe
      ref={ref}
      src={src}
      title={title}
      loading="lazy"
      className={`block ${FRAME_HEIGHT} w-full rounded-b-element`}
      onLoad={(event) => {
        if (rendered(event.currentTarget)) syncFrame(event.currentTarget)
        else onFail()
      }}
    />
  )
}

export function ProScreens({ lang, enabled, copy }: { lang: Lang; enabled: boolean; copy: HomeCopy["pro"] }) {
  const mounted = useMounted()
  const [failed, setFailed] = React.useState<ReadonlySet<ProScreen>>(() => new Set())

  // Without the Pro zone: the same browser frame, sized to its content, listing the screens and linking to Pro.
  if (!enabled)
    return (
      <div data-slot="pro-screens" className="flex flex-col items-start gap-md">
        <div
          data-slot="pro-screens-frame"
          className="w-full rounded-container border border-border bg-background-surface shadow-med"
        >
          <FrameBar />
          <div className="flex flex-col gap-lg p-lg md:p-xl">
            <ul className="grid gap-sm sm:grid-cols-2">
              {PRO_SCREENS.map((screen) => (
                <li
                  key={screen}
                  className="rounded-element border border-border bg-background-page bg-specimen-grid px-md py-lg text-md font-medium text-text-primary"
                >
                  {copy.screens[screen]}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-md">
              <p className="text-sm text-text-secondary">{copy.fallback}</p>
              <ExplorePro lang={lang} copy={copy} />
            </div>
          </div>
        </div>
      </div>
    )

  return (
    <div data-slot="pro-screens" className="flex flex-col items-start gap-md">
      <div
        data-slot="pro-screens-frame"
        data-beam=""
        className="relative w-full rounded-container border border-border bg-background-surface shadow-med"
      >
        <Tabs defaultValue={PRO_SCREENS[0]}>
          <FrameBar>
            <TabsList variant="segmented" size="sm" aria-label={copy.screensLabel}>
              {PRO_SCREENS.map((screen) => (
                <TabsTrigger key={screen} value={screen}>
                  {copy.screens[screen]}
                </TabsTrigger>
              ))}
            </TabsList>
          </FrameBar>
          {PRO_SCREENS.map((screen) => (
            <TabsContent key={screen} value={screen} className="px-2xs pb-2xs">
              {failed.has(screen) ? (
                <div className={`flex ${FRAME_HEIGHT} flex-col items-center justify-center gap-md p-lg text-center`}>
                  <p className="text-md font-medium text-text-primary">{copy.screens[screen]}</p>
                  <ExplorePro lang={lang} copy={copy} />
                </div>
              ) : mounted ? (
                <ProFrame
                  lang={lang}
                  screen={screen}
                  title={copy.screens[screen]}
                  onFail={() => setFailed((current) => new Set(current).add(screen))}
                />
              ) : (
                <FramePlaceholder title={copy.screens[screen]} />
              )}
            </TabsContent>
          ))}
        </Tabs>
      </div>
      <ExplorePro lang={lang} copy={copy} />
    </div>
  )
}
