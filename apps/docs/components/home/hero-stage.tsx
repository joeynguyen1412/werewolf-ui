import type * as React from "react"
import { IconBell, IconSparkles } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Badge } from "@/registry/werewolf/ui/badge"
import type { HomeCopy } from "@/lib/docs/home"
import type { Lang } from "@/lib/i18n"
import { DashboardBlock } from "./dashboard/blocks"
import { CRM_TOTAL, CRM_USER, DASHBOARD_BLOCKS } from "./dashboard/data"
import { AppRail } from "./dashboard/shell"

/**
 * The hero's right side (Joey, 2026-11-15): a chat where the prompt types in and the agent answers, above a small app
 * frame that fills with the six dashboard blocks. All of it is a picture: in the HTML from the server, never read out,
 * never in the tab order. Motion is decoration and only `motion-safe:`: with reduced motion everything is already there.
 */

const WORD_STEP = 0.4

/** When each part arrives, in steps of `duration-fast` after load (the same clock as the headline's reveal). */
export function heroTimeline(prompt: string) {
  const words = prompt.split(" ").length
  const bubble = 4
  const reply = bubble + 1 + words * WORD_STEP + 1
  const blocks = reply + 1.5
  return {
    bubble,
    word: (index: number) => bubble + 1 + index * WORD_STEP,
    reply,
    block: (index: number) => blocks + index,
  }
}

// The frame is 4:5; from lg it is no taller than what is left under the header, the chat and the panel padding.
const FRAME_MAX = "max-w-md lg:max-w-[min(30rem,calc((100dvh-var(--site-header-height,0px)-18rem)*0.8))]"

const step = (n: number) => ({ "--reveal-step": n }) as React.CSSProperties

/** Arrives with the load clock: a fade and a short rise, off under reduced motion. */
export const STAGE_ARRIVE =
  "transition-[opacity,translate] duration-medium ease-enter delay-[calc(var(--duration-fast)*var(--reveal-step,0))] motion-safe:starting:translate-y-(--spacing-md) motion-safe:starting:opacity-0"

function HeroChat({ copy }: { copy: HomeCopy["chat"] }) {
  const time = heroTimeline(copy.prompt)
  return (
    <div data-slot="hero-chat" className="flex w-full flex-col gap-sm" aria-hidden="true">
      <div data-slot="hero-chat-you" style={step(time.bubble)} className={cn("flex items-start justify-end gap-sm", STAGE_ARRIVE)}>
        <p className="max-w-[85%] rounded-container rounded-ee-inner bg-accent px-md py-sm text-sm text-text-on-accent">
          {copy.prompt.split(" ").map((word, index, all) => (
            <span
              key={index}
              data-slot="hero-chat-word"
              style={step(time.word(index))}
              className="transition-opacity duration-fast ease-enter delay-[calc(var(--duration-fast)*var(--reveal-step,0))] motion-safe:starting:opacity-0"
            >
              {word}
              {index < all.length - 1 ? " " : ""}
            </span>
          ))}
        </p>
        <Avatar alt={copy.you} name={CRM_USER} size="sm" />
      </div>
      <div data-slot="hero-chat-agent" style={step(time.reply)} className={cn("flex items-start gap-sm", STAGE_ARRIVE)}>
        <span className="flex size-element-sm shrink-0 items-center justify-center rounded-full border border-border bg-background-surface text-icon-primary">
          <IconSparkles size={16} />
        </span>
        <p className="rounded-container rounded-es-inner border border-border bg-background-surface px-md py-sm text-sm text-text-primary shadow-low">
          {copy.reply}
        </p>
      </div>
    </div>
  )
}

// The same cells as the setup bento beside the prompt, so a block keeps its shape when it flies there.
const SLOT_AREA: Record<(typeof DASHBOARD_BLOCKS)[number], string> = {
  stats: "[grid-area:stats]",
  pipeline: "[grid-area:pipeline]",
  contacts: "[grid-area:contacts]",
  types: "[grid-area:types]",
  owners: "[grid-area:owners]",
  followups: "[grid-area:followups]",
}

function HeroFrame({ lang, copy, chat }: { lang: Lang; copy: HomeCopy["dashboard"]; chat: HomeCopy["chat"] }) {
  const time = heroTimeline(chat.prompt)
  return (
    <div
      data-slot="hero-frame"
      aria-hidden="true"
      inert
      className={cn(
        "hidden w-full aspect-4/5 overflow-clip rounded-container border border-border bg-background-surface shadow-med md:flex",
        FRAME_MAX,
      )}
    >
      <AppRail copy={copy} />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-sm p-sm">
        <div data-slot="hero-frame-bar" className="flex h-element-md shrink-0 items-center gap-sm">
          <p className="truncate text-sm font-medium">{copy.lists.items.recentlyViewed}</p>
          <Badge>{CRM_TOTAL}</Badge>
          <IconBell size={16} className="ms-auto text-icon-secondary" />
          <Avatar alt={CRM_USER} name={CRM_USER} size="sm" />
        </div>
        <div
          data-slot="hero-frame-grid"
          className={cn(
            "grid min-h-0 flex-1 grid-cols-2 gap-sm",
            "[grid-template-areas:'stats_stats''pipeline_types''contacts_contacts''owners_followups']",
            "[grid-template-rows:minmax(0,1.2fr)_minmax(0,1.3fr)_minmax(0,1.9fr)_minmax(0,1.3fr)]",
          )}
        >
          {DASHBOARD_BLOCKS.map((id, index) => (
            <div key={id} data-slot="hero-frame-slot" data-block={id} className={cn("relative min-h-0 min-w-0", SLOT_AREA[id])}>
              {/* Pinned, the home scene draws the blocks itself and flies them out of these places. */}
              <div
                style={step(time.block(index))}
                className={cn("absolute inset-0 rounded-container shadow-low pin:hidden", STAGE_ARRIVE)}
              >
                <DashboardBlock id={id} lang={lang} copy={copy} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
/** Phones: the six blocks as one row to swipe through (Joey, 2026-10-30). The cards are inert, the row still scrolls. */
function HeroCards({ lang, copy }: { lang: Lang; copy: HomeCopy["dashboard"] }) {
  return (
    <div
      data-slot="hero-cards"
      aria-hidden="true"
      tabIndex={-1}
      className="flex w-full snap-x snap-mandatory scroll-px-lg gap-md overflow-x-auto overscroll-x-contain px-lg pt-xs pb-xl [scrollbar-width:none] md:hidden"
    >
      {DASHBOARD_BLOCKS.map((id) => (
        <div key={id} inert className="h-72 w-[78%] max-w-80 shrink-0 snap-center rounded-container shadow-low">
          <DashboardBlock id={id} lang={lang} copy={copy} />
        </div>
      ))}
    </div>
  )
}

export function HeroStage({ lang, copy }: { lang: Lang; copy: HomeCopy }) {
  return (
    <div data-slot="hero-stage" className="flex min-w-0 flex-col items-center gap-lg">
      <div className={cn("w-full px-lg md:px-0", FRAME_MAX)}>
        <HeroChat copy={copy.chat} />
      </div>
      <HeroFrame lang={lang} copy={copy.dashboard} chat={copy.chat} />
      <HeroCards lang={lang} copy={copy.dashboard} />
    </div>
  )
}
