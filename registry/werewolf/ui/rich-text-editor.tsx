"use client"

import * as React from "react"
import { EditorContent, Extension, useEditor, useEditorState, type Editor } from "@tiptap/react"
import { Plugin, PluginKey, Selection } from "@tiptap/pm/state"
import StarterKit from "@tiptap/starter-kit"
import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconBlockquote,
  IconBold,
  IconCheck,
  IconCode,
  IconH1,
  IconH2,
  IconH3,
  IconItalic,
  IconLink,
  IconLinkOff,
  IconList,
  IconListNumbers,
  IconSourceCode,
  IconStrikethrough,
  IconUnderline,
  IconX,
} from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
} from "@/registry/werewolf/lib/field-surface"
import { Input, InputGroup, InputGroupButton } from "@/registry/werewolf/ui/input"
import { Toggle, toggleVariants } from "@/registry/werewolf/ui/toggle"
import { Toolbar, ToolbarSeparator } from "@/registry/werewolf/ui/toolbar"
import { Tooltip, TooltipGroup } from "@/registry/werewolf/ui/tooltip"

// Token bindings mirror components/rich-text-editor.spec.json. The field box is Textarea's (raised fill, light edge,
// radius-container, input text), with a toolbar of sm toggles on top and the formatted text under it. The editor
// shows its focus on the box, since the editable area itself has no outline.
const rootClassName = [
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
const toolbarClassName = "w-auto flex-wrap gap-2xs border-b border-border p-xs"
// A tool that can't act now (redo with nothing to redo) keeps the toolbar quiet: no disabled fill, only the
// disabled icon color.
const toolClassName = "disabled:bg-transparent data-[state=on]:disabled:bg-transparent"
// A short line between groups, centered on the tools, instead of Toolbar's full-height one.
const separatorClassName = "h-4 border-s in-data-[orientation=horizontal]:self-center"
const linkRowClassName = "flex items-center gap-xs border-b border-border p-xs"

// The formatted text. Blocks are spaced by spacing-sm; headings take the type scale one step down, so a heading
// inside a form never outranks the page title.
const contentClassName = [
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

const placeholderClassName = "pointer-events-none absolute top-sm start-md end-md truncate text-text-secondary"
const countClassName = "self-end px-md pb-xs font-mono text-xs text-text-tertiary tabular-nums"

/** A button in the toolbar. Marks and blocks are toggles; link opens the link row; undo and redo are plain buttons. */
type RichTextTool =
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

type RichTextEditorLabels = Partial<Record<RichTextTool, string>> & {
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

const DEFAULT_LABELS: Required<RichTextEditorLabels> = {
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
type RichTextToolbarItem = RichTextTool | "|"

/** The toolbar when none is given: marks, headings, blocks, link, history. */
const DEFAULT_TOOLBAR: RichTextToolbarItem[] = [
  "bold", "italic", "underline", "strike", "code", "|",
  "heading2", "heading3", "|",
  "bulletList", "orderedList", "blockquote", "codeBlock", "|",
  "link", "|",
  "undo", "redo",
]


type ToolDef = {
  icon: React.ComponentType<{ size?: number }>
  /** Key names; Mod is Cmd on macOS and iOS, Ctrl elsewhere. */
  keys?: string[]
  toggle: boolean
  active?: (editor: Editor) => boolean
  run?: (editor: Editor) => void
  can?: (editor: Editor) => boolean
}

const TOOLS: Record<RichTextTool, ToolDef> = {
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
function toolGroups(items: RichTextToolbarItem[]): RichTextTool[][] {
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

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent)

/** Mod Shift B as people read it (⌘⇧B, Ctrl+Shift+B) and as aria-keyshortcuts wants it (Meta+Shift+B). */
function shortcut(parts: string[], mac: boolean) {
  const aria = parts.map((p) => (p === "Mod" ? (mac ? "Meta" : "Control") : p)).join("+")
  const shown = mac
    ? parts.map((p) => ({ Mod: "⌘", Shift: "⇧", Alt: "⌥" })[p] ?? p).join("")
    : parts.map((p) => (p === "Mod" ? "Ctrl" : p)).join("+")
  return { aria, shown }
}

/** An empty document is "", so a required check and a placeholder see nothing typed. */
const htmlOf = (editor: Editor) => (editor.isEmpty ? "" : editor.getHTML())

const SYNC = "werewolfRichTextSync"

/** Rejects edits that would grow the text past maxLength. Text set through value is always let in. */
function maxLengthExtension(limit: React.RefObject<number | undefined>) {
  return Extension.create({
    name: "werewolfMaxLength",
    addProseMirrorPlugins() {
      return [
        new Plugin({
          key: new PluginKey("werewolfMaxLength"),
          filterTransaction: (tr, state) => {
            const max = limit.current
            if (max === undefined || !tr.docChanged || tr.getMeta(SYNC)) return true
            const next = tr.doc.textContent.length
            return next <= max || next <= state.doc.textContent.length
          },
        }),
      ]
    },
  })
}

/** Cmd/Ctrl+K opens the link row; Alt+F10 moves focus to the toolbar. */
function shortcutsExtension(actions: React.RefObject<{ openLink?: () => void; focusToolbar?: () => void }>) {
  return Extension.create({
    name: "werewolfEditorShortcuts",
    addKeyboardShortcuts() {
      return {
        "Mod-k": () => {
          if (!actions.current.openLink) return false
          actions.current.openLink()
          return true
        },
        "Alt-F10": () => {
          if (!actions.current.focusToolbar) return false
          actions.current.focusToolbar()
          return true
        },
      }
    },
  })
}

/** "example.com" becomes "https://example.com"; addresses with a scheme, a path, an anchor or an @ stay as typed. */
function normalizeHref(raw: string) {
  const href = raw.trim()
  if (!href) return ""
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || /^[/#?]/.test(href)) return href
  // \u003a is the colon after the scheme.
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(href)) return `mailto\u003a${href}`
  return `https\u003a//${href}`
}

// Announced once typing pauses, and only near the limit, as in Textarea.
const ANNOUNCE_DELAY_MS = 1000
const announceFrom = (maxLength: number) => Math.max(10, Math.ceil(maxLength * 0.1))
const defaultCountLabel = (remaining: number) => (remaining === 1 ? "1 character left" : `${remaining} characters left`)

type RichTextEditorProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange" | "children"> & {
  /** The document as HTML. "" is an empty document. Use with onValueChange. */
  value?: string
  /** The starting document as HTML, when the editor keeps its own value. */
  defaultValue?: string
  /** Called with the new HTML on every edit. Note: an empty document gives "", not an empty paragraph. */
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
  /** Puts the caret at the end of the document on mount. */
  autoFocus?: boolean
  /** Limit on the number of characters of text (formatting not counted). Edits past it are refused. */
  maxLength?: number
  /** Shows the number of characters at the bottom end, out of maxLength when it is set. */
  showCount?: boolean
  /** What a screen reader hears near the limit. Defaults to "12 characters left". */
  countLabel?: (remaining: number) => string
  /** Names of the toolbar buttons and the link row, for a translated page. */
  labels?: RichTextEditorLabels
  /** Class of the editable area, such as a fixed height. className lands on the field box. */
  contentClassName?: string
}

function RichTextEditor({
  className,
  id: idProp,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  toolbar = DEFAULT_TOOLBAR,
  rows = 4,
  maxRows,
  disabled = false,
  readOnly = false,
  invalid = false,
  required = false,
  name,
  autoFocus = false,
  maxLength,
  showCount = false,
  countLabel = defaultCountLabel,
  labels: labelsProp,
  contentClassName: contentClassNameProp,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  style,
  ...props
}: RichTextEditorProps) {
  const generatedId = React.useId()
  const id = idProp ?? `rich_text_${generatedId.replace(/[^a-zA-Z0-9_]/g, "")}`
  const toolbarId = `${id}_toolbar`
  const countId = `${id}_count`
  const labels = { ...DEFAULT_LABELS, ...labelsProp }
  const isInvalid = invalid || ariaInvalid === true || ariaInvalid === "true"
  const editable = !disabled && !readOnly

  const groups = toolbar === false ? [] : toolGroups(toolbar)
  const tools = groups.flat()
  const has = (tool: RichTextTool) => toolbar === false || tools.includes(tool)
  // The formats the schema allows. The editor is built again only when this list changes.
  const formats = [
    "bold", "italic", "underline", "strike", "code", "bulletList", "orderedList", "blockquote", "codeBlock", "link",
  ].filter((f) => has(f as RichTextTool))
  const levels = ([1, 2, 3] as const).filter((l) => has(`heading${l}` as RichTextTool))
  const schemaKey = `${formats.join(",")}|${levels.join(",")}`

  const limit = React.useRef(maxLength)
  limit.current = maxLength
  const actions = React.useRef<{ openLink?: () => void; focusToolbar?: () => void }>({})
  const onValueChangeRef = React.useRef(onValueChange)
  onValueChangeRef.current = onValueChange
  const lastEmitted = React.useRef<string | undefined>(undefined)
  const [html, setHtml] = React.useState(() => value ?? defaultValue ?? "")

  const editor = useEditor(
    {
      // Rendered after mount, because server markup and the first client render must agree.
      immediatelyRender: false,
      shouldRerenderOnTransaction: false,
      editable,
      autofocus: autoFocus ? "end" : false,
      // A toolbar change builds the editor again; it keeps what was typed.
      content: lastEmitted.current ?? value ?? defaultValue ?? "",
      extensions: [
        StarterKit.configure({
          bold: formats.includes("bold") ? {} : false,
          italic: formats.includes("italic") ? {} : false,
          underline: formats.includes("underline") ? {} : false,
          strike: formats.includes("strike") ? {} : false,
          code: formats.includes("code") ? {} : false,
          bulletList: formats.includes("bulletList") ? {} : false,
          orderedList: formats.includes("orderedList") ? {} : false,
          listItem: formats.includes("bulletList") || formats.includes("orderedList") ? {} : false,
          listKeymap: formats.includes("bulletList") || formats.includes("orderedList") ? {} : false,
          blockquote: formats.includes("blockquote") ? {} : false,
          codeBlock: formats.includes("codeBlock") ? {} : false,
          heading: levels.length ? { levels: [...levels] } : false,
          horizontalRule: false,
          link: formats.includes("link")
            ? {
                openOnClick: false,
                autolink: true,
                defaultProtocol: "https",
                HTMLAttributes: { rel: "noopener noreferrer nofollow", target: null },
              }
            : false,
        }),
        maxLengthExtension(limit),
        shortcutsExtension(actions),
      ],
      onUpdate: ({ editor: current }) => {
        const next = htmlOf(current)
        lastEmitted.current = next
        setHtml(next)
        onValueChangeRef.current?.(next)
      },
    },
    [schemaKey]
  )

  const select = (current: Editor | null) => {
    if (!current) return null
    const active: Partial<Record<RichTextTool, boolean>> = {}
    const enabled: Partial<Record<RichTextTool, boolean>> = {}
    for (const tool of tools) {
      const def = TOOLS[tool]
      active[tool] = def.active?.(current) ?? false
      enabled[tool] = def.can ? def.can(current) : true
    }
    return {
      active,
      enabled,
      empty: current.isEmpty,
      length: current.state.doc.textContent.length,
    }
  }
  const watched = useEditorState({ editor, selector: ({ editor: current }) => select(current) })
  // The watched state only updates on the first transaction, so read the new editor directly until then.
  const state = watched ?? select(editor)

  // A controlled value that changed outside the editor replaces the document, without calling onValueChange back.
  React.useEffect(() => {
    if (!editor || value === undefined || value === lastEmitted.current || value === htmlOf(editor)) return
    editor
      .chain()
      .command(({ tr }) => {
        tr.setMeta(SYNC, true).setMeta("addToHistory", false)
        return true
      })
      .setContent(value, { emitUpdate: false })
      .command(({ tr, state }) => {
        const history = state.plugins.find((plugin) => (plugin as Plugin & { key?: string }).key === "history$")
        if (history?.spec.state) tr.setMeta("history$", { historyState: history.spec.state.init({} as never, state) })
        tr.setSelection(Selection.atStart(tr.doc)).setStoredMarks([])
        return true
      })
      .run()
    lastEmitted.current = value
    setHtml(value)
  }, [editor, value])

  React.useEffect(() => {
    if (editor && editor.isEditable !== editable) editor.setEditable(editable, false)
  }, [editor, editable])

  const [labelIds, setLabelIds] = React.useState<string | undefined>(undefined)

  // The editable element carries the textbox role and every name and description, so it reads as one field.
  const attributes = React.useMemo(() => {
    const described = [describedBy, showCount ? countId : undefined].filter(Boolean).join(" ")
    const attrs: Record<string, string | undefined> = {
      id,
      role: "textbox",
      "aria-multiline": "true",
      "data-slot": "rich-text-editor-content",
      class: cn(contentClassName, contentClassNameProp),
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy ?? labelIds,
      "aria-describedby": described || undefined,
      "aria-invalid": isInvalid ? "true" : undefined,
      "aria-required": required ? "true" : undefined,
      "aria-readonly": readOnly ? "true" : undefined,
      "aria-disabled": disabled ? "true" : undefined,
      "aria-placeholder": placeholder,
      "aria-controls": groups.length && editable ? toolbarId : undefined,
    }
    for (const key of Object.keys(attrs)) if (attrs[key] === undefined) delete attrs[key]
    return attrs as Record<string, string>
  }, [id, contentClassNameProp, ariaLabel, ariaLabelledBy, labelIds, describedBy, showCount, countId, isInvalid, required, readOnly, disabled, placeholder, groups.length, editable, toolbarId])

  React.useEffect(() => {
    if (!editor || editor.isDestroyed) return
    editor.setOptions({ editorProps: { ...editor.options.editorProps, attributes } })
  }, [editor, attributes])

  // A <label for> does not name or focus an editable div on its own. Without an aria name, the labels that point at
  // the id name the field, and a press on them focuses it, as with a native control (FieldLabel inside a Field).
  React.useEffect(() => {
    if (!editor || ariaLabel || ariaLabelledBy || typeof document === "undefined") return
    const found = [...document.querySelectorAll("label")].filter((label) => label.htmlFor === id)
    if (!found.length) return
    setLabelIds(found.map((label, i) => (label.id ||= `${id}_label${i || ""}`)).join(" "))
    const focus = () => editor.commands.focus()
    found.forEach((label) => label.addEventListener("click", focus))
    return () => found.forEach((label) => label.removeEventListener("click", focus))
  }, [editor, id, ariaLabel, ariaLabelledBy])

  // Toolbar: one tab stop over the enabled tools, the arrow keys, Home and End move between them (Toolbar's composite
  // focus). Escape goes back to the text.
  const isToolEnabled = (tool: RichTextTool) => editable && !!editor && (state?.enabled[tool] ?? TOOLS[tool].can === undefined)
  const toolButtons = () =>
    [...(document.getElementById(toolbarId)?.querySelectorAll<HTMLButtonElement>('[data-slot="rich-text-editor-tool"]') ?? [])].filter((b) => !b.disabled)

  // Link row: an address field under the toolbar for the selection or the link at the caret.
  const [linkOpen, setLinkOpen] = React.useState(false)
  const [linkDraft, setLinkDraft] = React.useState("")
  const [linkInvalid, setLinkInvalid] = React.useState(false)
  const linkInputRef = React.useRef<HTMLInputElement>(null)

  const openLink = React.useCallback(() => {
    if (!editor || !editor.isEditable) return
    setLinkDraft((editor.getAttributes("link").href as string | undefined) ?? "")
    setLinkInvalid(false)
    setLinkOpen(true)
  }, [editor])

  React.useEffect(() => {
    if (linkOpen) linkInputRef.current?.focus()
  }, [linkOpen])

  const closeLink = () => {
    setLinkOpen(false)
    editor?.commands.focus()
  }

  const applyLink = () => {
    if (!editor) return
    const href = normalizeHref(linkDraft)
    if (!href) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run()
      setLinkOpen(false)
      return
    }
    const { empty } = editor.state.selection
    const onLink = editor.isActive("link")
    const done = !editor.can().setLink({ href })
      ? false
      : empty && !onLink
        ? editor.chain().focus().insertContent({ type: "text", text: linkDraft.trim(), marks: [{ type: "link", attrs: { href } }] }).run()
        : editor.chain().focus().extendMarkRange("link").setLink({ href }).run()
    if (!done) {
      // The address was refused (such as a script URL). Keep the row open and say so on the field.
      setLinkInvalid(true)
      linkInputRef.current?.focus()
      return
    }
    setLinkOpen(false)
  }

  const removeLink = () => {
    editor?.chain().focus().extendMarkRange("link").unsetLink().run()
    setLinkOpen(false)
  }

  actions.current.openLink = has("link") && groups.length ? openLink : undefined
  actions.current.focusToolbar = groups.length && editable ? () => toolButtons().find((b) => b.tabIndex === 0)?.focus() : undefined

  // Count and its announcement near the limit, as in Textarea.
  const length = state?.length ?? 0
  const remaining = maxLength === undefined ? undefined : maxLength - length
  const [announcement, setAnnouncement] = React.useState("")
  React.useEffect(() => {
    if (!showCount || remaining === undefined || maxLength === undefined || remaining > announceFrom(maxLength)) {
      setAnnouncement("")
      return
    }
    const timer = setTimeout(() => setAnnouncement(countLabel(remaining)), ANNOUNCE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [showCount, remaining, maxLength, countLabel])

  const [mac, setMac] = React.useState(false)
  React.useEffect(() => setMac(isMac()), [])

  const showToolbar = groups.length > 0 && !readOnly
  const [focused, setFocused] = React.useState(false)
  const [composing, setComposing] = React.useState(false)

  return (
    <div
      data-slot="rich-text-editor"
      data-disabled={disabled ? "" : undefined}
      data-readonly={readOnly ? "" : undefined}
      data-invalid={isInvalid ? "" : undefined}
      data-focused={focused ? "" : undefined}
      className={cn(rootClassName, className)}
      style={{ "--rich-text-min-height": `calc(${rows}lh + 2 * var(--spacing-sm))`, "--rich-text-max-height": maxRows ? `calc(${maxRows}lh + 2 * var(--spacing-sm))` : "none", ...style } as React.CSSProperties}
      {...props}
    >
      {showToolbar && (
        <TooltipGroup>
          <Toolbar
            id={toolbarId}
            aria-label={labels.toolbar}
            aria-controls={id}
            aria-disabled={disabled || undefined}
            data-slot="rich-text-editor-toolbar"
            className={toolbarClassName}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || event.keyCode === 229 || event.key !== "Escape") return
              event.preventDefault()
              editor?.commands.focus()
            }}
          >
            {groups.map((group, g) => (
              <React.Fragment key={g}>
                {g > 0 && <ToolbarSeparator data-slot="rich-text-editor-separator" className={separatorClassName} />}
                {group.map((tool) => {
                  const def = TOOLS[tool]
                  const Icon = def.icon
                  const label = labels[tool]
                  const keys = def.keys ? shortcut(def.keys, mac) : undefined
                  const isEnabled = isToolEnabled(tool)
                  const common = {
                    "data-slot": "rich-text-editor-tool",
                    "data-tool": tool,
                    "aria-label": label,
                    "aria-keyshortcuts": keys?.aria,
                    disabled: !isEnabled,
                    // Toolbar moves the one tab stop between enabled tools; a disabled tool never holds it.
                    tabIndex: -1,
                    // Prevented because a press on a toolbar button would otherwise move the caret and selection out of the text.
                    onMouseDown: (event: React.MouseEvent) => event.preventDefault(),
                  }
                  const pressed = tool === "link" ? (state?.active.link ?? false) || linkOpen : (state?.active[tool] ?? false)
                  const button = def.toggle ? (
                    <Toggle
                      {...common}
                      size="sm"
                      iconOnly
                      aria-label={label}
                      className={toolClassName}
                      pressed={pressed}
                      // Tooltip sets its own data-state (open or closed) on the button, and the pressed look reads on or off.
                      data-state={pressed ? "on" : "off"}
                      onPressedChange={() => {
                        if (!editor) return
                        if (tool === "link") return linkOpen ? closeLink() : openLink()
                        def.run?.(editor)
                      }}
                    >
                      <Icon size={16} />
                    </Toggle>
                  ) : (
                    <button
                      {...common}
                      type="button"
                      className={cn(toggleVariants({ size: "sm", iconOnly: true }), toolClassName)}
                      onClick={() => editor && def.run?.(editor)}
                    >
                      <Icon size={16} />
                    </button>
                  )
                  return (
                    <Tooltip key={tool} content={keys ? `${label}  ${keys.shown}` : label}>
                      {button}
                    </Tooltip>
                  )
                })}
              </React.Fragment>
            ))}
          </Toolbar>
        </TooltipGroup>
      )}
      {showToolbar && linkOpen && (
        <div data-slot="rich-text-editor-link" className={linkRowClassName}>
          <InputGroup size="sm" className="flex-1">
            <Input
              ref={linkInputRef}
              type="url"
              inputMode="url"
              aria-label={labels.linkUrl}
              placeholder={labels.linkPlaceholder}
              invalid={linkInvalid}
              value={linkDraft}
              onChange={(event) => {
                setLinkDraft(event.target.value)
                setLinkInvalid(false)
              }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing || event.keyCode === 229) return
                if (event.key === "Enter") {
                  event.preventDefault()
                  applyLink()
                } else if (event.key === "Escape") {
                  event.preventDefault()
                  closeLink()
                }
              }}
            />
            <InputGroupButton iconOnly aria-label={labels.applyLink} onClick={applyLink}>
              <IconCheck size={16} />
            </InputGroupButton>
            {state?.active.link && (
              <InputGroupButton iconOnly aria-label={labels.removeLink} onClick={removeLink}>
                <IconLinkOff size={16} />
              </InputGroupButton>
            )}
            <InputGroupButton iconOnly aria-label={labels.cancelLink} onClick={closeLink}>
              <IconX size={16} />
            </InputGroupButton>
          </InputGroup>
        </div>
      )}
      <div
        className="relative min-w-0"
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false)
          setComposing(false)
        }}
        onCompositionStart={() => setComposing(true)}
        onCompositionEnd={() => setComposing(false)}
      >
        {editor ? (
          <EditorContent editor={editor} />
        ) : (
          // Holds the height until the editor mounts on the client.
          <div aria-hidden="true" className={contentClassName} />
        )}
        {placeholder && !composing && (state?.empty ?? !html) && (
          <p aria-hidden="true" data-slot="rich-text-editor-placeholder" className={placeholderClassName}>
            {placeholder}
          </p>
        )}
      </div>
      {showCount && (
        <>
          <span data-slot="rich-text-editor-count" id={countId} className={countClassName}>
            {maxLength === undefined ? length : `${length} / ${maxLength}`}
          </span>
          <span data-slot="rich-text-editor-count-status" role="status" className="sr-only">
            {announcement}
          </span>
        </>
      )}
      {name && <input type="hidden" name={name} value={html} disabled={disabled} />}
    </div>
  )
}

export {
  RichTextEditor,
  DEFAULT_TOOLBAR as richTextDefaultToolbar,
  type RichTextEditorLabels,
  type RichTextEditorProps,
  type RichTextTool,
  type RichTextToolbarItem,
}
