"use client"

import * as React from "react"
import { IconCheck, IconCopy } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import { Logo } from "@/registry/werewolf/ui/logo"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"
import { AGENTS, promptFor, type AgentId, type HomeCopy } from "@/lib/docs/home"
import { toastCopied, toastCopyFailed } from "@/lib/action-toasts"

type CopyStatus = "idle" | "copied" | "failed"

export function CopyPrompt({ copy }: { copy: HomeCopy["prompt"] }) {
  const [agent, setAgent] = React.useState<AgentId>("cursor")
  const [status, setStatus] = React.useState<CopyStatus>("idle")
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const frame = React.useRef<number>(undefined)
  const promptRef = React.useRef<HTMLElement>(null)
  const leadId = React.useId()
  React.useEffect(
    () => () => {
      clearTimeout(timer.current)
      if (frame.current !== undefined) cancelAnimationFrame(frame.current)
    },
    [],
  )
  const text = promptFor(agent)

  const write = async () => {
    clearTimeout(timer.current)
    if (frame.current !== undefined) cancelAnimationFrame(frame.current)
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      if (promptRef.current) window.getSelection()?.selectAllChildren(promptRef.current)
      setStatus("failed")
      toastCopyFailed()
      return
    }
    toastCopied("promptCopied")
    setStatus("idle")
    frame.current = requestAnimationFrame(() => {
      setStatus("copied")
      timer.current = setTimeout(() => setStatus("idle"), 2000)
    })
  }

  const copied = status === "copied"

  return (
    <div
      data-slot="copy-prompt"
      className="relative flex w-full flex-col gap-md rounded-container border border-border bg-background-surface p-lg text-start shadow-med"
    >
      <p id={leadId} className="text-sm text-text-secondary">
        {copy.agentsLabel}
      </p>
      <ToggleGroup
        type="single"
        size="sm"
        value={agent}
        onValueChange={(value: string) => value && setAgent(value as AgentId)}
        aria-labelledby={leadId}
        className="flex-wrap"
      >
        {AGENTS.map((item) => (
          <ToggleGroupItem key={item.id} value={item.id}>
            {item.id === "other" ? null : <Logo name={item.id} size="sm" />}
            {item.id === "other" ? copy.other : item.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <pre className="overflow-x-auto whitespace-pre-wrap rounded-item bg-background-page p-md font-mono text-sm text-text-primary">
        <code ref={promptRef} data-slot="prompt-text">
          {text}
        </code>
      </pre>
      <div className="flex justify-end">
        <Button variant="secondary" size="md" className="min-w-36" onClick={() => void write()}>
          {copied ? <IconCheck size={16} aria-hidden /> : <IconCopy size={16} aria-hidden />}
          {copied ? copy.copied : copy.copy}
        </Button>
      </div>
      <span role="status" className={cn(status === "failed" ? "text-sm text-text-secondary" : "sr-only")}>
        {copied ? copy.copied : status === "failed" ? copy.copyFailed : ""}
      </span>
    </div>
  )
}
