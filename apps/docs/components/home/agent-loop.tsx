"use client"

import * as React from "react"
import { IconCheck } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import type { HomeCopy } from "@/lib/docs/home"
import { useReducedMotion } from "./pin"

/** How long each step stays when the loop plays by itself (unpinned screens), in ms. */
export const LOOP_STEP = 5000

/** What the Button spec says about itself: the lines in step two come from it, not from memory. */
export type LoopButtonSpec = { variants: string[]; sizes: string[] }

/** One line of a session. Each arrives a beat after the one before; under reduced motion all of them are there. */
function Line({ at, className, children }: { at: number; className?: string; children?: React.ReactNode }) {
  return (
    <div style={{ "--line": at } as React.CSSProperties} className={cn("motion-safe:animate-loop-line", className)}>
      {children}
    </div>
  )
}

const LOCAL_URL = ["http:", "localhost:3000/"].join("/" + "/")

const Tertiary = ({ children }: { children: React.ReactNode }) => <span className="text-text-tertiary">{children}</span>
const Hint = ({ children }: { children: React.ReactNode }) => <span className="text-text-blue">{children}</span>

function Done({ label }: { label: string }) {
  return <IconCheck size={16} role="img" aria-label={label} className="text-text-success" />
}

/** A token's two values: a swatch of the token itself, drawn inside a dark scope and a light one. */
function TokenRow({ name, token, modes }: { name: string; token: string; modes: Record<"dark" | "light", string> }) {
  return (
    <>
      <span>{name}</span>
      {(["dark", "light"] as const).map((mode) => (
        <span key={mode} className="flex items-center gap-sm">
          <span
            aria-hidden="true"
            data-theme={mode}
            className="size-3 rounded-inner border border-border-strong"
            style={{ backgroundColor: `var(--color-${token})` }}
          />
          <span className="text-text-secondary">{modes[mode]}</span>
        </span>
      ))}
    </>
  )
}

export function Session({
  step,
  copy,
  inside,
  button,
  count,
}: {
  step: number
  copy: HomeCopy["loop"]["session"]
  inside: Pick<HomeCopy["inside"], "rules" | "mcp">
  button: LoopButtonSpec
  count: number
}) {
  if (step === 0)
    return (
      <>
        <Line at={0} className="text-text-tertiary">
          {copy.written}
        </Line>
        {inside.rules.map((rule, index) => (
          <Line key={rule} at={1 + index}>
            <span aria-hidden="true">- </span>
            {rule}
          </Line>
        ))}
        <Line at={4} className="h-3" />
        <Line at={6} className="flex items-center gap-sm">
          <Tertiary>{copy.agent}</Tertiary>
          {copy.read} AGENTS.md
          <Done label={copy.done} />
        </Line>
        <Line at={8} className="flex items-center gap-sm">
          <Tertiary>{copy.agent}</Tertiary>
          {copy.read} .agents/skills/werewolf-design/SKILL.md
          <Done label={copy.done} />
        </Line>
        <Line at={10} className="text-text-secondary">
          {copy.ready}
        </Line>
      </>
    )
  if (step === 1)
    return (
      <>
        <Line at={0}>
          <span aria-hidden="true" className="text-text-tertiary">
            →{" "}
          </span>
          list_components()
        </Line>
        <Line at={2} className="text-text-secondary">
          <span aria-hidden="true" className="text-text-tertiary">
            ←{" "}
          </span>
          {copy.components.replace("{n}", String(count))}
        </Line>
        <Line at={4}>
          <span aria-hidden="true" className="text-text-tertiary">
            →{" "}
          </span>
          {inside.mcp.call}
        </Line>
        <Line at={6} className="text-text-secondary">
          <span aria-hidden="true" className="text-text-tertiary">
            ←{" "}
          </span>
          {inside.mcp.reply}
        </Line>
        <Line
          at={9}
          className="mt-md flex flex-col gap-md rounded-container border border-border bg-background-surface p-lg font-sans text-sm"
        >
          <div className="flex items-center justify-between gap-md">
            <span className="font-medium">Button</span>
            <span aria-hidden="true" inert>
              <Button size="sm" tabIndex={-1}>
                Save
              </Button>
            </span>
          </div>
          {(
            [
              [copy.variant, button.variants],
              [copy.size, button.sizes],
            ] as const
          ).map(([label, values]) => (
            <div key={label} className="flex flex-wrap items-center gap-xs">
              <span className="w-16 text-text-secondary">{label}</span>
              {values.map((value) => (
                <Badge key={value} size="sm">
                  {value}
                </Badge>
              ))}
            </div>
          ))}
          <p className="border-t border-border pt-md text-text-secondary">{copy.buttonRule}</p>
        </Line>
      </>
    )
  if (step === 2)
    return (
      <>
        <Line at={0} className="text-text-secondary">
          {'<section className="'}
          <Hint>rounded-container border border-border</Hint>
        </Line>
        <Line at={1} className="ps-lg text-text-secondary">
          <Hint>bg-background-surface p-lg</Hint>
          {'">'}
        </Line>
        <Line at={3} className="ps-lg text-text-secondary">
          {'<h2 className="'}
          <Hint>text-md font-medium text-text-primary</Hint>
          {'">'}
        </Line>
        <Line at={4} className="ps-2xl">
          Pipeline
        </Line>
        <Line at={5} className="ps-lg text-text-secondary">
          {"</h2>"}
        </Line>
        <Line at={6} className="ps-lg text-text-secondary">
          {'<p className="'}
          <Hint>text-sm text-text-secondary</Hint>
          {'">'}
          <span className="text-text-primary">30 contacts</span>
          {"</p>"}
        </Line>
        <Line at={8} className="ps-lg text-text-secondary">
          {'<Button variant="'}
          <Hint>secondary</Hint>
          {'" size="'}
          <Hint>sm</Hint>
          {'">'}
          <span className="text-text-primary">Add person</span>
          {"</Button>"}
        </Line>
        <Line at={10} className="text-text-secondary">
          {"</section>"}
        </Line>
        <Line
          at={12}
          className="mt-lg grid grid-cols-[auto_1fr_1fr] items-center gap-x-xl gap-y-sm rounded-item border border-border px-lg py-md"
        >
          <Tertiary>{copy.token}</Tertiary>
          <Tertiary>{copy.dark}</Tertiary>
          <Tertiary>{copy.light}</Tertiary>
          <TokenRow name="bg-background-surface" token="background-surface" modes={copy} />
          <TokenRow name="text-text-secondary" token="text-secondary" modes={copy} />
        </Line>
      </>
    )
  return (
    <>
      <Line at={0}>
        <Tertiary>$ </Tertiary>npx werewolf-ui lint src
      </Line>
      <Line at={2} className="flex flex-wrap items-center gap-sm">
        <Badge size="sm" variant="destructive">
          {copy.error}
        </Badge>
        WW_COLOR_LITERAL
        <span className="text-text-secondary">src/contacts/header.tsx</span>
      </Line>
      <Line at={3} className="text-text-secondary">
        {copy.lintMessage}
      </Line>
      <Line at={6} className="mt-sm rounded-inner bg-background-red px-sm py-2xs text-text-red">
        {'- <div className="bg-[#6366f1] text-white">'}
      </Line>
      <Line at={8} className="rounded-inner bg-background-green px-sm py-2xs text-text-green">
        {'+ <div className="bg-accent text-text-on-accent">'}
      </Line>
      <Line at={11} className="mt-sm">
        <Tertiary>$ </Tertiary>npx werewolf-ui lint src
      </Line>
      <Line at={13} className="flex items-center gap-sm">
        <Done label={copy.done} />
        {copy.lintClean}
      </Line>
      <Line at={16} className="mt-sm">
        <Tertiary>$ </Tertiary>
        {`npx werewolf-ui check ${LOCAL_URL}`}
      </Line>
      <Line at={18} className="mt-xs grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-sm">
        {(
          [
            ["1440px", copy.dark],
            ["1440px", copy.light],
            ["390px", copy.dark],
            ["390px", copy.light],
          ] as const
        ).map(([width, mode]) => (
          <span
            key={`${width}-${mode}`}
            className="flex items-center gap-sm rounded-item border border-border px-md py-sm"
          >
            <IconCheck size={16} aria-hidden="true" className="text-text-success" />
            {width} {mode}
          </span>
        ))}
      </Line>
    </>
  )
}

/**
 * "What your agent does differently" (Joey, 2026-11-12), in place of "What's in the box": four steps on the left, and
 * on the right a session panel that shows what the agent does at the current step, its lines arriving one by one.
 *
 * The steps turn by themselves, a bar filling under the current one. The loop waits while the pointer or focus is on
 * it or it is off screen, stops for good once the reader picks a step, and stands still under reduced motion.
 */
export function AgentLoop({
  copy,
  inside,
  button,
  count,
}: {
  copy: HomeCopy["loop"]
  inside: Pick<HomeCopy["inside"], "rules" | "mcp">
  button: LoopButtonSpec
  /** How many components the registry has, for the lookup step. */
  count: number
}) {
  const reduced = useReducedMotion()
  const [step, setStep] = React.useState(0)
  const [auto, setAuto] = React.useState(true)
  const [held, setHeld] = React.useState(false)
  const [visible, setVisible] = React.useState(false)
  const root = React.useRef<HTMLElement>(null)
  const panelId = React.useId()
  const total = copy.steps.length
  const running = auto && !reduced && !held && visible

  const pick = (index: number) => {
    setAuto(false)
    setStep(index)
  }

  React.useEffect(() => {
    const node = root.current
    if (!node || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const current = copy.steps[step]
  const counter = copy.counter.replace("{n}", String(step + 1)).replace("{total}", String(total))

  return (
    <section
      ref={root}
      aria-labelledby="loop"
      data-slot="agent-loop"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHeld(false)
      }}
    >
      <div className="mx-auto grid w-full max-w-6xl items-start gap-2xl px-md py-4xl md:px-xl lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-3xl">
        <div className="flex min-w-0 flex-col gap-xl">
          <div className="flex flex-col gap-md">
            <h2 id="loop" className="font-display text-display-2 text-pretty">
              {copy.title}
            </h2>
            <p className="max-w-xl text-md text-text-secondary">{copy.text}</p>
          </div>
          <ol aria-label={copy.stepsLabel} className="flex flex-col gap-xs">
            {copy.steps.map((item, index) => {
              const active = index === step
              return (
                <li key={item.title}>
                  <button
                    type="button"
                    aria-current={active ? "step" : undefined}
                    aria-controls={panelId}
                    onClick={() => pick(index)}
                    className={cn(
                      "relative flex w-full items-start gap-lg rounded-container border p-lg text-start outline-hidden",
                      "transition-control duration-fast ease-standard focus-visible:focus-ring",
                      active ? "border-border bg-background-surface" : "border-transparent hover:overlay-hover",
                    )}
                  >
                    <span aria-hidden="true" className="pt-2xs font-mono text-xs text-text-tertiary">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="flex min-w-0 flex-col gap-xs">
                      <span className="text-md font-medium text-text-primary">{item.title}</span>
                      <span className="text-text-secondary">{item.text}</span>
                    </span>
                    {active && auto && !reduced ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-lg bottom-0.5 h-[3px] overflow-clip rounded-full bg-background-gray"
                      >
                        <span
                          key={`bar-${index}`}
                          data-slot="loop-progress"
                          className="block h-full origin-left animate-[pro-progress_linear_forwards] bg-background-inverse"
                          style={{
                            animationDuration: `${LOOP_STEP}ms`,
                            animationPlayState: running ? "running" : "paused",
                          }}
                          onAnimationEnd={() => setStep((index + 1) % total)}
                        />
                      </span>
                    ) : null}
                  </button>
                </li>
              )
            })}
          </ol>
        </div>

        <div
          id={panelId}
          role="region"
          aria-label={current.tab}
          data-slot="loop-panel"
          className="flex min-w-0 flex-col overflow-clip rounded-container border border-border bg-background-surface shadow-high"
        >
          <div className="flex items-center justify-between gap-md border-b border-border px-lg py-md">
            <span className="font-mono text-sm text-text-secondary">{current.tab}</span>
            <Badge variant="outline" size="sm">
              {counter}
            </Badge>
          </div>
          {/* Keyed by step: the new session types in from its first line. */}
          <div
            key={step}
            data-step={step}
            className="flex flex-col gap-xs bg-background-page lg:min-h-132 p-xl font-mono text-sm text-text-primary"
          >
            <Session step={step} copy={copy.session} inside={inside} button={button} count={count} />
          </div>
        </div>
      </div>
    </section>
  )
}
