import type { Component } from "svelte"
import type { ClassValue } from "svelte/elements"
import { Extension, type Editor } from "@tiptap/core"
import { Plugin, PluginKey, Selection } from "@tiptap/pm/state"
import IconArrowBackUp from "@tabler/icons-svelte-runes/icons/arrow-back-up"
import IconArrowForwardUp from "@tabler/icons-svelte-runes/icons/arrow-forward-up"
import IconBlockquote from "@tabler/icons-svelte-runes/icons/blockquote"
import IconBold from "@tabler/icons-svelte-runes/icons/bold"
import IconCode from "@tabler/icons-svelte-runes/icons/code"
import IconH1 from "@tabler/icons-svelte-runes/icons/h-1"
import IconH2 from "@tabler/icons-svelte-runes/icons/h-2"
import IconH3 from "@tabler/icons-svelte-runes/icons/h-3"
import IconItalic from "@tabler/icons-svelte-runes/icons/italic"
import IconLink from "@tabler/icons-svelte-runes/icons/link"
import IconList from "@tabler/icons-svelte-runes/icons/list"
import IconListNumbers from "@tabler/icons-svelte-runes/icons/list-numbers"
import IconSourceCode from "@tabler/icons-svelte-runes/icons/source-code"
import IconStrikethrough from "@tabler/icons-svelte-runes/icons/strikethrough"
import IconUnderline from "@tabler/icons-svelte-runes/icons/underline"

import { fieldHoverClassName, fieldSurfaceClassName } from "@/registry/werewolf/lib/field-surface"

export { default as RichTextEditor } from "./RichTextEditor.svelte"

// Token bindings mirror components/rich-text-editor.spec.json. The field box is Textarea's (raised fill, light edge,
// radius-container, input text), with a toolbar of sm toggles on top and the formatted text under it. The editor
// shows its focus on the box, since the editable area itself has no outline.
export const richTextEditorClassName = [
  "flex w-full min-w-0 flex-col",
  "rounded-container",
  fieldSurfaceClassName,
  "font-sans text-input leading-(--body-leading) text-text-primary",
  "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
  fieldHoverClassName,
  // data-focused is set while the editable text has focus, not while a toolbar button has it.
  "data-focused:border-focus-ring data-focused:bg-background-raised data-focused:ring-4 data-focused:ring-border data-focused:glow-accent",
  "data-invalid:border-border-danger",
  "data-disabled:cursor-not-allowed data-disabled:border-dashed data-disabled:border-border-strong data-disabled:bg-transparent data-disabled:shadow-none data-disabled:text-text-disabled",
].join(" ")

// On top of Toolbar's row: full width under the box edge, wrapping on a narrow field, a tighter gap between tools.
export const richTextToolbarClassName = "w-auto flex-wrap gap-2xs border-b border-border p-xs"
// A tool that can't act now (redo with nothing to redo) keeps the toolbar quiet: no disabled fill, only the
// disabled icon color.
export const richTextToolClassName = "disabled:bg-transparent data-[state=on]:disabled:bg-transparent"
// A short line between groups, centered on the tools, instead of Toolbar's full-height one.
export const richTextSeparatorClassName = "h-4 border-s in-data-[orientation=horizontal]:self-center"
export const richTextLinkRowClassName = "flex items-center gap-xs border-b border-border p-xs"

// The formatted text. Blocks are spaced by spacing-sm; headings take the type scale one step down, so a heading
// inside a form never outranks the page title.
export const richTextContentClassName = [
  // Height in lines of text: rows and maxRows set the two variables on the field box.
  "relative min-w-0 min-h-(--rich-text-min-height) max-h-(--rich-text-max-height) overflow-y-auto px-md py-sm outline-hidden",
  "font-sans text-input leading-(--body-leading) text-text-primary break-words whitespace-pre-wrap",
  "[&>*+*]:mt-sm",
  "[&_h1]:text-heading-2 [&_h2]:text-heading-3 [&_h3]:text-md [&_h3]:font-semibold",
  "[&_strong]:font-semibold",
  "[&_a]:text-text-accent [&_a]:underline [&_a]:underline-offset-2",
  "[&_ul]:list-disc [&_ol]:list-decimal [&_ul]:ps-xl [&_ol]:ps-xl [&_li+li]:mt-2xs",
  "[&_blockquote]:border-s-2 [&_blockquote]:border-border-strong [&_blockquote]:ps-md [&_blockquote]:text-text-secondary",
  "[&_code]:rounded-inner [&_code]:bg-background-sunken [&_code]:px-2xs [&_code]:font-mono [&_code]:text-sm",
  "[&_pre]:overflow-x-auto [&_pre]:rounded-container [&_pre]:bg-background-sunken [&_pre]:p-md [&_pre]:font-mono [&_pre]:text-sm",
  "[&_pre_code]:bg-transparent [&_pre_code]:p-0",
  "[&_hr]:border-border",
].join(" ")

export const richTextPlaceholderClassName = "pointer-events-none absolute top-sm start-md end-md truncate text-text-secondary"
export const richTextCountClassName = "self-end px-md pb-xs font-mono text-xs text-text-tertiary tabular-nums"

/** A button in the toolbar. Marks and blocks are toggles; link opens the link row; undo and redo are plain buttons. */
export type RichTextTool =
  | "bold"
  | "italic"
  | "underline"
  | "strike"
  | "code"
  | "heading1"
  | "heading2"
  | "heading3"
  | "bulletList"
  | "orderedList"
  | "blockquote"
  | "codeBlock"
  | "link"
  | "undo"
  | "redo"

export type RichTextEditorLabels = Partial<Record<RichTextTool, string>> & {
  /** Name of the toolbar. Default "Formatting". */
  toolbar?: string
  /** Name of the link address field. Default "Link address". */
  linkUrl?: string
  /** Default "Apply link". */
  applyLink?: string
  /** Default "Remove link". */
  removeLink?: string
  /** Default "Cancel". */
  cancelLink?: string
  /** Hint in the empty link address field. Default "Paste or type a link". */
  linkPlaceholder?: string
}

export const DEFAULT_LABELS: Required<RichTextEditorLabels> = {
  toolbar: "Formatting",
  bold: "Bold",
  italic: "Italic",
  underline: "Underline",
  strike: "Strikethrough",
  code: "Inline code",
  heading1: "Heading 1",
  heading2: "Heading 2",
  heading3: "Heading 3",
  bulletList: "Bulleted list",
  orderedList: "Numbered list",
  blockquote: "Quote",
  codeBlock: "Code block",
  link: "Link",
  undo: "Undo",
  redo: "Redo",
  linkUrl: "Link address",
  applyLink: "Apply link",
  removeLink: "Remove link",
  cancelLink: "Cancel",
  linkPlaceholder: "Paste or type a link",
}

/** A toolbar entry: a tool, or "|" for a line between groups of tools. */
export type RichTextToolbarItem = RichTextTool | "|"

/** The toolbar when none is given: marks, headings, blocks, link, history. */
export const richTextDefaultToolbar: RichTextToolbarItem[] = [
  "bold", "italic", "underline", "strike", "code", "|",
  "heading2", "heading3", "|",
  "bulletList", "orderedList", "blockquote", "codeBlock", "|",
  "link", "|",
  "undo", "redo",
]

type ToolDef = {
  icon: Component<{ size?: number }>
  /** Key names; Mod is Cmd on macOS and iOS, Ctrl elsewhere. */
  keys?: string[]
  toggle: boolean
  active?: (editor: Editor) => boolean
  run?: (editor: Editor) => void
  can?: (editor: Editor) => boolean
}

export const TOOLS: Record<RichTextTool, ToolDef> = {
  bold: { icon: IconBold, keys: ["Mod", "B"], toggle: true, active: (e) => e.isActive("bold"), run: (e) => e.chain().focus().toggleBold().run() },
  italic: { icon: IconItalic, keys: ["Mod", "I"], toggle: true, active: (e) => e.isActive("italic"), run: (e) => e.chain().focus().toggleItalic().run() },
  underline: { icon: IconUnderline, keys: ["Mod", "U"], toggle: true, active: (e) => e.isActive("underline"), run: (e) => e.chain().focus().toggleUnderline().run() },
  strike: { icon: IconStrikethrough, keys: ["Mod", "Shift", "S"], toggle: true, active: (e) => e.isActive("strike"), run: (e) => e.chain().focus().toggleStrike().run() },
  code: { icon: IconCode, keys: ["Mod", "E"], toggle: true, active: (e) => e.isActive("code"), run: (e) => e.chain().focus().toggleCode().run() },
  heading1: { icon: IconH1, keys: ["Mod", "Alt", "1"], toggle: true, active: (e) => e.isActive("heading", { level: 1 }), run: (e) => e.chain().focus().toggleHeading({ level: 1 }).run() },
  heading2: { icon: IconH2, keys: ["Mod", "Alt", "2"], toggle: true, active: (e) => e.isActive("heading", { level: 2 }), run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
  heading3: { icon: IconH3, keys: ["Mod", "Alt", "3"], toggle: true, active: (e) => e.isActive("heading", { level: 3 }), run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run() },
  bulletList: { icon: IconList, keys: ["Mod", "Shift", "8"], toggle: true, active: (e) => e.isActive("bulletList"), run: (e) => e.chain().focus().toggleBulletList().run() },
  orderedList: { icon: IconListNumbers, keys: ["Mod", "Shift", "7"], toggle: true, active: (e) => e.isActive("orderedList"), run: (e) => e.chain().focus().toggleOrderedList().run() },
  blockquote: { icon: IconBlockquote, keys: ["Mod", "Shift", "B"], toggle: true, active: (e) => e.isActive("blockquote"), run: (e) => e.chain().focus().toggleBlockquote().run() },
  codeBlock: { icon: IconSourceCode, keys: ["Mod", "Alt", "C"], toggle: true, active: (e) => e.isActive("codeBlock"), run: (e) => e.chain().focus().toggleCodeBlock().run() },
  link: { icon: IconLink, keys: ["Mod", "K"], toggle: true, active: (e) => e.isActive("link") },
  undo: { icon: IconArrowBackUp, keys: ["Mod", "Z"], toggle: false, run: (e) => e.chain().focus().undo().run(), can: (e) => e.can().undo() },
  redo: { icon: IconArrowForwardUp, keys: ["Mod", "Shift", "Z"], toggle: false, run: (e) => e.chain().focus().redo().run(), can: (e) => e.can().redo() },
}

/** Splits the toolbar at each "|" into groups, dropping empty groups and repeated tools. */
export function toolGroups(items: RichTextToolbarItem[]): RichTextTool[][] {
  const seen = new Set<RichTextTool>()
  const groups: RichTextTool[][] = [[]]
  for (const item of items) {
    if (item === "|") groups.push([])
    else if (item in TOOLS && !seen.has(item)) {
      seen.add(item)
      groups[groups.length - 1].push(item)
    }
  }
  return groups.filter((group) => group.length > 0)
}

export const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent)

/** Mod Shift B as people read it (⌘⇧B, Ctrl+Shift+B) and as aria-keyshortcuts wants it (Meta+Shift+B). */
export function shortcut(parts: string[], mac: boolean) {
  const aria = parts.map((p) => (p === "Mod" ? (mac ? "Meta" : "Control") : p)).join("+")
  const shown = mac
    ? parts.map((p) => ({ Mod: "⌘", Shift: "⇧", Alt: "⌥" })[p] ?? p).join("")
    : parts.map((p) => (p === "Mod" ? "Ctrl" : p)).join("+")
  return { aria, shown }
}

/** An empty document is "", so a required check and a placeholder see nothing typed. */
export const htmlOf = (editor: Pick<Editor, "isEmpty" | "getHTML">) => (editor.isEmpty ? "" : editor.getHTML())

export const SYNC = "werewolfRichTextSync"

/** Replaces the document without a history step, clearing prior history and selection. */
export function replaceDocument(editor: Editor, html: string) {
  editor
    .chain()
    .command(({ tr }) => {
      tr.setMeta(SYNC, true).setMeta("addToHistory", false)
      return true
    })
    .setContent(html, { emitUpdate: false })
    .command(({ tr, state }) => {
      const history = state.plugins.find((plugin) => (plugin as Plugin & { key?: string }).key === "history$")
      if (history?.spec.state) tr.setMeta("history$", { historyState: history.spec.state.init({} as never, state) })
      tr.setSelection(Selection.atStart(tr.doc)).setStoredMarks([])
      return true
    })
    .run()
}

/** Rejects edits that would grow the text past maxLength. Text set through value is always let in. */
export function maxLengthExtension(limit: () => number | undefined) {
  return Extension.create({
    name: "werewolfMaxLength",
    addProseMirrorPlugins() {
      return [
        new Plugin({
          key: new PluginKey("werewolfMaxLength"),
          filterTransaction: (tr, state) => {
            const max = limit()
            if (max === undefined || !tr.docChanged || tr.getMeta(SYNC)) return true
            const next = tr.doc.textContent.length
            return next <= max || next <= state.doc.textContent.length
          },
        }),
      ]
    },
  })
}

export type EditorActions = { openLink?: () => void; focusToolbar?: () => void }

/** Cmd/Ctrl+K opens the link row; Alt+F10 moves focus to the toolbar. */
export function shortcutsExtension(actions: EditorActions) {
  return Extension.create({
    name: "werewolfEditorShortcuts",
    addKeyboardShortcuts() {
      return {
        "Mod-k": () => {
          if (!actions.openLink) return false
          actions.openLink()
          return true
        },
        "Alt-F10": () => {
          if (!actions.focusToolbar) return false
          actions.focusToolbar()
          return true
        },
      }
    },
  })
}

/** "example.com" becomes "https://example.com"; addresses with a scheme, a path, an anchor or an @ stay as typed. */
export function normalizeHref(raw: string) {
  const href = raw.trim()
  if (!href) return ""
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || /^[/#?]/.test(href)) return href
  // \u003a is the colon after the scheme.
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(href)) return `mailto\u003a${href}`
  return `https\u003a//${href}`
}

// Announced once typing pauses, and only near the limit, as in Textarea.
export const ANNOUNCE_DELAY_MS = 1000
export const announceFrom = (maxLength: number) => Math.max(10, Math.ceil(maxLength * 0.1))
export const defaultCountLabel = (remaining: number) => (remaining === 1 ? "1 character left" : `${remaining} characters left`)

export type RichTextEditorProps = {
  /** The document as HTML, with bind:value. "" is an empty document. */
  value?: string
  /** The starting document as HTML, when nothing binds value. */
  defaultValue?: string
  /** Called with the new HTML on every edit. An empty document gives "", not an empty paragraph. */
  onValueChange?: (html: string) => void
  /** Hint shown while the document is empty. Not a label. */
  placeholder?: string
  /**
   * The toolbar buttons in order, with "|" for a line between groups. Only the formats in it can be applied, typed or
   * pasted. false hides the toolbar and allows every format through shortcuts.
   */
  toolbar?: RichTextToolbarItem[] | false
  /** Lines of text the editable area shows before it grows. Default 4. */
  rows?: number
  /** Lines after which the editable area scrolls instead of growing. */
  maxRows?: number
  /** Can't be focused or edited, and the toolbar is off. */
  disabled?: boolean
  /** Can be read, selected and copied, but not edited. The toolbar is hidden. */
  readOnly?: boolean
  /** Sets aria-invalid and draws the danger border. Pair it with error text linked through aria-describedby. */
  invalid?: boolean
  required?: boolean
  /** Form name: a hidden input with this name carries the HTML, so the editor posts with a plain form. */
  name?: string
  /** Puts the caret at the end of the document on mount. Written as the HTML attribute, as on Textarea. */
  autofocus?: boolean
  /** Limit on the number of characters of text (formatting not counted). Edits past it are refused. */
  maxlength?: number
  /** Shows the number of characters at the bottom end, out of maxlength when it is set. */
  showCount?: boolean
  /** What a screen reader hears near the limit. Defaults to "12 characters left". */
  countLabel?: (remaining: number) => string
  /** Names of the toolbar buttons and the link row, for a translated page. */
  labels?: RichTextEditorLabels
  /** Class of the editable area, such as a fixed height. class lands on the field box. */
  contentClass?: ClassValue
  id?: string
  "aria-label"?: string
  "aria-labelledby"?: string
  "aria-describedby"?: string
  /** Set by a Field with an error, the same as invalid. */
  "aria-invalid"?: boolean | "true" | "false"
  class?: ClassValue
}
