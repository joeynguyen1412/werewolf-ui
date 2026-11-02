"use client"

import * as React from "react"
import Image, { type StaticImageData } from "next/image"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { ZoneLink } from "@/components/zone-link"
import { PRO_EFFECTS, PRO_SCREENS, type HomeCopy, type ProEffect, type ProScreen } from "@/lib/docs/home"
import { proPath, type Lang } from "@/lib/i18n"
import { proHref } from "@/lib/site-zone"
import { PREFS_STYLE_ID, prefersLight, resolveTheme, storedTheme, subscribePrefs } from "@/lib/site-prefs"

import { CanvasFrame } from "./canvas-frame"
import { DASHBOARD_CANVAS } from "./dashboard/data"
import activityShot from "./showcase-shots/activity.webp"
import businessShot from "./showcase-shots/business.webp"
import conversionShot from "./showcase-shots/conversion.webp"

/** How long each screen stays before the showcase moves on, in ms. */
export const SHOWCASE_STEP = 6000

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
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    })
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
      className="absolute inset-0 size-full"
      onLoad={(event) => {
        if (rendered(event.currentTarget)) syncFrame(event.currentTarget)
        else onFail()
      }}
    />
  )
}

/**
 * A screenshot of each Pro screen, taken at 2x from the Pro zone's render page in dark (the showcase panel is always
 * dark; the Pro library is English only, so one set serves both languages). It is the default everywhere; with the Pro
 * zone the live frame takes its place.
 */
const PRO_SCREENSHOTS: Record<Exclude<ProScreen, "effects">, StaticImageData> = {
  activity: activityShot,
  business: businessShot,
  conversion: conversionShot,
}

/**
 * What each effect tile shows. The effects come from the Pro zone's stylesheet and scripts, by these attributes. The
 * stylesheet makes every surface effect `position: relative` in a layer after the site's utilities, so a surface is
 * sized with size-full inside an absolute box, never positioned itself (it drew at zero height in prod).
 */
const Surface = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div className="absolute inset-0">
    <div className={cn("size-full", className)} {...props} />
  </div>
)

function EffectSample({ effect, label }: { effect: ProEffect; label: string }) {
  switch (effect) {
    case "aurora":
      return <Surface data-aurora="" data-effect-palette="aurora" />
    case "shimmer":
      return (
        <span data-shimmer="" className="font-display text-heading-3 @min-[12rem]:text-heading-1 @min-[20rem]:text-display-2">
          Werewolf
        </span>
      )
    case "glow":
      return (
        <Button variant="glossy" size="lg" tabIndex={-1} data-glow="">
          {label}
        </Button>
      )
    case "spotlight":
      return <Surface data-spotlight="" data-track-spotlight="" />
    case "magnetic":
      return (
        <Button variant="secondary" size="lg" tabIndex={-1} data-pro-motion="magnetic">
          {label}
        </Button>
      )
    case "grain":
      return <Surface data-grain="" className="bg-background-raised" />
  }
}

/**
 * The last item of the showcase (Joey, 2026-10-31): the Pro effects side by side, each in its own tile with its name
 * and one line. They play when the Pro zone has loaded its effects; without it the tiles stay still and say so.
 */
function EffectsBoard({ copy, enabled }: { copy: HomeCopy["pro"]; enabled: boolean }) {
  return (
    <div
      data-slot="pro-effects"
      className="@container absolute inset-0 flex flex-col gap-sm bg-background-sunken p-sm @min-[40rem]:gap-md @min-[40rem]:p-lg"
    >
      <ul className="grid min-h-0 flex-1 grid-cols-2 grid-rows-3 gap-sm @min-[40rem]:grid-cols-3 @min-[40rem]:grid-rows-2 @min-[40rem]:gap-md">
        {PRO_EFFECTS.map((effect) => (
          <li
            key={effect}
            data-effect={effect}
            className="relative isolate flex min-h-0 flex-col overflow-clip rounded-container border border-border bg-background-surface"
          >
            <div aria-hidden="true" className="@container relative flex min-h-0 flex-1 items-center justify-center">
              <EffectSample effect={effect} label={copy.effects[effect].name} />
            </div>
            <div className="relative flex flex-col gap-2xs border-t border-border bg-background-surface px-md py-sm">
              <span className="text-sm font-medium text-text-primary">{copy.effects[effect].name}</span>
              <span className="hidden text-xs text-text-secondary @min-[40rem]:block">{copy.effects[effect].text}</span>
            </div>
          </li>
        ))}
      </ul>
      {enabled ? null : <p className="text-center text-xs text-text-tertiary">{copy.effectsOff}</p>}
    </div>
  )
}

function ExplorePro({ lang, copy }: { lang: Lang; copy: HomeCopy["pro"] }) {
  return (
    <Button asChild variant="glossy" size="lg">
      <ZoneLink lang={lang} href={proPath(lang)}>
        {copy.cta}
      </ZoneLink>
    </Button>
  )
}

const REDUCED = "(prefers-reduced-motion: reduce)"
const hasMatchMedia = () => typeof window.matchMedia === "function"

function useReducedMotion() {
  return React.useSyncExternalStore(
    (onChange) => {
      if (!hasMatchMedia()) return () => {}
      const query = window.matchMedia(REDUCED)
      query.addEventListener("change", onChange)
      return () => query.removeEventListener("change", onChange)
    },
    () => hasMatchMedia() && window.matchMedia(REDUCED).matches,
    () => true,
  )
}

/**
 * The Pro showcase (Joey, 2026-10-31): one large screen on a dark panel, the four screens listed beside it. The
 * showcase moves on by itself, a bar filling under the current screen's name; it waits while the pointer or focus is
 * on it or it is off screen, and stands still under reduced motion. With the Pro zone the screens are live; without
 * it they are pictures made from the free components.
 */
export function ProScreens({
  lang,
  enabled,
  copy,
  title,
}: {
  lang: Lang
  enabled: boolean
  copy: HomeCopy["pro"]
  /** The section heading, drawn inside the dark panel. */
  title?: React.ReactNode
}) {
  const mounted = useMounted()
  const still = useReducedMotion()
  const [index, setIndex] = React.useState(0)
  const [held, setHeld] = React.useState(false)
  const [visible, setVisible] = React.useState(false)
  const [failed, setFailed] = React.useState<ReadonlySet<ProScreen>>(() => new Set())
  const root = React.useRef<HTMLDivElement>(null)
  const tabs = React.useRef<(HTMLButtonElement | null)[]>([])
  const id = React.useId()
  const screen = PRO_SCREENS[index]
  const running = mounted && !still && !held && visible

  React.useEffect(() => {
    const node = root.current
    if (!node || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const select = (next: number, focus = false) => {
    const wrapped = (next + PRO_SCREENS.length) % PRO_SCREENS.length
    setIndex(wrapped)
    if (focus) tabs.current[wrapped]?.focus()
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const step: Record<string, number> = {
      ArrowDown: 1,
      ArrowRight: 1,
      ArrowUp: -1,
      ArrowLeft: -1,
    }
    if (event.key in step) select(index + step[event.key], true)
    else if (event.key === "Home") select(0, true)
    else if (event.key === "End") select(PRO_SCREENS.length - 1, true)
    else return
    event.preventDefault()
  }

  const counter = copy.counter.replace("{n}", String(index + 1)).replace("{total}", String(PRO_SCREENS.length))

  return (
    <div
      ref={root}
      data-slot="pro-screens"
      data-theme="dark"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHeld(false)
      }}
      className="relative isolate overflow-clip rounded-page border border-border bg-background-page p-lg text-text-primary shadow-high [--ring-offset-color:var(--color-background-page)] md:p-2xl"
    >
      <div data-slot="pro-spotlight" aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      <div className="flex flex-col gap-2xl">
        <div className="flex flex-col gap-xl lg:flex-row lg:items-end lg:justify-between">
          <div className="flex max-w-3xl flex-col items-start gap-md">
            <Badge variant="info" dot>
              {copy.badge}
            </Badge>
            {title}
            <p className="max-w-2xl text-md text-text-secondary">{copy.text}</p>
          </div>
          <div className="shrink-0">
            <ExplorePro lang={lang} copy={copy} />
          </div>
        </div>
        <div className="grid gap-xl lg:grid-cols-[minmax(0,1fr)_minmax(0,2.8fr)] lg:items-center">
          <div
            role="tablist"
            aria-label={copy.screensLabel}
            aria-orientation="vertical"
            onKeyDown={onKeyDown}
            className="flex gap-xs max-lg:-mx-lg max-lg:-my-xs max-lg:overflow-x-auto max-lg:px-lg max-lg:py-xs max-lg:[scrollbar-width:none] lg:flex-col"
          >
            {PRO_SCREENS.map((item, i) => {
              const current = i === index
              return (
                <button
                  key={item}
                  ref={(el) => {
                    tabs.current[i] = el
                  }}
                  type="button"
                  role="tab"
                  id={`${id}-tab-${item}`}
                  aria-selected={current}
                  aria-controls={`${id}-panel`}
                  tabIndex={current ? 0 : -1}
                  onClick={() => select(i)}
                  className={cn(
                    // A box of two lines: radius-container keeps finite corners when the pill preset makes radius-element round
                    // (DESIGN.md 8).
                    "relative flex shrink-0 flex-col items-start gap-2xs rounded-container px-md py-sm text-start outline-hidden",
                    // 40px tall on a phone: the ::before reaches size-target-min (44px on touch) without changing the look.
                    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
                    "transition-control duration-fast ease-standard focus-visible:focus-ring",
                    current ? "bg-background-raised shadow-low" : "hover:overlay-hover",
                  )}
                >
                  <span className={cn("text-md font-medium", current ? "text-text-primary" : "text-text-secondary")}>
                    {copy.screens[item]}
                  </span>
                  <span className="hidden text-sm text-text-tertiary lg:block">{copy.details[item]}</span>
                  {current ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-md bottom-2xs h-0.5 overflow-clip rounded-full bg-border"
                    >
                      <span
                        key={`${item}-${index}`}
                        data-slot="pro-progress"
                        className={cn(
                          "block h-full origin-left bg-accent",
                          still ? "" : "animate-[pro-progress_linear_forwards]",
                        )}
                        style={{
                          animationDuration: `${SHOWCASE_STEP}ms`,
                          animationPlayState: running ? "running" : "paused",
                        }}
                        onAnimationEnd={() => select(index + 1)}
                      />
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>

          <div className="flex min-w-0 flex-col gap-sm">
            <div
              role="tabpanel"
              id={`${id}-panel`}
              aria-labelledby={`${id}-tab-${screen}`}
              data-slot="pro-screens-frame"
              className={cn(
                "relative w-full overflow-clip rounded-container border border-border bg-background-surface shadow-high",
                // Six effect tiles need more height than a desktop screen's ratio gives on a phone.
                screen === "effects" && "max-sm:aspect-[4/5]!",
              )}
              style={{
                aspectRatio: `${DASHBOARD_CANVAS.width} / ${DASHBOARD_CANVAS.height}`,
              }}
            >
              {PRO_SCREENS.map((item) => {
                const shown = item === screen
                const live = enabled && mounted && !failed.has(item)
                return (
                  <div
                    key={item}
                    data-screen={item}
                    aria-hidden={shown ? undefined : "true"}
                    inert={!shown || undefined}
                    className={cn(
                      "absolute inset-0 transition-[opacity,scale] duration-slow ease-standard",
                      shown ? "opacity-100" : "pointer-events-none scale-[0.98] opacity-0",
                    )}
                  >
                    {item === "effects" ? (
                      <EffectsBoard copy={copy} enabled={enabled} />
                    ) : (
                      <>
                        <Image
                          src={PRO_SCREENSHOTS[item]}
                          alt=""
                          placeholder="blur"
                          fill
                          sizes="(min-width: 80rem) 56rem, (min-width: 64rem) 70vw, 100vw"
                          className="object-cover object-top-left"
                        />
                        {/* The live screen, drawn at desktop size and scaled down like the screenshot under it, which
                            shows while it loads and stays if it fails. */}
                        {live ? (
                          <CanvasFrame
                            canvas={DASHBOARD_CANVAS}
                            className="absolute inset-0 size-full rounded-none border-0"
                          >
                            <ProFrame
                              lang={lang}
                              screen={item}
                              title={copy.screens[item]}
                              onFail={() => setFailed((current) => new Set(current).add(item))}
                            />
                          </CanvasFrame>
                        ) : null}
                      </>
                    )}
                  </div>
                )
              })}
            </div>
            <p className="self-end text-sm text-text-tertiary tabular-nums" aria-hidden="true">
              {counter}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
