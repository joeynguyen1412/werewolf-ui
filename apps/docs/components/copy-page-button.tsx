"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { IconCheck, IconCopy } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import { markdownPath, parsePathname } from "@/lib/i18n"
import { toastCopied, toastCopyFailed } from "@/lib/action-toasts"

/**
 * Copies the Markdown of the page being viewed, in its language, so the reader can paste it into their agent. The text
 * is the page's own .md file, fetched on press, so the page itself carries no copy of it.
 */
export function CopyPageButton({
  label,
  copiedLabel,
  size = "sm",
  className,
}: {
  label: string
  copiedLabel: string
  /** md beside the md buttons of a detail card's bar. */
  size?: "sm" | "md"
  className?: string
}) {
  const { lang, path } = parsePathname(usePathname() ?? "/")
  const [copied, setCopied] = React.useState(false)

  const copy = async () => {
    const markdown = fetch(markdownPath(path, lang)).then((r) => {
      if (!r.ok) throw new Error(`${r.status}`)
      return r.text()
    })
    // Safari only allows the write inside the press, so the clipboard takes the pending text instead of waiting for it.
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
      await navigator.clipboard.write([
        new ClipboardItem({ "text/plain": markdown.then((t) => new Blob([t], { type: "text/plain" })) }),
      ])
    } else {
      await navigator.clipboard.writeText(await markdown)
    }
    toastCopied("pageCopied")
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Button
      type="button"
      variant="secondary"
      size={size}
      onClick={() => void copy().catch(toastCopyFailed)}
      className={className}
    >
      {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
      {copied ? copiedLabel : label}
    </Button>
  )
}
