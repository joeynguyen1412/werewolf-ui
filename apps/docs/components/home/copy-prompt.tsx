"use client"

import * as React from "react"
import Link from "next/link"
import { IconArrowRight, IconCheck, IconCopy } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import { Logo } from "@/registry/werewolf/ui/logo"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/werewolf/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/ui/toggle-group"
import { AGENTS, promptFor, type AgentId, type HomeCopy } from "@/lib/docs/home"
import { recordEvent } from "@/lib/analytics-client"
import { toastCopied, toastCopyFailed } from "@/lib/action-toasts"
import { localePath, type Lang } from "@/lib/i18n"

type CopyStatus = "idle" | "copied" | "failed"

const CARD =
  "relative flex w-full flex-col gap-md rounded-container surface-panel p-lg text-start"

export function CopyPrompt({
  copy,
  migrate,
  action,
}: {
  copy: HomeCopy["prompt"]
  migrate?: { lang: Lang; copy: HomeCopy["migrate"] }
  /** Shown to the right of the copy button. */
  action?: React.ReactNode
}) {
  const [agent, setAgent] = React.useState<AgentId>("claude")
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
    recordEvent("prompt_copied", { agent })
    setStatus("idle")
    frame.current = requestAnimationFrame(() => {
      setStatus("copied")
      timer.current = setTimeout(() => setStatus("idle"), 2000)
    })
  }

  const copied = status === "copied"

  const picker = (
    <>
      <p id={leadId} className={cn("text-sm text-text-secondary", migrate && "sr-only")}>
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
      <div className="flex flex-wrap items-center justify-end gap-sm">
        <Button variant="secondary" size="md" className="min-w-36" onClick={() => void write()}>
          {copied ? <IconCheck size={16} aria-hidden /> : <IconCopy size={16} aria-hidden />}
          {copied ? copy.copied : copy.copy}
        </Button>
        {action}
      </div>
      <span role="status" className={cn(status === "failed" ? "text-sm text-text-secondary" : "sr-only")}>
        {copied ? copy.copied : status === "failed" ? copy.copyFailed : ""}
      </span>
    </>
  )

  if (!migrate)
    return (
      <div data-slot="copy-prompt" className={CARD}>
        {picker}
      </div>
    )

  return (
    <Tabs data-slot="copy-prompt" defaultValue="new" className={cn(CARD, "gap-sm")}>
      <TabsList variant="segmented" size="sm" aria-label={migrate.copy.label}>
        <TabsTrigger value="new">{migrate.copy.newApp}</TabsTrigger>
        <TabsTrigger value="existing">{migrate.copy.existingApp}</TabsTrigger>
      </TabsList>
      <TabsContent value="new" className="flex flex-col gap-md">
        {picker}
      </TabsContent>
      <TabsContent value="existing" data-slot="migrate-panel" className="flex flex-col gap-md text-sm text-text-secondary">
        <p>{migrate.copy.text}</p>
        <ul className="flex list-disc flex-col gap-xs ps-lg">
          {migrate.copy.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <div className="flex justify-end">
          <Button asChild variant="secondary" size="md">
            <Link href={localePath(migrate.lang, "/docs/migration")}>
              {migrate.copy.cta}
              <IconArrowRight size={16} aria-hidden />
            </Link>
          </Button>
        </div>
      </TabsContent>
    </Tabs>
  )
}
