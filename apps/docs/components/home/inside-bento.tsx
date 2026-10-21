"use client"

import * as React from "react"
import { IconCheck } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/ui/badge"
import { Button } from "@/registry/werewolf/ui/button"
import { Checkbox } from "@/registry/werewolf/ui/checkbox"
import { Switch } from "@/registry/werewolf/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"
import { Inline } from "@/components/doc-view"
import { INIT_COMMAND, type HomeCopy, type InsideId } from "@/lib/docs/home"
import type { Lang } from "@/lib/i18n"
import { Reveal } from "./reveal"

const SPAN: Partial<Record<InsideId, string>> = {
  tokens: "md:col-span-2",
  docs: "md:col-span-3",
}

const mono = "rounded-element bg-background-page p-md font-mono text-sm text-text-primary"

type DocsLang = "en" | "vi"

function TokensDemo() {
  const rows = [
    { name: "color-accent", swatch: "bg-accent" },
    {
      name: "color-background-raised",
      swatch: "bg-background-raised border border-border",
    },
    { name: "color-success", swatch: "bg-success" },
  ]
  return (
    <ul className="flex flex-col gap-sm">
      {rows.map((row) => (
        <li key={row.name} className="flex items-center gap-sm font-mono text-sm text-text-secondary">
          <span aria-hidden className={cn("size-6 rounded-inner", row.swatch)} />
          {row.name}
        </li>
      ))}
    </ul>
  )
}

function ComponentsDemo({ copy }: { copy: HomeCopy["inside"] }) {
  return (
    <div className="flex flex-wrap items-center gap-md">
      <Button variant="secondary" size="sm">
        {copy.cards[1].title}
      </Button>
      <Switch size="sm" label={copy.cards[0].title} defaultChecked />
      <Checkbox defaultChecked aria-label={copy.cards[2].title} />
      <Badge variant="success">MIT</Badge>
    </div>
  )
}

function CliDemo({ copy }: { copy: HomeCopy["inside"] }) {
  return (
    <div className="flex flex-col gap-md">
      <Reveal className={mono}>$ {INIT_COMMAND}</Reveal>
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
    <ul className={cn(mono, "flex flex-col gap-xs")}>
      {copy.rules.map((rule) => (
        <li key={rule}>- {rule}</li>
      ))}
    </ul>
  )
}

function McpDemo({ copy }: { copy: HomeCopy["inside"] }) {
  return (
    <div className={cn(mono, "flex flex-col gap-xs")}>
      <span>→ {copy.mcp.call}</span>
      <span className="text-text-secondary">← {copy.mcp.reply}</span>
    </div>
  )
}

function DocsDemo({ copy }: { copy: HomeCopy["inside"] }) {
  const [lang, setLang] = React.useState<DocsLang>("en")
  const selectLang = (value: string) => {
    if (value) setLang(value as DocsLang)
  }
  return (
    <div className="flex flex-wrap items-center gap-md">
      <ToggleGroup type="single" size="sm" value={lang} onValueChange={selectLang} aria-label={copy.cards[5].title}>
        <ToggleGroupItem value="en" lang="en">
          EN
        </ToggleGroupItem>
        <ToggleGroupItem value="vi" lang="vi">
          VI
        </ToggleGroupItem>
      </ToggleGroup>
      <p lang={lang} aria-live="polite" className="text-md text-text-primary">
        {copy.docsSample[lang]}
      </p>
    </div>
  )
}

export function InsideBento({
  lang,
  copy,
  tokenNames,
}: {
  lang: Lang
  copy: HomeCopy["inside"]
  tokenNames: ReadonlySet<string>
}) {
  const demos: Record<InsideId, React.ReactNode> = {
    tokens: <TokensDemo />,
    components: <ComponentsDemo copy={copy} />,
    cli: <CliDemo copy={copy} />,
    rules: <RulesDemo copy={copy} />,
    mcp: <McpDemo copy={copy} />,
    docs: <DocsDemo copy={copy} />,
  }
  return (
    <ul className="grid gap-lg md:grid-cols-3">
      {copy.cards.map((card) => (
        <li
          key={card.id}
          data-spotlight=""
          data-track-spotlight=""
          className={cn(
            "relative flex flex-col gap-md overflow-clip rounded-container border border-border bg-background-surface p-lg",
            SPAN[card.id],
          )}
        >
          <div className="relative flex flex-col gap-xs">
            <h3 className="text-md font-medium text-text-primary">{card.title}</h3>
            <p className="text-sm text-text-secondary">
              <Inline text={card.text} lang={lang} tokenNames={tokenNames} />
            </p>
          </div>
          <div className="relative mt-auto">{demos[card.id]}</div>
        </li>
      ))}
    </ul>
  )
}
