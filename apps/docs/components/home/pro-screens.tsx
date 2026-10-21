"use client"

import * as React from "react"

import { Button } from "@/registry/werewolf/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import { PRO_SCREENS, type HomeCopy, type ProScreen } from "@/lib/docs/home"
import { proPath, writeLangCookie, type Lang } from "@/lib/i18n"
import { proHref } from "@/lib/pro-zone"

function useMode() {
  const [mode, setMode] = React.useState<"light" | "dark">("dark")
  React.useEffect(() => {
    const root = document.documentElement
    const read = () => setMode(root.getAttribute("data-theme") === "light" ? "light" : "dark")
    read()
    const observer = new MutationObserver(read)
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-theme"],
    })
    return () => observer.disconnect()
  }, [])
  return mode
}

function ExplorePro({ lang, copy }: { lang: Lang; copy: HomeCopy["pro"] }) {
  return (
    <Button asChild variant="secondary" size="md">
      <a href={proPath(lang)} onClick={() => writeLangCookie(lang)}>
        {copy.cta}
      </a>
    </Button>
  )
}

export function ProScreens({ lang, enabled, copy }: { lang: Lang; enabled: boolean; copy: HomeCopy["pro"] }) {
  const mode = useMode()
  const [failed, setFailed] = React.useState<ProScreen | null>(null)

  if (!enabled)
    return (
      <div data-slot="pro-screens" className="flex flex-col items-start gap-md">
        <ul className="grid w-full gap-md sm:grid-cols-2">
          {PRO_SCREENS.map((screen) => (
            <li
              key={screen}
              className="rounded-container border border-border bg-background-surface p-lg text-md font-medium text-text-primary"
            >
              {copy.screens[screen]}
            </li>
          ))}
        </ul>
        <p className="text-sm text-text-secondary">{copy.fallback}</p>
        <ExplorePro lang={lang} copy={copy} />
      </div>
    )

  return (
    <div className="flex flex-col items-start gap-md">
      <div
        data-slot="pro-screens"
        data-beam=""
        className="relative w-full rounded-container border border-border bg-background-surface shadow-med"
      >
        <Tabs defaultValue={PRO_SCREENS[0]}>
          <div className="flex items-center gap-md overflow-x-auto border-b border-border px-md py-sm">
            <span aria-hidden className="flex gap-xs">
              <span className="size-2 rounded-full bg-background-raised" />
              <span className="size-2 rounded-full bg-background-raised" />
              <span className="size-2 rounded-full bg-background-raised" />
            </span>
            <TabsList variant="segmented" size="sm" aria-label={copy.screensLabel}>
              {PRO_SCREENS.map((screen) => (
                <TabsTrigger key={screen} value={screen}>
                  {copy.screens[screen]}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {PRO_SCREENS.map((screen) => (
            <TabsContent key={screen} value={screen} className="m-0">
              {failed === screen ? (
                <div className="flex h-[min(75dvh,720px)] flex-col items-center justify-center gap-md p-lg text-center">
                  <p className="text-md font-medium text-text-primary">{copy.screens[screen]}</p>
                  <ExplorePro lang={lang} copy={copy} />
                </div>
              ) : (
                <iframe
                  src={`${proHref(lang, `/render/screens/${screen}`)}?theme=${mode}`}
                  title={copy.screens[screen]}
                  loading="lazy"
                  className="block h-[min(75dvh,720px)] w-full rounded-b-container"
                  onLoad={(event) => {
                    try {
                      if (!event.currentTarget.contentDocument?.querySelector("[data-render]")) setFailed(screen)
                    } catch {
                      setFailed(screen)
                    }
                  }}
                />
              )}
            </TabsContent>
          ))}
        </Tabs>
      </div>
      <ExplorePro lang={lang} copy={copy} />
    </div>
  )
}
