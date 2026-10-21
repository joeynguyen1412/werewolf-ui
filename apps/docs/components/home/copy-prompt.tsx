"use client"

import * as React from "react"
import { IconCheck, IconCopy } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"
import { AGENTS, promptFor, type AgentId, type HomeCopy } from "@/lib/docs/home"

export function CopyPrompt({ copy }: { copy: HomeCopy["prompt"] }) {
  const [agent, setAgent] = React.useState<AgentId>("cursor")
  const [copied, setCopied] = React.useState(false)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const text = promptFor(agent)

  const write = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div
      data-slot="copy-prompt"
      data-beam=""
      className="relative flex w-full max-w-2xl flex-col gap-md rounded-container border border-border bg-background-surface p-lg text-start shadow-med"
    >
      <p className="text-sm text-text-secondary">{copy.lead}</p>
      <ToggleGroup
        type="single"
        size="sm"
        value={agent}
        onValueChange={(value: string) => value && setAgent(value as AgentId)}
        aria-label={copy.agentsLabel}
        className="flex-wrap"
      >
        {AGENTS.map((item) => (
          <ToggleGroupItem key={item.id} value={item.id}>
            {item.id === "other" ? copy.other : item.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <pre className="overflow-x-auto whitespace-pre-wrap rounded-element bg-background-page p-md font-mono text-sm text-text-primary">
        <code data-slot="prompt-text">{text}</code>
      </pre>
      <div className="flex justify-end">
        <Button variant="secondary" size="md" onClick={() => void write().catch(() => {})}>
          {copied ? <IconCheck size={16} aria-hidden /> : <IconCopy size={16} aria-hidden />}
          {copied ? copy.copied : copy.copy}
        </Button>
      </div>
      <span role="status" className="sr-only">
        {copied ? copy.copied : ""}
      </span>
    </div>
  )
}
