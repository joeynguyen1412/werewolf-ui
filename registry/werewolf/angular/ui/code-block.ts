import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DestroyRef, booleanAttribute, computed, inject, input, model, numberAttribute, output, signal } from "@angular/core"
import IconAlertCircle from "@tabler/icons-angular/icons/IconAlertCircle"
import IconCheck from "@tabler/icons-angular/icons/IconCheck"
import IconCopy from "@tabler/icons-angular/icons/IconCopy"
import IconTextWrap from "@tabler/icons-angular/icons/IconTextWrap"
import { cva } from "class-variance-authority"

import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { Button } from "@/registry/werewolf/angular/ui/button"
import { cn } from "@/registry/werewolf/lib/utils"

export type CodeBlockLabels = {
  /** The name of the copy button. Default "Copy code". */
  copy?: string
  /** The name of the copy button for two seconds after a copy, and the words announced. Default "Copied". */
  copied?: string
  /** The name of the copy button for two seconds after a copy fails, and the words announced. Default "Couldn't copy". */
  copyFailed?: string
  /** The name of the wrap toggle. Default "Wrap lines". */
  wrap?: string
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

export const codeBlockHeaderVariants = cva("flex min-w-0 items-center gap-sm border-b border-border font-sans", {
  variants: {
    size: { sm: "py-xs ps-md pe-xs", md: "py-xs ps-lg pe-xs", lg: "py-sm ps-xl pe-sm" },
  },
  defaultVariants: { size: "md" },
})

export const codeBlockFilenameClassName = "min-w-0 truncate font-mono text-xs font-medium text-text-primary"

export const codeBlockLanguageClassName = "shrink-0 text-xs text-text-secondary"

export const codeBlockActionsClassName = "ms-auto flex shrink-0 items-center gap-2xs"

// The scroller's end padding keeps the code clear of these buttons, because without a header they float over
// the top end corner of the code.
export const codeBlockFloatingActionsClassName = "absolute end-xs top-xs z-sticky flex items-center gap-2xs"

export const codeBlockFloatingClearVariants = cva("", {
  variants: {
    buttons: { 1: "pe-3xl", 2: "pe-4xl" },
  },
})

// The scroller: focusable while it can scroll, so the keyboard reaches long lines.
export const codeBlockContentClassName =
  "m-0 min-w-0 overflow-x-auto outline-hidden focus-visible:focus-ring rounded-inner data-[wrap=true]:overflow-x-hidden"

export const codeBlockContentPaddingVariants = cva("", {
  variants: { size: { sm: "py-sm", md: "py-md", lg: "py-lg" } },
  defaultVariants: { size: "md" },
})

// Lines are as wide as the longest one, so a highlighted line's fill reaches the end of the scroll.
export const codeBlockCodeClassName = "block w-max min-w-full"

export const codeBlockLineVariants = cva("flex border-s-2 border-transparent transition-[background-color] duration-fast ease-standard data-highlighted:border-border-info data-highlighted:bg-background-info", {
  variants: { size: { sm: "px-md gap-md", md: "px-lg gap-lg", lg: "px-xl gap-lg" } },
  defaultVariants: { size: "md" },
})

export const codeBlockLineNumberClassName =
  "shrink-0 text-end tabular-nums text-text-secondary select-none in-data-highlighted:text-text-info"

export const codeBlockLineTextClassName = "min-h-lh min-w-0 flex-1 whitespace-pre in-data-[wrap=true]:whitespace-pre-wrap in-data-[wrap=true]:break-all"

export const codeBlockStatusClassName = "sr-only"

export const defaultCodeBlockLabels: Required<CodeBlockLabels> = {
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
export const plainCodeLines: CodeBlockHighlighter = (code) => splitLines([{ text: code }])

/**
 * Code to read and copy, colored by a small built-in highlighter: `<ww-code-block language="tsx" filename="app.tsx" [code]="source" />`.
 */
@Component({
  selector: "ww-code-block",
  imports: [Button, Icon, NgTemplateOutlet, Rest],
  // Inside <pre> every space counts, so it is one line.
  template: `
    <ng-template #buttons>
      @if (showWrapButton()) {
        <button wwButton data-slot="code-block-wrap" size="sm" variant="ghost" iconOnly [attr.aria-label]="words().wrap" [attr.aria-pressed]="wrap()" (click)="wrap.set(!wrap())" class="aria-pressed:bg-accent-muted aria-pressed:text-text-on-muted aria-pressed:[&_svg]:text-icon-accent"><svg [wwIcon]="IconTextWrap" size="16" aria-hidden="true"></svg></button>
      }
      @if (showCopyButton()) {
        @let copied = state() === "copied";
        @let failed = state() === "failed";
        <button wwButton data-slot="code-block-copy" [attr.data-copied]="copied || null" [attr.data-copy-failed]="failed || null" size="sm" variant="ghost" iconOnly [attr.aria-label]="copied ? words().copied : failed ? words().copyFailed : words().copy" (click)="copy()" class="data-copied:[&_svg]:text-text-success data-copy-failed:[&_svg]:text-text-danger">
          <!-- All three marks stay mounted in one cell and cross-fade, so the old one leaves as the new one arrives instead
               of swapping in one frame (DESIGN.md 11, text and marks change in place). -->
          <span aria-hidden="true" class="grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard">
            <svg [wwIcon]="IconCopy" size="16" [class.opacity-0]="copied || failed"></svg>
            <svg [wwIcon]="IconCheck" size="16" [class.opacity-0]="!copied"></svg>
            <svg [wwIcon]="IconAlertCircle" size="16" [class.opacity-0]="!failed"></svg>
          </span>
        </button>
      }
    </ng-template>
    <figure data-slot="code-block" [attr.data-variant]="variant()" [attr.data-size]="size()" [attr.data-wrap]="wrap()" [class]="classes()" [wwRest]="rest">
      @if (hasHeader()) {
        <figcaption data-slot="code-block-header" [class]="headerClasses()">
          <span [id]="captionId" class="flex min-w-0 items-baseline gap-sm">
            @if (filename()) {<span data-slot="code-block-filename" [class]="filenameClasses">{{ filename() }}</span>}
            @if (languageLabel()) {<span data-slot="code-block-language" [class]="languageClasses">{{ languageLabel() }}</span>}
          </span>
          @if (buttonCount() > 0) {<span data-slot="code-block-actions" [class]="actionsClasses"><ng-container [ngTemplateOutlet]="buttons" /></span>}
        </figcaption>
      } @else if (buttonCount() > 0) {
        <span data-slot="code-block-actions" [class]="floatingClasses"><ng-container [ngTemplateOutlet]="buttons" /></span>
      }
      <!-- A scroller must be reachable by keyboard; once lines wrap there is nothing to scroll sideways. The header names the
           region, not the figure too, so the name is read once. -->
      <pre data-slot="code-block-content" [attr.data-wrap]="wrap()" [attr.tabindex]="wrap() && !maxHeight() ? null : 0" role="region" [attr.aria-labelledby]="hasHeader() ? captionId : null" [attr.aria-label]="hasHeader() ? null : words().region" [class]="contentClasses()" [style.max-height]="maxHeight()"><code data-slot="code-block-code" [attr.data-language]="language()" [class]="codeClasses">@for (tokens of lines(); track $index) {@let number = startLine() + $index;<span data-slot="code-block-line" [attr.data-highlighted]="marked().has(number) || null" [class]="lineClasses()">@if (showLineNumbers()) {<span data-slot="code-block-line-number" aria-hidden="true" [class]="numberClasses" [style.min-width]="numberWidth()">{{ number }}</span>}<span [class]="textClasses">@for (token of tokens; track $index) {@if (token.className) {<span [class]="token.className">{{ token.text }}</span>} @else {{{ token.text }}}}@if (marked().has(number)) {<span class="sr-only">{{ " " + words().highlighted }}</span>}</span></span>}</code></pre>
      <span data-slot="code-block-status" role="status" [class]="statusClasses">{{ state() === "copied" ? words().copied : state() === "failed" ? words().copyFailed : "" }}</span>
    </figure>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CodeBlock extends Part {
  /** The code, as plain text. It is what the copy button copies. */
  readonly code = input.required<string>()
  /** The language, such as tsx, json, css, html or bash. Shown in the header and picks the built-in highlighter. */
  readonly language = input<string>()
  /** A file name shown at the start of the header, such as app/page.tsx. It also names the code for screen readers. */
  readonly filename = input<string>()
  /** Shows the language name in the header. Default true. */
  readonly showLanguage = input(true, { transform: booleanAttribute })
  readonly variant = input<"default" | "surface" | "plain">("default")
  readonly size = input<"sm" | "md" | "lg">("md")
  /** Numbers each line in a column screen readers skip. */
  readonly showLineNumbers = input(false, { transform: booleanAttribute })
  /** The number of the first line, for an excerpt. Default 1. */
  readonly startLine = input(1, { transform: numberAttribute })
  /** Line numbers to mark, counted with startLine, such as [3, 4]. */
  readonly highlightLines = input<readonly number[]>()
  /** Long lines wrap instead of scrolling sideways: bind it with [(wrap)]. */
  readonly wrap = model(false)
  /** Shows a toggle that wraps long lines. */
  readonly showWrapButton = input(false, { transform: booleanAttribute })
  /** Shows the copy button. Default true. */
  readonly showCopyButton = input(true, { transform: booleanAttribute })
  /**
   * Colors the code. true (default) uses the built-in highlighter, false shows plain text, a function plugs in another
   * highlighter (see CodeBlockHighlighter).
   */
  readonly highlight = input<boolean | CodeBlockHighlighter>(true)
  /** The tallest the code area grows before it scrolls, as a CSS length, such as 320px or 20lh. */
  readonly maxHeight = input<string>()
  readonly labels = input<CodeBlockLabels>()
  /** The code was copied with the button. */
  readonly copied = output<string>()

  /** "copied" or "failed" for two seconds after a copy. */
  protected readonly state = signal<"idle" | "copied" | "failed">("idle")
  private timer: ReturnType<typeof setTimeout> | undefined
  protected readonly captionId = useId("code-caption")
  protected readonly words = computed(() => ({ ...defaultCodeBlockLabels, ...this.labels() }))
  protected readonly lines = computed(() => {
    const code = this.code()
    const highlight = this.highlight()
    const highlighter = typeof highlight === "function" ? highlight : highlight ? highlightCode : plainCodeLines
    // A trailing newline is not a line of its own.
    return highlighter(code.endsWith("\n") ? code.slice(0, -1) : code, this.language())
  })
  protected readonly marked = computed(() => new Set(this.highlightLines()))
  // The number column is as wide as the longest number, in ch, so every row lines up.
  protected readonly numberWidth = computed(() => `${String(this.startLine() + this.lines().length - 1).length}ch`)
  protected readonly languageLabel = computed(() => (this.showLanguage() && this.language()) || undefined)
  protected readonly hasHeader = computed(() => Boolean(this.filename() || this.languageLabel()))
  protected readonly buttonCount = computed(() => Number(this.showWrapButton()) + Number(this.showCopyButton()))
  protected readonly classes = computed(() => cn(codeBlockVariants({ variant: this.variant(), size: this.size() }), "m-0", this.class()))
  protected readonly headerClasses = computed(() => codeBlockHeaderVariants({ size: this.size() }))
  protected readonly lineClasses = computed(() => codeBlockLineVariants({ size: this.size() }))
  protected readonly contentClasses = computed(() =>
    cn(
      codeBlockContentClassName,
      codeBlockContentPaddingVariants({ size: this.size() }),
      this.maxHeight() && "overflow-y-auto",
      !this.hasHeader() && this.buttonCount() > 0 && codeBlockFloatingClearVariants({ buttons: this.buttonCount() as 1 | 2 }),
    ),
  )
  protected readonly filenameClasses = codeBlockFilenameClassName
  protected readonly languageClasses = codeBlockLanguageClassName
  protected readonly actionsClasses = codeBlockActionsClassName
  protected readonly floatingClasses = codeBlockFloatingActionsClassName
  protected readonly codeClasses = codeBlockCodeClassName
  protected readonly numberClasses = codeBlockLineNumberClassName
  protected readonly textClasses = codeBlockLineTextClassName
  protected readonly statusClasses = codeBlockStatusClassName
  protected readonly IconAlertCircle = IconAlertCircle
  protected readonly IconCheck = IconCheck
  protected readonly IconCopy = IconCopy
  protected readonly IconTextWrap = IconTextWrap

  constructor() {
    super()
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer))
  }

  protected async copy() {
    const code = this.code()
    let ok = true
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      // Blocked clipboard (no permission, http, a sandboxed iframe): say so instead of failing quietly.
      ok = false
    }
    this.state.set(ok ? "copied" : "failed")
    if (ok) this.copied.emit(code)
    clearTimeout(this.timer)
    this.timer = setTimeout(() => this.state.set("idle"), 2000)
  }
}
