import * as React from "react"
import { IconCheck } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Checkbox } from "@/registry/werewolf/ui/checkbox"
import { Switch } from "@/registry/werewolf/ui/switch"
import { INIT_COMMAND, type HomeCopy, type InsideId } from "@/lib/docs/home"
import type { Lang } from "@/lib/i18n"
import { DocsLangDemo } from "./docs-lang-demo"
import { Reveal } from "./reveal"
import { TokensModeDemo } from "./tokens-mode-demo"

const MCP_COMMAND = "npx werewolf-ui mcp"

const WIDE_CELL: Partial<Record<InsideId, string>> = {
  tokens: "md:col-span-2",
  docs: "md:col-span-3",
}

const MONO_BLOCK = "rounded-element bg-background-page p-md font-mono text-sm text-text-primary"

function ComponentsDemo({ copy }: { copy: HomeCopy["inside"] }) {
  return (
    <div className="flex flex-wrap items-center gap-md">
      <Button variant="secondary" size="sm">
        {copy.demo.button}
      </Button>
      <Switch size="sm" label={copy.demo.switch} defaultChecked />
      <Checkbox defaultChecked aria-label={copy.demo.checkbox} />
      <Badge variant="success">MIT</Badge>
    </div>
  )
}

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

export function InsideBento({ lang, copy }: { lang: Lang; copy: HomeCopy["inside"] }) {
  const demos: Record<InsideId, React.ReactNode> = {
    tokens: <TokensModeDemo copy={copy} />,
    components: <ComponentsDemo copy={copy} />,
    cli: <CliDemo copy={copy} />,
    rules: <RulesDemo copy={copy} />,
    mcp: <McpDemo copy={copy} />,
    docs: <DocsLangDemo lang={lang} copy={copy} />,
  }
  return (
    <ul className="grid gap-lg md:grid-cols-3">
      {copy.cards.map((card) => (
        <li
          key={card.id}
          data-spotlight=""
          data-track-spotlight=""
          data-cell={card.id}
          className={cn(
            // Each feature is its own framed cell. Inside it the demos are plain fills, never a second framed box.
            "relative flex min-w-0 flex-col gap-md overflow-clip rounded-container border border-border bg-background-surface p-lg",
            WIDE_CELL[card.id],
          )}
        >
          {/* Title and demo only: the demo shows what the line said. The line stays in the Markdown version. */}
          <h3 className="relative text-md font-medium text-text-primary">{card.title}</h3>
          <div className="relative">{demos[card.id]}</div>
        </li>
      ))}
    </ul>
  )
}
