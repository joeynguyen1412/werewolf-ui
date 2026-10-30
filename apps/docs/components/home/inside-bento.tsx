import * as React from "react"
import { IconCheck } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { INIT_COMMAND, type HomeCopy, type InsideId } from "@/lib/docs/home"
import { Reveal } from "./reveal"
import { TokensModeDemo } from "./tokens-mode-demo"

const MCP_COMMAND = "npx werewolf-ui mcp"

const MONO_BLOCK = "rounded-item bg-background-page p-md font-mono text-sm text-text-primary"

function CliDemo({ copy }: { copy: HomeCopy["inside"] }) {
  return (
    <div className="flex flex-col gap-md">
      <Reveal className={MONO_BLOCK}>
        <span aria-hidden>$ </span>
        {INIT_COMMAND}
      </Reveal>
      <ul className="flex flex-col gap-xs text-sm text-text-secondary">
        {copy.cli.done.map((line, index) => (
          <li key={line}>
            <Reveal step={index + 1} className="flex items-center gap-xs">
              <IconCheck size={16} aria-hidden className="text-icon-secondary" />
              {line}
            </Reveal>
          </li>
        ))}
      </ul>
    </div>
  )
}

function RulesDemo({ copy }: { copy: HomeCopy["inside"] }) {
  return (
    <ul className={cn(MONO_BLOCK, "flex flex-col gap-xs")}>
      {copy.rules.map((rule) => (
        <li key={rule}>
          <span aria-hidden>- </span>
          {rule}
        </li>
      ))}
    </ul>
  )
}

function McpDemo({ copy }: { copy: HomeCopy["inside"] }) {
  return (
    <div className={cn(MONO_BLOCK, "flex flex-col gap-xs")}>
      <span>
        <span aria-hidden>$ </span>
        {MCP_COMMAND}
      </span>
      <span>
        <span aria-hidden>→ </span>
        {copy.mcp.call}
      </span>
      <span className="text-text-secondary">
        <span aria-hidden>← </span>
        {copy.mcp.reply}
      </span>
    </div>
  )
}

/** The four parts of the free core, two by two: tokens, the CLI, agent rules and the MCP server. */
export function InsideBento({ copy }: { copy: HomeCopy["inside"] }) {
  const demos: Record<InsideId, React.ReactNode> = {
    tokens: <TokensModeDemo copy={copy} />,
    cli: <CliDemo copy={copy} />,
    rules: <RulesDemo copy={copy} />,
    mcp: <McpDemo copy={copy} />,
  }
  return (
    <ul className="grid gap-lg md:grid-cols-2">
      {copy.cards.map((card) => (
        <li
          key={card.id}
          data-spotlight=""
          data-track-spotlight=""
          data-pro-motion="lift"
          data-cell={card.id}
          className={cn(
            // Each feature is its own framed cell. Inside it the demos are plain fills, never a second framed box.
            "group/cell relative flex min-w-0 flex-col gap-md overflow-clip rounded-container border border-border bg-background-surface p-lg",
            // The spotlight shows only while the pointer is over the cell (Joey, 2026-10-29).
            "after:opacity-0 after:transition-opacity after:duration-200 hover:after:opacity-100 motion-reduce:after:transition-none",
          )}
        >
          {/* Title and demo only: the demo shows what the line said. The line stays in the Markdown version. */}
          <h3 className="relative self-start text-md font-medium text-text-primary">{card.title}</h3>
          <div className="relative">{demos[card.id]}</div>
        </li>
      ))}
    </ul>
  )
}
