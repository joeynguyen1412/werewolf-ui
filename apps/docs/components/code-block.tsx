"use client"

import * as React from "react"
import { IconCheck, IconCopy } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import { toastCopied, toastCopyFailed } from "@/lib/action-toasts"

/**
 * A code block with token-colored syntax highlighting and a copy button.
 *
 * Variants:
 * - title: header row with a filename and the copy button
 * - bare: code only, copy button floats top-right
 */

export function CodeBlock({
  code,
  lang,
  title,
  labels,
  className,
  copyVisible = true,
  "aria-label": ariaLabel,
}: {
  code: string
  lang?: string
  title?: string
  labels?: { copy: string; copied: string }
  className?: string
  /** False when the block sits in a cell that already carries the copy button on its own row. */
  copyVisible?: boolean
  "aria-label"?: string
}) {
  const l = labels ?? { copy: "Copy", copied: "Copied" }
  return <SingleBlock code={code} lang={lang} title={title} labels={l} className={className} copyVisible={copyVisible} aria-label={ariaLabel} />
}


function SingleBlock({
  code,
  lang,
  title,
  labels,
  className,
  copyVisible = true,
  "aria-label": ariaLabel,
}: {
  code: string
  lang?: string
  title?: string
  labels: { copy: string; copied: string }
  className?: string
  copyVisible?: boolean
  "aria-label"?: string
}) {
  return (
    <figure
      className={cn(
        "relative overflow-hidden rounded-container border border-border bg-background-sunken",
        title ? "pt-0" : "pt-lg",
        className,
      )}
    >
      {title ? (
        <figcaption className="flex items-center gap-sm border-b border-border px-lg py-sm">
          <span aria-hidden className="font-mono text-xs text-text-secondary">{title}</span>
          <CopyButton code={code} labels={labels} className="ms-auto" />
        </figcaption>
      ) : null}
      <CopyRow code={code} labels={labels} floating={!title && copyVisible} />
      <CodeText code={code} lang={lang} wrap={lang === "text"} aria-label={ariaLabel} className={cn(title && "pt-md")} />
    </figure>
  )
}

function CopyRow({ code, labels, floating }: { code: string; labels: { copy: string; copied: string }; floating: boolean }) {
  if (!floating) return null
  return (
    <div className="absolute end-sm top-sm">
      <CopyButton code={code} labels={labels} />
    </div>
  )
}

function CodeText({
  code,
  lang,
  wrap = false,
  className,
  "aria-label": ariaLabel,
}: {
  code: string
  lang?: string
  wrap?: boolean
  className?: string
  "aria-label"?: string
}) {
  return (
    <pre
      aria-label={ariaLabel}
      className={cn(
        "px-lg pb-lg font-mono text-sm text-text-primary",
        wrap
          ? "min-w-0 max-w-full overflow-x-hidden pt-(--size-element-sm) whitespace-pre-wrap break-words"
          : "overflow-x-auto pt-lg",
        className,
      )}
    >
      <code className={wrap ? "break-words whitespace-pre-wrap" : undefined}>{highlight(code, lang)}</code>
    </pre>
  )
}

export function CopyButton({ code, labels, className }: { code: string; labels?: { copy: string; copied: string }; className?: string }) {
  const [copied, setCopied] = React.useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      toastCopyFailed()
      return
    }
    toastCopied("codeCopied")
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <Button type="button" variant="secondary" size="sm" onClick={copy} className={cn("transition-control duration-fast", className)}>
      {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
      {copied ? labels?.copied ?? "Copied" : labels?.copy ?? "Copy"}
    </Button>
  )
}

/**
 * Token-level syntax coloring. Colors come only from text tokens, so both themes stay legible.
 * The grammar is small and lossless: unknown text renders plain, nothing is dropped.
 */

type Rule = { re: RegExp; tone?: string }

const KEYWORDS =
  /\b(?:import|from|export|default|const|let|var|function|return|if|else|for|while|new|type|interface|as|await|async|extends|typeof|true|false|null|undefined|void)\b/
const QUOTED = /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/
const STRING = /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/
const COMMENT = /\/\/[^\n]*|\/\*[\s\S]*?\*\//

const GRAMMARS: Record<string, Rule[]> = {
  tsx: [
    { re: COMMENT, tone: "italic text-text-tertiary" },
    { re: STRING, tone: "text-text-green" },
    { re: /<\/?[A-Z][\w.]*|<\/?[a-z][\w-]*(?=[\s/>])/, tone: "text-text-blue" },
    { re: KEYWORDS, tone: "text-text-purple" },
    { re: /\b[a-zA-Z_]\w*(?==)/, tone: "text-text-yellow" },
    { re: /\b\d[\d._]*\b/, tone: "text-text-orange" },
    { re: /\b[a-zA-Z_]\w*(?=\()/, tone: "text-text-teal" },
  ],
  // An Angular component holds its markup in a template literal, which is read like the rest and not as one string.
  angular: [
    { re: COMMENT, tone: "italic text-text-tertiary" },
    { re: QUOTED, tone: "text-text-green" },
    { re: /<\/?[A-Z][\w.]*|<\/?[a-z][\w-]*(?=[\s/>])/, tone: "text-text-blue" },
    { re: /@[A-Za-z]+|\bclass(?= [A-Z])|\breadonly(?= \w+ = )/, tone: "text-text-purple" },
    { re: KEYWORDS, tone: "text-text-purple" },
    { re: /[[(]+[\w.:-]+[\])]+(?==)|\b[a-zA-Z_][\w-]*(?==)/, tone: "text-text-yellow" },
    { re: /\b\d[\d._]*\b/, tone: "text-text-orange" },
    { re: /\b[a-zA-Z_]\w*(?=\()/, tone: "text-text-teal" },
  ],
  json: [
    { re: STRING, tone: "text-text-green" },
    { re: /\b\d[\d._eE+-]*\b/, tone: "text-text-orange" },
    { re: /\b(?:true|false|null)\b/, tone: "text-text-purple" },
  ],
  css: [
    { re: /\/\*[\s\S]*?\*\//, tone: "italic text-text-tertiary" },
    { re: STRING, tone: "text-text-green" },
    { re: /@[\w-]+/, tone: "text-text-purple" },
    { re: /[-\w]+(?=\s*:)/, tone: "text-text-yellow" },
    { re: /--[\w-]+/, tone: "text-text-teal" },
    { re: /\b\d[\d.]*(?:px|rem|em|%|s|ms)?\b/, tone: "text-text-orange" },
  ],
  bash: [
    { re: STRING, tone: "text-text-green" },
    { re: /(?<=\s)--?[\w-]+/, tone: "text-text-yellow" },
    { re: /(?<=^|\s)npx(?=\s)/, tone: "text-text-accent" },
    { re: /\b\d[\d._]*\b/, tone: "text-text-orange" },
  ],
}

const LANG_ALIASES: Record<string, string> = { jsx: "tsx", vue: "tsx", svelte: "tsx", ts: "tsx", js: "tsx", mjs: "tsx", sh: "bash", shell: "bash", zsh: "bash" }

const grammarFor = (lang?: string): Rule[] | undefined => GRAMMARS[(lang && LANG_ALIASES[lang]) || (lang ?? "")]

function highlight(code: string, lang?: string): React.ReactNode {
  const rules = grammarFor(lang)
  if (!rules) return code
  const master = new RegExp(rules.map((r, i) => `(?<g${i}>${r.re.source})`).join("|"), "gm")
  const nodes: React.ReactNode[] = []
  let last = 0
  let key = 0
  for (const match of code.matchAll(master)) {
    const groups = match.groups ?? {}
    const index = match.index ?? 0
    if (index > last) nodes.push(code.slice(last, index))
    const ruleIndex = rules.findIndex((_, i) => groups[`g${i}`] !== undefined)
    const tone = rules[ruleIndex]?.tone
    nodes.push(
      tone ? (
        <span key={key++} className={tone}>
          {match[0]}
        </span>
      ) : (
        match[0]
      ),
    )
    last = index + match[0].length
  }
  if (last < code.length) nodes.push(code.slice(last))
  return nodes
}
