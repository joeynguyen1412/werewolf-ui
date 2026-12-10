import Link from "next/link"
import { IconArrowDown, IconArrowRight, IconCheck, IconLock, IconShieldLock, IconTerminal2 } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import type { HomeCopy } from "@/lib/docs/home"
import { localePath, type Lang } from "@/lib/i18n"

const BUILD_TOOLS = ["list_components", "search", "get_component", "generate_theme", "lint", "get_skill_file"] as const
const BROWSER_TOOLS = ["check_page", "operate_page"] as const

// Concentric corner radii: each nested surface subtracts its parent's padding and border width, clamped at 0px so
// corners stay concentric across every `radius-base` seed preset.
const WELL_RADIUS = "rounded-[max(calc(var(--radius-container)-var(--spacing-sm)-var(--border-width)),0px)]"
const MINI_CARD_RADIUS = "rounded-[max(calc(var(--radius-container)-var(--spacing-sm)*2-var(--border-width)*2),0px)]"

type VisualCopy = HomeCopy["agentBridge"]["visual"]

/** Card 1 illustration: a live control mapped straight into a structured JSON snapshot entry. */
function SnapshotVisual({ copy }: { copy: VisualCopy }) {
  return (
    <div aria-hidden="true" className="flex w-full flex-col items-center gap-xs">
      <div className={cn("flex w-full items-center justify-between gap-sm border border-border bg-background-surface px-md py-sm shadow-low", MINI_CARD_RADIUS)}>
        <span className="truncate text-xs font-medium text-text-primary">{copy.controlName}</span>
        <span className="flex h-4 w-7 shrink-0 items-center justify-end rounded-full surface-heat-track p-2xs">
          <span className="size-3 rounded-full bg-background-raised shadow-low" />
        </span>
      </div>
      <IconArrowDown size={14} className="text-icon-tertiary" />
      <div className={cn("w-full border border-border bg-background-page px-md py-sm font-mono text-xs leading-relaxed shadow-low", MINI_CARD_RADIUS)}>
        <div className="text-text-tertiary">{"{"}</div>
        <div className="ps-sm">
          <span className="text-text-secondary">kind:</span> <span className="text-text-blue">&quot;switch&quot;</span>,
        </div>
        <div className="ps-sm">
          <span className="text-text-secondary">state:</span>{" "}
          <span className="text-text-green">{"{ checked: true }"}</span>,
        </div>
        <div className="ps-sm">
          <span className="text-text-secondary">actions:</span>{" "}
          <span className="text-text-purple">[&quot;toggle&quot;]</span>
        </div>
        <div className="text-text-tertiary">{"}"}</div>
      </div>
    </div>
  )
}

/** Card 2 illustration: sensitive password fields are omitted, and writes require an explicit `allow` gate. */
function SafetyVisual({ copy }: { copy: VisualCopy }) {
  return (
    <div aria-hidden="true" className="flex w-full flex-col gap-sm">
      <div className={cn("flex flex-col gap-xs border border-border bg-background-surface px-md py-sm shadow-low", MINI_CARD_RADIUS)}>
        <div className="flex items-center justify-between gap-sm">
          <span className="text-xs font-medium text-text-primary">{copy.secretLabel}</span>
          <Badge size="sm" variant="warning">
            <IconShieldLock size={12} aria-hidden="true" />
            {copy.omitted}
          </Badge>
        </div>
        <div className="flex items-center gap-xs rounded-inner border border-border bg-background-sunken px-sm py-xs text-xs text-text-tertiary">
          <IconLock size={12} className="shrink-0 text-icon-tertiary" />
          <span className="font-mono tracking-widest">••••••••••••</span>
        </div>
      </div>

      <div className={cn("flex items-center justify-between gap-sm border border-border bg-background-page px-md py-sm shadow-low", MINI_CARD_RADIUS)}>
        <Badge size="sm" variant="default">
          {copy.readOnly}
        </Badge>
        <IconArrowRight size={14} className="shrink-0 text-icon-tertiary" />
        <Badge size="sm" variant="success">
          <IconCheck size={12} aria-hidden="true" />
          {copy.allow}
        </Badge>
      </div>
    </div>
  )
}

/** Card 3 illustration: local stdio MCP server hub exposing build-time and browser tools offline. */
function McpVisual({ copy }: { copy: VisualCopy }) {
  const sampleTools = ["get_component", "generate_theme", "lint", "check_page", "operate_page"] as const
  return (
    <div aria-hidden="true" className="flex w-full flex-col items-center gap-sm">
      <div className={cn("flex w-full items-center justify-between gap-sm border border-border bg-background-surface px-md py-sm shadow-low", MINI_CARD_RADIUS)}>
        <span className="flex items-center gap-xs font-mono text-xs font-medium text-text-primary">
          <IconTerminal2 size={14} className="text-icon-secondary" />
          werewolf-ui mcp
        </span>
        <span className="font-mono text-xs text-text-tertiary">{copy.localLabel}</span>
      </div>
      <div className="flex flex-wrap justify-center gap-xs">
        {sampleTools.map((tool) => (
          <span
            key={tool}
            className={cn(
              "rounded-inner border px-sm py-2xs font-mono text-xs",
              tool === "operate_page"
                ? "border-border-blue bg-background-blue text-text-blue"
                : "border-border bg-background-page text-text-secondary",
            )}
          >
            {tool}
          </span>
        ))}
        <span className="rounded-inner border border-border bg-background-page px-sm py-2xs font-mono text-xs text-text-tertiary">
          +3
        </span>
      </div>
    </div>
  )
}

export function AgentBridgeDemo({ lang, copy }: { lang: Lang; copy: HomeCopy["agentBridge"] }) {
  const visuals = [
    <SnapshotVisual key="snapshot" copy={copy.visual} />,
    <SafetyVisual key="safety" copy={copy.visual} />,
    <McpVisual key="mcp" copy={copy.visual} />,
  ]

  return (
    <div data-slot="agent-bridge-section" className="flex flex-col gap-lg">
      <div className="grid gap-lg lg:grid-cols-3">
        {copy.pillars.map((pillar, index) => (
          <article
            key={pillar.title}
            data-slot="agent-bridge-card"
            className="flex min-w-0 flex-col gap-md rounded-container surface-panel p-sm"
          >
            <div className={cn("flex h-52 items-center justify-center border border-border bg-background-sunken p-sm", WELL_RADIUS)}>
              {visuals[index]}
            </div>
            <div className="flex flex-1 flex-col gap-xs px-sm pb-sm">
              <h3 className="text-md font-medium text-text-primary">{pillar.title}</h3>
              <p className="text-sm text-text-secondary">{pillar.text}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="flex flex-col gap-md rounded-container surface-panel p-lg lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-xs">
          <div className="flex flex-wrap items-center gap-xs">
            <span className="me-xs text-xs font-medium text-text-tertiary">{copy.tools.buildLabel}</span>
            {BUILD_TOOLS.map((tool) => (
              <code key={tool} className="code-inline">
                {tool}
              </code>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-xs">
            <span className="me-xs text-xs font-medium text-text-tertiary">{copy.tools.browserLabel}</span>
            {BROWSER_TOOLS.map((tool) => (
              <code key={tool} className="code-inline">
                {tool}
              </code>
            ))}
          </div>
        </div>

        <Button asChild variant="secondary" size="md" className="shrink-0 self-start lg:self-center">
          <Link href={localePath(lang, "/docs/mcp")}>
            {copy.tools.docsLink}
            <IconArrowRight size={16} aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  )
}
