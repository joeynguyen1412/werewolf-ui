"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"
import type { HomeCopy } from "@/lib/docs/home"
import { useReducedMotion } from "./pin"
import { useScrollLinked } from "./scroll-link"

/** The ten sample screens under the sentence: screen 10 looks like screen 1 because both read the same tokens. */
const SCREENS = 10

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))

/** One small screen: a rail, a title bar and an accent action of one height, a row of cards and a table. Lengths are shares of the 3:2 frame, so a narrow column keeps the gap between the two bars. Radii stay fixed, because it is a picture and the reader's radius setting must not reach it. */
function MiniScreen({ lit, n }: { lit: boolean; n: number }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-sm">
      <div
        data-lit={lit ? "" : undefined}
        className={cn(
          "grid aspect-3/2 w-full grid-cols-[18%_1fr] gap-[4%] rounded-[10px] border bg-background-surface p-[4.5%]",
          "transition-[border-color,opacity] duration-medium ease-standard",
          "border-border opacity-subtle data-lit:border-border-control data-lit:opacity-100",
        )}
      >
        <div className="rounded-[3px] bg-background-raised" />
        <div className="grid min-w-0 grid-rows-[18%_30%_1fr] gap-[5%]">
          <div data-slot="bridge-bars" className="flex items-stretch justify-between gap-[8%]">
            <div data-slot="bridge-title" className="h-full w-[46%] rounded-full bg-background-inverse" />
            <div data-slot="bridge-action" className="h-full w-[24%] rounded-[3px] bg-accent" />
          </div>
          <div className="grid grid-cols-3 gap-[6%]">
            {[0, 1, 2].map((cell) => (
              <div key={cell} className="rounded-[3px] border border-border" />
            ))}
          </div>
          <div className="rounded-[3px] border border-border" />
        </div>
      </div>
      <span className="font-mono text-xs text-text-tertiary tabular-nums">{String(n).padStart(2, "0")}</span>
    </div>
  )
}

/**
 * The bridge between the comparison and the agent loop (Joey, 2026-11-12): "Screen 10 matches screen 1." Its words
 * light up one after another as the section scrolls up through the screen, then the ten sample screens do. The light
 * follows the scroll both ways. The color moves from the disabled text color to the primary one, so no text is ever
 * dimmed with opacity. With reduced motion, and before the script runs, every word and screen is lit.
 */
export function Bridge({ copy }: { copy: HomeCopy["bridge"] }) {
  const words = copy.title.split(" ")
  const reduced = useReducedMotion()
  const title = React.useRef<HTMLHeadingElement>(null)
  // How many words and screens are lit. Everything, until the script has measured: content never waits on a scroll.
  const [wordsLit, setWordsLit] = React.useState(words.length)
  const [screensLit, setScreensLit] = React.useState(SCREENS)

  useScrollLinked(() => {
    const node = title.current
    if (!node) return
    const rect = node.getBoundingClientRect()
    const view = window.innerHeight
    // 0 when the sentence's top enters the lower part of the screen, 1 when its middle reaches the upper part.
    const start = view * 0.9
    const end = view * 0.4 - rect.height / 2
    const p = clamp((start - rect.top) / (start - end))
    setWordsLit(Math.round(clamp(p / 0.7) * words.length))
    setScreensLit(Math.round(clamp((p - 0.55) / 0.45) * SCREENS))
  }, !reduced)

  const lightWords = reduced ? words.length : wordsLit
  const lightScreens = reduced ? SCREENS : screensLit

  return (
    <section aria-labelledby="bridge" data-slot="bridge">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-3xl px-md py-5xl text-center md:px-xl">
        <h2
          id="bridge"
          ref={title}
          className="font-display text-display-statement text-balance"
        >
          {words.map((word, index) => (
            <React.Fragment key={index}>
              {index > 0 ? " " : null}
              <span
                data-word=""
                data-lit={index < lightWords ? "" : undefined}
                className="text-text-disabled transition-[color] duration-medium ease-standard data-lit:text-text-primary"
              >
                {word}
              </span>
            </React.Fragment>
          ))}
        </h2>
        <div aria-hidden="true" data-slot="bridge-screens" className="grid w-full max-w-5xl grid-cols-5 gap-md md:grid-cols-10">
          {Array.from({ length: SCREENS }, (_, index) => (
            <MiniScreen key={index} n={index + 1} lit={index < lightScreens} />
          ))}
        </div>
        <p className="max-w-xl text-md text-text-secondary">{copy.text}</p>
      </div>
    </section>
  )
}
