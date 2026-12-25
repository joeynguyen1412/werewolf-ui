import type * as React from "react"

import { Alert } from "@/registry/werewolf/ui/alert"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { AvatarStack } from "@/registry/werewolf/ui/avatar-stack"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Checkbox } from "@/registry/werewolf/ui/checkbox"
import { DataTrend } from "@/registry/werewolf/ui/data-trend"
import { Input } from "@/registry/werewolf/ui/input"
import { Kbd, KbdGroup } from "@/registry/werewolf/ui/kbd"
import { Logo } from "@/registry/werewolf/ui/logo"
import { MessageBubble } from "@/registry/werewolf/ui/message-bubble"
import { OtpInput } from "@/registry/werewolf/ui/otp-input"
import { Progress } from "@/registry/werewolf/ui/progress"
import { Rating } from "@/registry/werewolf/ui/rating"
import { Skeleton, SkeletonGroup } from "@/registry/werewolf/ui/skeleton"
import { Slider } from "@/registry/werewolf/ui/slider"
import { Switch } from "@/registry/werewolf/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import { cn } from "@/registry/werewolf/lib/utils"
import { IntentLink } from "@/components/intent-link"
import type { HomeCopy } from "@/lib/docs/home"
import { FRAMEWORKS, type Framework } from "@/lib/frameworks"
import { localePath, type Lang } from "@/lib/i18n"
import { PauseOffscreen } from "./pause-offscreen"
import { Reveal } from "./reveal"
import { revealItem } from "./reveal-item"
import { TitleText } from "./title-text"

type Samples = HomeCopy["wall"]["samples"]
type Tile = { name: string; preview: React.ReactNode }

/**
 * Three rows of real components, eighteen in all, drawn from the registry itself. Each row holds its tiles twice
 * so the track can slide by half and loop without a seam.
 */
function rows(s: Samples): Tile[][] {
  return [
    [
      {
        name: "button",
        preview: (
          <div className="flex gap-sm">
            <Button variant="secondary">{s.cancel}</Button>
            <Button variant="glossy">{s.getStarted}</Button>
          </div>
        ),
      },
      {
        name: "input",
        preview: (
          <div className="flex w-56 flex-col gap-xs">
            <span className="text-sm text-text-primary">{s.email}</span>
            <Input aria-label={s.email} placeholder={s.emailPlaceholder} />
          </div>
        ),
      },
      { name: "switch", preview: <Switch size="md" label={s.notifications} defaultChecked /> },
      {
        name: "badge",
        preview: (
          <div className="flex flex-wrap justify-center gap-sm">
            <Badge variant="success">{s.paid}</Badge>
            <Badge variant="warning">{s.due}</Badge>
            <Badge variant="destructive">{s.failed}</Badge>
            <Badge>{s.beta}</Badge>
          </div>
        ),
      },
      {
        name: "tabs",
        preview: (
          <Tabs defaultValue="grid">
            <TabsList variant="segmented" size="sm" aria-label={s.grid}>
              <TabsTrigger value="grid" aria-controls={undefined}>
                {s.grid}
              </TabsTrigger>
              <TabsTrigger value="list" aria-controls={undefined}>
                {s.list}
              </TabsTrigger>
              <TabsTrigger value="board" aria-controls={undefined}>
                {s.board}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        ),
      },
      {
        name: "alert",
        preview: (
          <Alert title={s.alertTitle} className="w-64">
            {s.alertText}
          </Alert>
        ),
      },
    ],
    [
      { name: "otp-input", preview: <OtpInput length={6} aria-label={s.code} defaultValue="482" /> },
      { name: "slider", preview: <Slider aria-label={s.volume} defaultValue={[60]} className="w-56" /> },
      { name: "progress", preview: <Progress label={s.uploading} value={40} showValue className="w-56" /> },
      {
        name: "avatar-stack",
        preview: (
          <AvatarStack label="LT, AP, M">
            <Avatar alt="" color="blue">
              LT
            </Avatar>
            <Avatar alt="" color="green">
              AP
            </Avatar>
            <Avatar alt="" color="purple">
              M
            </Avatar>
          </AvatarStack>
        ),
      },
      { name: "checkbox", preview: <Checkbox label={s.remember} defaultChecked /> },
      { name: "rating", preview: <Rating aria-label={s.rating} defaultValue={4} /> },
    ],
    [
      {
        name: "data-trend",
        preview: <DataTrend label={s.revenue} value="24,800" trend="up" change="12.5%" comparison={s.previous} />,
      },
      {
        name: "kbd",
        preview: (
          <KbdGroup>
            <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </KbdGroup>
        ),
      },
      {
        name: "skeleton",
        preview: (
          <SkeletonGroup className="flex w-56 items-start gap-md">
            <Skeleton shape="circular" />
            <div className="flex flex-1 flex-col text-sm">
              <Skeleton className="w-24" />
              <Skeleton lines={2} />
            </div>
          </SkeletonGroup>
        ),
      },
      {
        name: "message-bubble",
        preview: (
          <MessageBubble side="end" variant="accent" time="10:42" status="read">
            {s.bubble}
          </MessageBubble>
        ),
      },
    ],
  ]
}

/**
 * One tile: the component, drawn by the component, and the command that adds it. The preview is inert, so none of
 * its controls can take focus or a click; the tile itself only lifts under the pointer and shows its command.
 */
function WallTile({ tile }: { tile: Tile }) {
  return (
    <div
      data-slot="wall-tile"
      data-component={tile.name}
      className={cn(
        "group/tile flex w-72 shrink-0 flex-col overflow-clip rounded-container surface-panel",
        "transition-none motion-safe:transition-transform duration-medium ease-standard",
        "motion-safe:hover:-translate-y-xs",
      )}
    >
      <div inert className="flex h-33 items-center justify-center p-lg">
        {tile.preview}
      </div>
      <div className="flex items-center justify-between gap-md border-t border-border px-lg py-md">
        <span className="font-mono text-sm text-text-primary">{tile.name}</span>
        <span className="font-mono text-xs text-text-secondary opacity-0 transition-[opacity] duration-fast ease-standard group-hover/tile:opacity-100">
          add {tile.name}
        </span>
      </div>
    </div>
  )
}

/** One group of frameworks: what it covers, then each framework's own mark beside its name. */
function Frameworks({ id, label, items }: { id: string; label: string; items: Framework[] }) {
  return (
    <div className="flex flex-col gap-md">
      <p id={id} className="text-sm text-text-secondary">
        {label}
      </p>
      <ul aria-labelledby={id} className="flex flex-wrap gap-x-lg gap-y-md sm:gap-x-xl">
        {items.map((framework) => (
          <li key={framework.id} data-framework={framework.id} className="flex items-center gap-sm text-md text-text-primary">
            <Logo name={framework.logo} />
            {framework.name}
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * "{n} components. One command each." (Joey, 2026-11-12). {n} is the spec count. The rows slide in opposite directions,
 * and stop while the pointer is on a row or focus is anywhere in the section (the link). With reduced motion they stand still. The rows
 * are decoration: hidden from the accessibility tree, with a real link to the components beside them. The frameworks
 * (Joey, 2026-12-25) are the ones a Code tab offers; the native ones say how many components they cover, because not
 * every component has a native version.
 */
export function ComponentWall({
  lang,
  copy,
  count,
  nativeCount,
  browse,
  command,
}: {
  lang: Lang
  copy: HomeCopy["wall"]
  count: number
  /** How many of them also generate for iOS and Android. */
  nativeCount: number
  /** The label of the link to the library. */
  browse: string
  /** The install line shown beside the link. */
  command: string
}) {
  return (
    <section
      aria-labelledby="wall"
      data-slot="component-wall"
      data-below-fold=""
      data-pause-offscreen=""
      className="group/wall overflow-clip py-4xl"
    >
      <PauseOffscreen />
      <Reveal stagger className="mx-auto flex w-full max-w-6xl flex-col gap-2xl px-md pb-3xl md:px-xl">
        <h2 id="wall" {...revealItem(0)} className="font-display text-display-2 text-balance">
          <TitleText>{copy.title.replace("{n}", String(count))}</TitleText>
        </h2>
        <div className="grid items-start gap-x-3xl gap-y-2xl lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
          <div {...revealItem(1)} className="flex min-w-0 flex-col gap-xl">
            <p className="max-w-xl text-md text-text-secondary">{copy.text}</p>
            <div className="flex flex-wrap items-center gap-md">
              <code className="rounded-item border border-border bg-background-sunken px-md py-sm font-mono text-sm">
                <span aria-hidden="true" className="text-text-tertiary">
                  ${" "}
                </span>
                {command}
              </code>
              <Button asChild variant="secondary" size="lg">
                <IntentLink href={localePath(lang, "/components")}>{browse}</IntentLink>
              </Button>
            </div>
          </div>
          <div {...revealItem(2)} data-slot="wall-frameworks" className="flex min-w-0 flex-col gap-xl">
            <Frameworks id="wall-web" label={copy.frameworks.web} items={FRAMEWORKS.filter((f) => f.platform === "web")} />
            <Frameworks
              id="wall-native"
              label={copy.frameworks.native.replace("{native}", String(nativeCount))}
              items={FRAMEWORKS.filter((f) => f.platform !== "web")}
            />
          </div>
        </div>
      </Reveal>
      <div data-slot="wall-rows" aria-hidden="true" className="flex flex-col gap-lg">
        {rows(copy.samples).map((tiles, index) => (
          <div key={index} data-row={index} className="py-xs">
            <div
              className={cn(
                "flex w-max gap-lg pe-lg",
                index % 2 === 0 ? "motion-safe:animate-wall-left" : "motion-safe:animate-wall-right",
                "hover:[animation-play-state:paused] group-focus-within/wall:[animation-play-state:paused]",
              )}
            >
              {[0, 1].flatMap((copyIndex) =>
                tiles.map((tile) => <WallTile key={`${copyIndex}-${tile.name}`} tile={tile} />),
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
