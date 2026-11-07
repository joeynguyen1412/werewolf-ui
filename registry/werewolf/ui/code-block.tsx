"use client"

import * as React from "react"
import { IconAlertCircle, IconCheck, IconCopy, IconWrapText } from "@/registry/werewolf/lib/icons"
import { cva } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"

export type CodeBlockLabels = {
  /** The name of the copy button. Default "Copy code". */
  copy?: string
  /** The name of the copy button for two seconds after a copy, and the words announced. Default "Copied". */
  copied?: string
  /** The name of the copy button for two seconds after a copy fails, and the words announced. Default "Couldn't copy". */
  copyFailed?: string
  /** The name of the wrap toggle. Default "Wrap lines". */
  wrap?: string
  /** Read after a highlighted line. Default "(highlighted)". */
  highlighted?: string
  /** Names the scroll region when there is no file name or language. Default "Code". */
  region?: string
}

/** One piece of a highlighted line: its text and the classes that color it. */
export type CodeBlockToken = { text: string; className?: string }

/**
 * Turns the code into colored lines: one array of tokens per line. Pass your own to plug in another highlighter; the
 * lines must join back into the same text, so copy and line numbers stay right.
 */
export type CodeBlockHighlighter = (code: string, language?: string) => CodeBlockToken[][]

// Token bindings mirror components/code-block.spec.json. A sunken (default), surface or plain panel of monospace code,
// with an optional header (file name, language, wrap and copy buttons), line numbers and highlighted lines. Long lines
// scroll sideways, or wrap; the scroller is focusable so the keyboard can scroll it.
const codeBlockCva = cva("relative flex w-full min-w-0 flex-col overflow-hidden font-mono text-text-primary", {
  variants: {
    variant: {
      default: "rounded-container border border-border bg-background-sunken",
      surface: "rounded-container border border-border bg-background-surface",
      plain: "bg-transparent",
    },
    // Code text, line height and padding. Code reads one step smaller than body text (DESIGN.md 10).
    size: {
      sm: "text-xs leading-(--line-height-xs)",
      md: "text-sm leading-(--line-height-sm)",
      lg: "text-md leading-(--line-height-md)",
    },
  },
  defaultVariants: { variant: "default", size: "md" },
})

export const codeBlockVariants = (...args: Parameters<typeof codeBlockCva>) => cn(codeBlockCva(...args))

const headerCva = cva("flex min-w-0 items-center gap-sm border-b border-border font-sans", {
  variants: {
    size: { sm: "py-xs ps-md pe-xs", md: "py-xs ps-lg pe-xs", lg: "py-sm ps-xl pe-sm" },
  },
  defaultVariants: { size: "md" },
})
export const codeBlockFilenameClassName = "min-w-0 truncate font-mono text-xs font-medium text-text-primary"
export const codeBlockLanguageClassName = "shrink-0 text-xs text-text-secondary"
export const codeBlockActionsClassName = "ms-auto flex shrink-0 items-center gap-2xs"
// Without a header the buttons float over the top end corner of the code. The scroller's end padding keeps the code
// clear of them.
export const codeBlockFloatingActionsClassName = "absolute end-xs top-xs z-sticky flex items-center gap-2xs"
const floatingClearCva = cva("", {
  variants: {
    buttons: { 1: "pe-3xl", 2: "pe-4xl" },
  },
})
// The scroller: focusable while it can scroll, so the keyboard reaches long lines.
export const codeBlockContentClassName =
  "m-0 min-w-0 overflow-x-auto outline-hidden focus-visible:focus-ring rounded-inner data-[wrap=true]:overflow-x-hidden"
const contentPaddingCva = cva("", {
  variants: { size: { sm: "py-sm", md: "py-md", lg: "py-lg" } },
  defaultVariants: { size: "md" },
})
// Lines are as wide as the longest one, so a highlighted line's fill reaches the end of the scroll.
export const codeBlockCodeClassName = "block w-max min-w-full"
const lineCva = cva("flex border-s-2 border-transparent transition-[background-color] duration-fast ease-standard data-highlighted:border-border-info data-highlighted:bg-background-info", {
  variants: { size: { sm: "px-md gap-md", md: "px-lg gap-lg", lg: "px-xl gap-lg" } },
  defaultVariants: { size: "md" },
})
export const codeBlockLineNumberClassName =
  "shrink-0 text-end tabular-nums text-text-secondary select-none in-data-highlighted:text-text-info"
export const codeBlockLineTextClassName = "min-h-lh min-w-0 flex-1 whitespace-pre in-data-[wrap=true]:whitespace-pre-wrap in-data-[wrap=true]:break-all"
export const codeBlockStatusClassName = "sr-only"

const DEFAULT_LABELS: Required<CodeBlockLabels> = {
  copy: "Copy code",
  copied: "Copied",
  copyFailed: "Couldn't copy",
  wrap: "Wrap lines",
  highlighted: "(highlighted)",
  region: "Code",
}

// The built-in highlighter: a small, lossless grammar per language. Colors come only from text tokens, solved for
// contrast in both themes. Unknown languages render plain text.
type Rule = { re: RegExp; className: string }
const COMMENT_TONE = "italic text-text-secondary"
// Quotes as escapes (\x22, \x27, \x60) keep this line out of the class scanner, which reads quoted strings.
const STRING = /\x22(?:[^\x22\\\n]|\\.)*\x22|\x27(?:[^\x27\\\n]|\\.)*\x27|\x60(?:[^\x60\\]|\\.)*\x60/
const JS_KEYWORDS =
  /\b(?:import|from|export|default|const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|type|interface|enum|as|await|async|yield|typeof|instanceof|in|of|try|catch|finally|throw|true|false|null|undefined|void|this)\b/
const JS: Rule[] = [
  { re: /\/\/[^\n]*|\/\*[\s\S]*?\*\//, className: COMMENT_TONE },
  { re: STRING, className: "text-text-green" },
  { re: /<\/?[A-Z][\w.]*|<\/?[a-z][\w-]*(?=[\s/>])/, className: "text-text-blue" },
  { re: JS_KEYWORDS, className: "text-text-purple" },
  { re: /\b[a-zA-Z_$][\w$]*(?==)/, className: "text-text-orange" },
  { re: /\b\d[\d._]*\b/, className: "text-text-orange" },
  { re: /\b[a-zA-Z_$][\w$]*(?=\()/, className: "text-text-teal" },
]
const GRAMMARS: Record<string, Rule[]> = {
  tsx: JS,
  json: [
    { re: /\x22(?:[^\x22\\\n]|\\.)*\x22(?=\s*:)/, className: "text-text-blue" },
    { re: STRING, className: "text-text-green" },
    { re: /-?\b\d[\d.eE+-]*\b/, className: "text-text-orange" },
    { re: /\b(?:true|false|null)\b/, className: "text-text-purple" },
  ],
  css: [
    { re: /\/\*[\s\S]*?\*\//, className: COMMENT_TONE },
    { re: STRING, className: "text-text-green" },
    { re: /@[\w-]+/, className: "text-text-purple" },
    { re: /--[\w-]+/, className: "text-text-teal" },
    { re: /[a-z-]+(?=\s*:[^:])/, className: "text-text-blue" },
    { re: /-?\b\d[\d.]*(?:px|rem|em|%|s|ms|deg|vh|vw)?\b/, className: "text-text-orange" },
  ],
  html: [
    { re: /<!--[\s\S]*?-->/, className: COMMENT_TONE },
    { re: STRING, className: "text-text-green" },
    { re: /<\/?[\w-]+|\/?>/, className: "text-text-blue" },
    { re: /\b[\w-]+(?==)/, className: "text-text-orange" },
  ],
  bash: [
    { re: /(?<=^|\s)#[^\n]*/, className: COMMENT_TONE },
    { re: STRING, className: "text-text-green" },
    { re: /(?<=\s)--?[\w-]+/, className: "text-text-orange" },
    { re: /\$\{?\w+\}?/, className: "text-text-teal" },
    { re: /(?<=^|[|;&]\s*)(?:npx|npm|pnpm|yarn|bun|git|cd|export|echo)\b/m, className: "text-text-purple" },
  ],
}
const LANGUAGE_ALIASES: Record<string, string> = {
  ts: "tsx",
  typescript: "tsx",
  jsx: "tsx",
  js: "tsx",
  javascript: "tsx",
  mjs: "tsx",
  cjs: "tsx",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  xml: "html",
  svg: "html",
  jsonc: "json",
  scss: "css",
}

const splitLines = (tokens: CodeBlockToken[]): CodeBlockToken[][] => {
  const lines: CodeBlockToken[][] = [[]]
  for (const token of tokens) {
    const parts = token.text.split("\n")
    parts.forEach((text, index) => {
      if (index > 0) lines.push([])
      if (text) lines[lines.length - 1].push({ text, className: token.className })
    })
  }
  return lines
}

/** The built-in highlighter: TS/JS/JSX, JSON, CSS, HTML and shell. Any other language renders as plain text. */
export const highlightCode: CodeBlockHighlighter = (code, language) => {
  const key = (language ?? "").toLowerCase()
  const rules = GRAMMARS[LANGUAGE_ALIASES[key] ?? key]
  if (!rules) return splitLines([{ text: code }])
  const master = new RegExp(rules.map((rule, i) => `(?<g${i}>${rule.re.source})`).join("|"), "gm")
  const tokens: CodeBlockToken[] = []
  let last = 0
  for (const match of code.matchAll(master)) {
    const index = match.index ?? 0
    if (match[0] === "") continue
    if (index > last) tokens.push({ text: code.slice(last, index) })
    const rule = rules.find((_, i) => match.groups?.[`g${i}`] !== undefined)
    tokens.push({ text: match[0], className: rule?.className })
    last = index + match[0].length
  }
  if (last < code.length) tokens.push({ text: code.slice(last) })
  return splitLines(tokens)
}

/** Plain lines, for highlight={false}. */
const plainLines: CodeBlockHighlighter = (code) => splitLines([{ text: code }])

type Size = "sm" | "md" | "lg"

export type CodeBlockProps = Omit<React.ComponentPropsWithoutRef<"figure">, "children" | "onCopy"> & {
  /** The code, as plain text. It is what the copy button copies. */
  code: string
  /** The language, such as tsx, json, css, html or bash. Shown in the header and picks the built-in highlighter. */
  language?: string
  /** A file name shown at the start of the header, such as app/page.tsx. It also names the code for screen readers. */
  filename?: string
  /** Shows the language name in the header. Default true. */
  showLanguage?: boolean
  variant?: "default" | "surface" | "plain"
  size?: Size
  /** Numbers each line in a column screen readers skip. */
  showLineNumbers?: boolean
  /** The number of the first line, for an excerpt. Default 1. */
  startLine?: number
  /** Line numbers to mark, counted with startLine, such as [3, 4]. */
  highlightLines?: readonly number[]
  /** Long lines wrap instead of scrolling sideways (controlled). */
  wrap?: boolean
  defaultWrap?: boolean
  onWrapChange?: (wrap: boolean) => void
  /** Shows a toggle that wraps long lines. */
  showWrapButton?: boolean
  /** Shows the copy button. Default true. */
  showCopyButton?: boolean
  /** Called after the code is copied. */
  onCopy?: (code: string) => void
  /**
   * Colors the code. true (default) uses the built-in highlighter, false shows plain text, a function plugs in another
   * highlighter (see CodeBlockHighlighter).
   */
  highlight?: boolean | CodeBlockHighlighter
  /** The tallest the code area grows before it scrolls, as a CSS length, such as 320px or 20lh. */
  maxHeight?: string
  labels?: CodeBlockLabels
}

function CodeBlock({
  code,
  language,
  filename,
  showLanguage = true,
  variant = "default",
  size = "md",
  showLineNumbers = false,
  startLine = 1,
  highlightLines,
  wrap: wrapProp,
  defaultWrap = false,
  onWrapChange,
  showWrapButton = false,
  showCopyButton = true,
  onCopy,
  highlight = true,
  maxHeight,
  labels,
  className,
  style,
  ...props
}: CodeBlockProps) {
  const words = { ...DEFAULT_LABELS, ...labels }
  const [uncontrolledWrap, setUncontrolledWrap] = React.useState(defaultWrap)
  const wrap = wrapProp ?? uncontrolledWrap
  // "copied" or "failed" for two seconds after a copy.
  const [copyState, setCopyState] = React.useState<"idle" | "copied" | "failed">("idle")
  const copied = copyState === "copied"
  const failed = copyState === "failed"
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const captionId = React.useId()
  React.useEffect(() => () => clearTimeout(timer.current), [])

  // A trailing newline is not a line of its own.
  const text = code.endsWith("\n") ? code.slice(0, -1) : code
  const highlighter = typeof highlight === "function" ? highlight : highlight ? highlightCode : plainLines
  const lines = React.useMemo(() => highlighter(text, language), [highlighter, text, language])
  const marked = React.useMemo(() => new Set(highlightLines), [highlightLines])
  const lastNumber = startLine + lines.length - 1
  // The number column is as wide as the longest number, in ch, so every row lines up.
  const numberWidth = `${String(lastNumber).length}ch`

  const setWrap = (next: boolean) => {
    if (wrapProp === undefined) setUncontrolledWrap(next)
    onWrapChange?.(next)
  }

  const copy = async () => {
    let ok = true
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      // Blocked clipboard (no permission, http, a sandboxed iframe): say so instead of failing quietly.
      ok = false
    }
    setCopyState(ok ? "copied" : "failed")
    if (ok) onCopy?.(code)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopyState("idle"), 2000)
  }

  const languageLabel = showLanguage && language ? language : undefined
  const hasHeader = Boolean(filename || languageLabel)
  const buttonCount = Number(showWrapButton) + Number(showCopyButton)
  const buttons = (showWrapButton || showCopyButton) && (
    <>
      {showWrapButton && (
        <Button
          data-slot="code-block-wrap"
          size="sm"
          variant="ghost"
          iconOnly
          aria-label={words.wrap}
          aria-pressed={wrap}
          onClick={() => setWrap(!wrap)}
          // The on state of Toggle.
          className="aria-pressed:bg-accent-muted aria-pressed:text-text-on-muted aria-pressed:[&_svg]:text-icon-accent"
        >
          <IconWrapText size={16} aria-hidden="true" />
        </Button>
      )}
      {showCopyButton && (
        <Button
          data-slot="code-block-copy"
          data-copied={copied || undefined}
          data-copy-failed={failed || undefined}
          size="sm"
          variant="ghost"
          iconOnly
          aria-label={copied ? words.copied : failed ? words.copyFailed : words.copy}
          onClick={copy}
          className="data-copied:[&_svg]:text-text-success data-copy-failed:[&_svg]:text-text-danger"
        >
          {/* All three marks stay mounted in one cell and cross-fade, so the old one leaves as the new one arrives
              instead of swapping in one frame (DESIGN.md 11, text and marks change in place). */}
          <span aria-hidden="true" className="grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard">
            <IconCopy size={16} className={cn(copyState !== "idle" && "opacity-0")} />
            <IconCheck size={16} className={cn(!copied && "opacity-0")} />
            <IconAlertCircle size={16} className={cn(!failed && "opacity-0")} />
          </span>
        </Button>
      )}
    </>
  )

  return (
    <figure
      data-slot="code-block"
      data-variant={variant}
      data-size={size}
      data-wrap={wrap}
      className={cn(codeBlockVariants({ variant, size }), "m-0", className)}
      style={style}
      {...props}
    >
      {hasHeader ? (
        <figcaption data-slot="code-block-header" className={headerCva({ size })}>
          <span id={captionId} className="flex min-w-0 items-baseline gap-sm">
            {filename && (
              <span data-slot="code-block-filename" className={codeBlockFilenameClassName}>
                {filename}
              </span>
            )}
            {languageLabel && (
              <span data-slot="code-block-language" className={codeBlockLanguageClassName}>
                {languageLabel}
              </span>
            )}
          </span>
          {buttons && (
            <span data-slot="code-block-actions" className={codeBlockActionsClassName}>
              {buttons}
            </span>
          )}
        </figcaption>
      ) : (
        buttons && (
          <span
            data-slot="code-block-actions"
            className={codeBlockFloatingActionsClassName}
          >
            {buttons}
          </span>
        )
      )}
      <pre
        data-slot="code-block-content"
        data-wrap={wrap}
        // A scroller must be reachable by keyboard; once lines wrap there is nothing to scroll sideways.
        tabIndex={wrap && !maxHeight ? undefined : 0}
        role="region"
        // The header names the region, not the figure too, so the name is read once.
        aria-labelledby={hasHeader ? captionId : undefined}
        aria-label={hasHeader ? undefined : words.region}
        className={cn(
          codeBlockContentClassName,
          contentPaddingCva({ size }),
          maxHeight && "overflow-y-auto",
          !hasHeader && buttonCount > 0 && floatingClearCva({ buttons: buttonCount as 1 | 2 })
        )}
        style={maxHeight ? { maxHeight } : undefined}
      >
        <code data-slot="code-block-code" data-language={language} className={codeBlockCodeClassName}>
          {lines.map((tokens, index) => {
            const number = startLine + index
            const highlighted = marked.has(number)
            return (
              <span key={index} data-slot="code-block-line" data-highlighted={highlighted || undefined} className={lineCva({ size })}>
                {showLineNumbers && (
                  <span
                    data-slot="code-block-line-number"
                    aria-hidden="true"
                    className={codeBlockLineNumberClassName}
                    style={{ minWidth: numberWidth }}
                  >
                    {number}
                  </span>
                )}
                <span className={codeBlockLineTextClassName}>
                  {tokens.map((token, i) =>
                        token.className ? (
                          <span key={i} className={token.className}>
                            {token.text}
                          </span>
                        ) : (
                          <React.Fragment key={i}>{token.text}</React.Fragment>
                        )
                  )}
                  {highlighted && <span className="sr-only"> {words.highlighted}</span>}
                </span>
              </span>
            )
          })}
        </code>
      </pre>
      <span data-slot="code-block-status" role="status" className={codeBlockStatusClassName}>
        {copied ? words.copied : failed ? words.copyFailed : ""}
      </span>
    </figure>
  )
}

export { CodeBlock }
