"use client"

import * as React from "react"
import { IconArrowUp, IconBell, IconSparkles } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { composerActionsClassName, composerRootClassName, composerToolbarClassName } from "@/registry/werewolf/ui/composer"
import { messageListDotClassName, messageListTypingBubbleClassName } from "@/registry/werewolf/ui/message-list"
import type { HomeCopy } from "@/lib/docs/home"
import type { Lang } from "@/lib/i18n"
import { DashboardBlock } from "./dashboard/blocks"
import { CRM_TOTAL, CRM_USER, DASHBOARD_BLOCKS } from "./dashboard/data"
import { AppRail } from "./dashboard/shell"
import { startHeroSequence } from "./hero-sequence"

/**
 * The hero's right side (Joey, 2026-11-15): a chat where the prompt is typed into a composer and sent, the agent
 * answers, and an app frame fills with the six dashboard blocks. All of it is a picture: never read out, never in the
 * tab order. The server HTML is the end state (the sent message, the reply, the frame); `hero-sequence.ts` plays the
 * script over it, once, from the start state that `data-hero-seq="pending"` draws in globals.css.
 */

// The frame is 4:5; from lg it is no taller than what is left under the header, the chat and the panel padding.
const FRAME_MAX = "max-w-md lg:max-w-[min(30rem,calc((100dvh-var(--site-header-height,3.5rem)-18rem)*0.8))]"

/** A string as one span per character, in words that never break, so the typed text lays out exactly as the whole. */
function Chars({ text }: { text: string }) {
  return text.split(" ").map((word, w, words) => (
    <React.Fragment key={w}>
      <span className="whitespace-nowrap">
        {[...word].map((char, c) => (
          <span key={c} data-seq="char" className="relative">
            {char}
          </span>
        ))}
      </span>
      {w < words.length - 1 ? (
        <span data-seq="char" className="relative">
          {" "}
        </span>
      ) : null}
    </React.Fragment>
  ))
}

function HeroChat({ copy }: { copy: HomeCopy["chat"] }) {
  return (
    <div data-slot="hero-chat" className="flex w-full flex-col gap-md" aria-hidden="true">
      {/* The composer is drawn over the place of the message it becomes and may reach down over the agent's row, which
          is still empty then: it reserves no room of its own, so the chat's final height is there from the first paint. */}
      <div className="relative">
        <div data-seq="composer" data-slot="hero-composer" className={cn(composerRootClassName, "absolute inset-x-0 top-0")}>
          {/* The accent the box turns into while it shrinks to the message: a layer under the text, cross-faded in. */}
          <span data-seq="composer-fill" aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] bg-accent opacity-0" />
          <p data-seq="composer-body" className="relative min-w-0 font-sans text-input leading-(--body-leading) text-text-primary">
            <span data-seq="lead" className="relative inline-block w-0" />
            <Chars text={copy.prompt} />
            <span data-seq="placeholder" className="absolute inset-0 text-text-secondary">
              {copy.placeholder}
            </span>
          </p>
          <div data-seq="composer-body" className={cn(composerToolbarClassName, "relative")}>
            <div className={composerActionsClassName} />
            <Button
              data-seq="send"
              size="sm"
              iconOnly
              aria-label={copy.send}
              tabIndex={-1}
              className="data-pressed:overlay-pressed-on-accent motion-safe:data-pressed:scale-pressed"
            >
              <IconArrowUp size={16} />
            </Button>
          </div>
        </div>
        <div data-slot="hero-chat-you" className="flex items-start justify-end gap-sm">
          <p
            data-seq="bubble"
            className="max-w-[85%] rounded-container rounded-ee-inner bg-accent px-md py-sm text-sm text-text-on-accent"
          >
            {copy.prompt}
          </p>
          <span data-seq="you-avatar" className="flex">
            <Avatar alt={copy.you} name={CRM_USER} size="md" />
          </span>
        </div>
      </div>
      <div data-slot="hero-chat-agent" className="flex items-start gap-sm">
        <span
          data-seq="agent-avatar"
          className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background-surface text-icon-primary"
        >
          <IconSparkles size={20} />
        </span>
        {/* The slot holds the reply's final box. While the script plays it stays invisible and a bubble that hugs the
            streamed words is drawn over it (reply-live); then the slot shows and the live bubble goes. */}
        <div data-seq="reply-slot" className="relative flex min-w-0 flex-1">
          <p
            data-seq="reply"
            className="max-w-full rounded-container rounded-es-inner border border-border bg-background-surface px-md py-sm text-sm text-text-primary"
          >
            {copy.reply}
          </p>
          <div
            data-seq="reply-live"
            className="absolute start-0 top-0 overflow-clip rounded-container rounded-es-inner border border-border bg-background-surface transition-[width,height] duration-fast ease-standard [contain:layout_paint]"
          >
            <div data-seq="reply-text" className="relative w-max min-w-14 px-md py-sm text-sm text-text-primary">
              {/* A line of the text's height, so the bubble is as tall as one line of words before the first one arrives. */}
              <span aria-hidden="true" className="inline-block h-lh w-0 align-top" />
              {copy.reply.split(" ").map((word, index, words) => (
                <span key={index} data-seq="word" className="hidden">
                  {word}
                  {index < words.length - 1 ? " " : ""}
                </span>
              ))}
              <span data-seq="typing" className="absolute inset-y-0 start-md flex items-center">
                <span data-variant="plain" className={messageListTypingBubbleClassName}>
                  {[0, 1, 2].map((dot) => (
                    <span
                      key={dot}
                      className={cn(
                        messageListDotClassName,
                        dot === 1 && "[animation-delay:calc(var(--duration-loop)*0.15)]",
                        dot === 2 && "[animation-delay:calc(var(--duration-loop)*0.3)]",
                      )}
                    />
                  ))}
                </span>
              </span>
            </div>
          </div>
        </div>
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

/**
 * The frame's box and its slots never move: the frame's look (border, fill, shadow) is its own layer that arrives,
 * so the home scene can measure the slots at their final places from the first paint.
 */
function HeroFrame({ lang, copy }: { lang: Lang; copy: HomeCopy["dashboard"] }) {
  return (
    <div
      data-slot="hero-frame"
      aria-hidden="true"
      inert
      className={cn("relative hidden w-full aspect-4/5 md:block", FRAME_MAX)}
    >
      <div
        data-seq="frame-chrome"
        className="absolute inset-0 rounded-container border border-border bg-background-page shadow-med"
      />
      <div className="relative flex size-full overflow-clip rounded-container p-px">
        <div data-seq="rail" className="flex">
          <AppRail copy={copy} inset={false} />
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-sm p-sm">
          <div data-seq="bar" data-slot="hero-frame-bar" className="flex h-element-md shrink-0 items-center gap-sm">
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
            {DASHBOARD_BLOCKS.map((id) => (
              <div key={id} data-slot="hero-frame-slot" data-block={id} className={cn("relative min-h-0 min-w-0", SLOT_AREA[id])}>
                {/* Pinned, the home scene draws the blocks itself and flies them out of these places. */}
                <div data-seq="block" className="absolute inset-0 rounded-container shadow-low pin:hidden">
                  <DashboardBlock id={id} lang={lang} copy={copy} />
                </div>
              </div>
            ))}
          </div>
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
      data-seq="cards"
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
  const root = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => (root.current ? startHeroSequence(root.current) : undefined), [])
  return (
    <div ref={root} data-slot="hero-stage" data-hero-seq="pending" className="flex min-w-0 flex-col items-center gap-lg">
      <div className={cn("w-full px-lg md:px-0", FRAME_MAX)}>
        <HeroChat copy={copy.chat} />
      </div>
      <HeroFrame lang={lang} copy={copy.dashboard} />
      <HeroCards lang={lang} copy={copy.dashboard} />
    </div>
  )
}
