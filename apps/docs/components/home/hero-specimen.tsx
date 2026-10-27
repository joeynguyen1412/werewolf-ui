"use client"

import * as React from "react"
import { IconMoon, IconSun } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import type { HomeCopy } from "@/lib/docs/home"

type Rgb = [number, number, number]

type Reading = {
  height: number
  width: number
  paddingX: number
  radius: number
  buttonRatio: number | null
  textRatio: number | null
  mode: "light" | "dark"
}

// WCAG 2 relative luminance and contrast ratio, the same formula the theme generator checks.
const channel = (c: number) => {
  const v = c / 255
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}
const luminance = ([r, g, b]: Rgb) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
export const contrastRatio = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// Computed colors can come back in any color space (oklch, color(srgb ...)), so a 1px canvas resolves them to sRGB.
function colorReader() {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  return (color: string): Rgb | null => {
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = "#000"
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    return a === 0 ? null : [r, g, b]
  }
}

function surfaceColor(el: Element | null): string | null {
  for (let node = el; node; node = node.parentElement) {
    const bg = getComputedStyle(node).backgroundColor
    if (bg && bg !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(bg)) return bg
  }
  return null
}

function measure(button: HTMLElement, sample: HTMLElement, read: ReturnType<typeof colorReader>): Reading {
  const box = button.getBoundingClientRect()
  const style = getComputedStyle(button)
  const ratio = (fg: string, bg: string | null) => {
    if (!read || !bg) return null
    const a = read(fg)
    const b = read(bg)
    return a && b ? contrastRatio(a, b) : null
  }
  const attr = document.documentElement.getAttribute("data-theme")
  return {
    height: Math.round(box.height),
    width: Math.round(box.width),
    paddingX: Math.round(parseFloat(style.paddingLeft)),
    radius: Math.round(parseFloat(style.borderTopLeftRadius)),
    buttonRatio: ratio(style.color, style.backgroundColor),
    textRatio: ratio(getComputedStyle(sample).color, surfaceColor(sample)),
    mode: attr === "light" ? "light" : "dark",
  }
}

const fmt = (ratio: number) => `${(Math.floor(ratio * 10) / 10).toFixed(1)}:1`

function Ratio({ value, token }: { value: number | null | undefined; token: string }) {
  const pass = value != null && value >= 4.5
  return (
    <span
      data-slot="specimen-ratio"
      data-pass={value == null ? undefined : pass}
      className={cn(
        "inline-flex items-center gap-xs rounded-inner px-xs font-mono text-xs whitespace-nowrap",
        value == null
          ? "bg-background-raised text-text-secondary"
          : pass
            ? "bg-background-success text-text-success"
            : "bg-background-danger text-text-danger",
      )}
    >
      {value != null && <span>{`${fmt(value)} ${pass ? "✓" : "✗"} AA`}</span>}
      <span>{token}</span>
    </span>
  )
}

// Measurements read as a drawing: a value, then its token, set apart by space, never joined by dots.
function Part({ children, quiet }: { children: React.ReactNode; quiet?: boolean }) {
  return <span className={quiet ? "hidden sm:inline" : undefined}>{children}</span>
}

const dim = "absolute flex font-mono text-xs whitespace-nowrap text-text-blue"

/**
 * A real Button on the 4px grid, measured on this page: height, padding, radius and both contrast ratios are read
 * from the rendered element, so they change with the theme, the touch size and the Theme panel. Decorative.
 */
export function HeroSpecimen({ copy }: { copy: HomeCopy["specimen"] }) {
  const buttonRef = React.useRef<HTMLButtonElement>(null)
  const sampleRef = React.useRef<HTMLParagraphElement>(null)
  const [reading, setReading] = React.useState<Reading | null>(null)

  React.useEffect(() => {
    const button = buttonRef.current
    const sample = sampleRef.current
    if (!button || !sample) return
    const read = colorReader()
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setReading(measure(button, sample, read)))
    }
    update()
    const resize = new ResizeObserver(update)
    resize.observe(button)
    // data-theme on <html>, and the Theme panel's <style> in <head> (rewritten on every drag frame).
    const mutations = new MutationObserver(update)
    mutations.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "style"] })
    mutations.observe(document.head, { childList: true, subtree: true, characterData: true })
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      mutations.disconnect()
    }
  }, [])

  return (
    <div
      data-slot="hero-specimen"
      data-pro-motion="parallax"
      aria-hidden="true"
      inert
      className="relative flex w-full min-w-0 flex-col gap-xl rounded-container bg-specimen-grid p-lg md:p-xl"
    >
      <div className="flex items-center justify-between gap-md font-mono text-xs text-text-secondary">
        <span>{copy.label}</span>
        <span className="flex items-center gap-xs">
          {reading?.mode === "light" ? (
            <IconSun size={16} className="text-icon-secondary" />
          ) : (
            <IconMoon size={16} className="text-icon-secondary" />
          )}
          {reading?.mode === "light" ? copy.light : copy.dark}
        </span>
      </div>

      <div className="flex justify-center py-3xl">
        <div className="relative">
          <span
            className={cn(dim, "inset-x-0 bottom-full mb-sm justify-center gap-sm border-b border-border-blue pb-2xs")}
          >
            <Part>w {reading?.width ?? ""}</Part>
            <Part>px {reading?.paddingX ?? ""}</Part>
            <Part>spacing-lg</Part>
          </span>
          <span className={cn(dim, "inset-y-0 right-full mr-sm items-center gap-sm border-r border-border-blue pr-xs")}>
            <Part>h {reading?.height ?? ""}</Part>
            <Part quiet>size-element-lg</Part>
          </span>
          <span
            className={cn(
              dim,
              "inset-y-0 left-full ml-sm hidden items-center gap-sm border-l border-border-blue pl-xs sm:flex",
            )}
          >
            <Part>r {reading?.radius ?? ""}</Part>
            <Part>radius-element</Part>
          </span>
          <Button ref={buttonRef} size="lg" tabIndex={-1}>
            {copy.button}
          </Button>
          <span className="absolute top-full left-1/2 mt-sm -translate-x-1/2">
            <Ratio value={reading?.buttonRatio} token="text-on-accent" />
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-xs border-t border-border pt-md">
        <p ref={sampleRef} className="text-sm text-text-secondary">
          {copy.sample}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <Ratio value={reading?.textRatio} token="text-secondary" />
          <span className="font-mono text-xs text-text-secondary">{copy.note}</span>
        </div>
      </div>
    </div>
  )
}
