import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, ElementRef, Injector, afterNextRender, afterRenderEffect, booleanAttribute, computed, effect, inject, input, model, numberAttribute, signal, untracked, viewChild } from "@angular/core"
import { Editor, Extension } from "@tiptap/core"
import { Plugin, PluginKey, Selection } from "@tiptap/pm/state"
import StarterKit from "@tiptap/starter-kit"
import IconCheck from "@tabler/icons-angular/icons/IconCheck"
import IconLinkOff from "@tabler/icons-angular/icons/IconLinkOff"
import IconX from "@tabler/icons-angular/icons/IconX"
import IconArrowBackUp from "@tabler/icons-angular/icons/IconArrowBackUp"
import IconArrowForwardUp from "@tabler/icons-angular/icons/IconArrowForwardUp"
import IconBlockquote from "@tabler/icons-angular/icons/IconBlockquote"
import IconBold from "@tabler/icons-angular/icons/IconBold"
import IconCode from "@tabler/icons-angular/icons/IconCode"
import IconH1 from "@tabler/icons-angular/icons/IconH1"
import IconH2 from "@tabler/icons-angular/icons/IconH2"
import IconH3 from "@tabler/icons-angular/icons/IconH3"
import IconItalic from "@tabler/icons-angular/icons/IconItalic"
import IconLink from "@tabler/icons-angular/icons/IconLink"
import IconList from "@tabler/icons-angular/icons/IconList"
import IconListNumbers from "@tabler/icons-angular/icons/IconListNumbers"
import IconSourceCode from "@tabler/icons-angular/icons/IconSourceCode"
import IconStrikethrough from "@tabler/icons-angular/icons/IconStrikethrough"
import IconUnderline from "@tabler/icons-angular/icons/IconUnderline"

import { FormPart } from "@/registry/werewolf/angular/lib/form"
import { Icon, type IconData } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Rest, type ClassValue } from "@/registry/werewolf/angular/lib/part"
import { Input, InputGroup, InputGroupButton } from "@/registry/werewolf/angular/ui/input"
import { Toggle, toggleVariants } from "@/registry/werewolf/angular/ui/toggle"
import { Toolbar, ToolbarSeparator } from "@/registry/werewolf/angular/ui/toolbar"
import { Tooltip, TooltipGroup } from "@/registry/werewolf/angular/ui/tooltip"
import { fieldHoverClassName, fieldSurfaceClassName } from "@/registry/werewolf/lib/field-surface"
import { cn } from "@/registry/werewolf/lib/utils"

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
  icon: IconData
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

const TEXT_FORMATS = ["bold", "italic", "underline", "strike", "code", "bulletList", "orderedList", "blockquote", "codeBlock", "link"] as const

/**
 * Formatted text with a toolbar: `<ww-rich-text-editor aria-label="Notes" [(value)]="html" />`, where the value is HTML
 * and "" is an empty document.
 */
@Component({
  selector: "ww-rich-text-editor",
  imports: [Icon, Input, InputGroup, InputGroupButton, Rest, Toggle, Toolbar, ToolbarSeparator, Tooltip, TooltipGroup],
  template: `
    <div
      #root
      data-slot="rich-text-editor"
      [attr.data-disabled]="disabled() ? '' : null"
      [attr.data-readonly]="readonly() ? '' : null"
      [attr.data-invalid]="showInvalid() ? '' : null"
      [attr.data-focused]="focused() ? '' : null"
      [class]="classes()"
      [style.--rich-text-min-height]="'calc(' + rows() + 'lh + 2 * var(--spacing-sm))'"
      [style.--rich-text-max-height]="maxRows() ? 'calc(' + maxRows() + 'lh + 2 * var(--spacing-sm))' : 'none'"
      [wwRest]="rest"
      (focusout)="left($event)"
    >
      @if (showToolbar()) {
        <div
          wwToolbar
          wwTooltipGroup
          data-slot="rich-text-editor-toolbar"
          [id]="toolbarId()"
          [attr.aria-label]="words().toolbar"
          [attr.aria-controls]="fieldId()"
          [attr.aria-disabled]="disabled() || null"
          [class]="toolbarClasses"
          (keydown)="toolbarKeydown($event)"
        >
          @for (group of groups(); track $index) {
            @if (!$first) {<div wwToolbarSeparator data-slot="rich-text-editor-separator" [class]="separatorClasses"></div>}
            @for (tool of group; track tool) {
              @if (tools[tool].toggle) {
                <button
                  wwToggle
                  data-slot="rich-text-editor-tool"
                  tabindex="-1"
                  size="sm"
                  iconOnly
                  [attr.data-tool]="tool"
                  [attr.aria-label]="words()[tool]"
                  [attr.aria-keyshortcuts]="keysOf(tool)?.aria ?? null"
                  [wwTooltip]="tipOf(tool)"
                  [disabled]="!isEnabled(tool)"
                  [pressed]="isPressed(tool)"
                  [class]="toolClasses"
                  (mousedown)="$event.preventDefault()"
                  (click)="run(tool, $event)"
                ><svg [wwIcon]="tools[tool].icon" size="16"></svg></button>
              } @else {
                <button
                  type="button"
                  data-slot="rich-text-editor-tool"
                  tabindex="-1"
                  [attr.data-tool]="tool"
                  [attr.aria-label]="words()[tool]"
                  [attr.aria-keyshortcuts]="keysOf(tool)?.aria ?? null"
                  [wwTooltip]="tipOf(tool)"
                  [disabled]="!isEnabled(tool)"
                  [class]="plainToolClasses"
                  (mousedown)="$event.preventDefault()"
                  (click)="run(tool, $event)"
                ><svg [wwIcon]="tools[tool].icon" size="16"></svg></button>
              }
            }
          }
        </div>
        @if (linkOpen()) {
          <div #linkRow data-slot="rich-text-editor-link" [class]="linkRowClasses">
            <div wwInputGroup size="sm" class="flex-1">
              <ww-input type="url" inputmode="url" [aria-label]="words().linkUrl" [placeholder]="words().linkPlaceholder" [invalid]="linkInvalid()" [value]="linkDraft()" (valueChange)="linkDraft.set($event); linkInvalid.set(false)" (keydown)="linkKeydown($event)" />
              <button wwInputGroupButton iconOnly [attr.aria-label]="words().applyLink" (click)="applyLink()"><svg [wwIcon]="IconCheck" size="16"></svg></button>
              @if (view()?.active?.link) {
                <button wwInputGroupButton iconOnly [attr.aria-label]="words().removeLink" (click)="removeLink()"><svg [wwIcon]="IconLinkOff" size="16"></svg></button>
              }
              <button wwInputGroupButton iconOnly [attr.aria-label]="words().cancelLink" (click)="closeLink()"><svg [wwIcon]="IconX" size="16"></svg></button>
            </div>
          </div>
        }
      }
      <div class="relative min-w-0" (focusin)="focused.set(true)" (focusout)="focused.set(false); composing.set(false)" (compositionstart)="composing.set(true)" (compositionend)="composing.set(false)">
        @if (editor()) {
          <div #place></div>
        } @else {
          <!-- Holds the height until the editor is made in the browser. -->
          <div aria-hidden="true" [class]="contentClasses()"></div>
        }
        @if (placeholder() && !composing() && (view()?.empty ?? !value())) {<p aria-hidden="true" data-slot="rich-text-editor-placeholder" [class]="placeholderClasses">{{ placeholder() }}</p>}
      </div>
      @if (showCount()) {
        <span [id]="countId" data-slot="rich-text-editor-count" [class]="countClasses">{{ maxlength() === undefined ? length() : length() + " / " + maxlength() }}</span>
        <span data-slot="rich-text-editor-count-status" role="status" class="sr-only">{{ announcement() }}</span>
      }
      @if (name(); as name) {<input type="hidden" [name]="name" [value]="value()" [disabled]="disabled()" />}
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RichTextEditor extends FormPart {
  /** The document as HTML: bind it with [(value)]. An empty document gives "", not an empty paragraph. */
  readonly value = model("")
  /** Hint shown while the document is empty. Not a label. */
  readonly placeholder = input<string>()
  /**
   * The toolbar buttons in order, with "|" for a line between groups. Only the formats in it can be applied, typed or
   * pasted. false hides the toolbar and allows every format through shortcuts.
   */
  readonly toolbar = input<RichTextToolbarItem[] | false>(richTextDefaultToolbar)
  /** Lines of text the editable area shows before it grows. Default 4. */
  readonly rows = input(4, { transform: numberAttribute })
  /** Lines after which the editable area scrolls instead of growing. */
  readonly maxRows = input<number>()
  readonly readonly = input(false, { transform: booleanAttribute })
  /** Puts the caret at the end of the document once it is on the page. */
  readonly autofocus = input(false, { transform: booleanAttribute })
  /** Limit on the number of characters of text (formatting not counted). Edits past it are refused. */
  readonly maxlength = input<number | undefined, unknown>(undefined, { transform: (value) => (value == null ? undefined : numberAttribute(value)) })
  /** Shows the number of characters at the bottom end, out of maxlength when it is set. */
  readonly showCount = input(false, { transform: booleanAttribute })
  /** What a screen reader hears near the limit. Defaults to "12 characters left". */
  readonly countLabel = input(defaultCountLabel)
  /** Names of the toolbar buttons and the link row, for a translated page. */
  readonly labels = input<RichTextEditorLabels>()
  /** Class of the editable area, such as a fixed height. class lands on the field box. */
  readonly contentClass = input<ClassValue>()

  private readonly generatedId = useId("rich-text")
  protected readonly fieldId = computed(() => this.id() ?? this.generatedId)
  protected readonly toolbarId = computed(() => `${this.fieldId()}_toolbar`)
  protected readonly countId = useId("rich-text-count")
  protected readonly words = computed(() => ({ ...DEFAULT_LABELS, ...this.labels() }))
  private readonly editable = computed(() => !this.disabled() && !this.readonly())

  protected readonly groups = computed(() => {
    const toolbar = this.toolbar()
    return toolbar === false ? [] : toolGroups(toolbar)
  })
  protected readonly showToolbar = computed(() => this.groups().length > 0 && !this.readonly())
  // The formats the document may hold. The editor is made again only when this list changes.
  private readonly formats = computed(
    () => {
      const tools = this.groups().flat()
      return [...TEXT_FORMATS, "heading1", "heading2", "heading3"].filter((format) => this.toolbar() === false || tools.includes(format as RichTextTool))
    },
    { equal: (a, b) => a.join() === b.join() },
  )

  protected readonly editor = signal<Editor | undefined>(undefined)
  // Counts transactions, so what the toolbar shows follows the document at once.
  private readonly revision = signal(0)
  private readonly labelIds = signal<string | null>(null)
  private emitted: string | undefined
  private readonly actions: EditorActions = {}
  protected readonly focused = signal(false)
  protected readonly composing = signal(false)
  private readonly mac = signal(false)

  protected readonly view = computed(() => {
    this.revision()
    const editor = this.editor()
    if (!editor) return null
    const tools = this.groups().flat()
    const read = (check: (tool: RichTextTool) => boolean) => Object.fromEntries(tools.map((tool) => [tool, check(tool)])) as Partial<Record<RichTextTool, boolean>>
    return {
      active: read((tool) => TOOLS[tool].active?.(editor) ?? false),
      enabled: read((tool) => TOOLS[tool].can?.(editor) ?? true),
      empty: editor.isEmpty,
      length: editor.state.doc.textContent.length,
    }
  })
  protected readonly length = computed(() => this.view()?.length ?? 0)
  protected readonly announcement = signal("")

  // The editable element carries the textbox role and every name and description, so it reads as one field.
  private readonly attributes = computed(() => {
    const attributes: Record<string, string | null> = {
      id: this.fieldId(),
      role: "textbox",
      "aria-multiline": "true",
      "data-slot": "rich-text-editor-content",
      class: this.contentClasses(),
      "aria-label": this.ariaLabel(),
      "aria-labelledby": this.ariaLabelledby() ?? this.labelIds(),
      "aria-describedby": [this.ariaDescribedby(), this.showCount() ? this.countId : null].filter(Boolean).join(" ") || null,
      "aria-invalid": this.showInvalid(),
      "aria-required": this.required() ? "true" : null,
      "aria-readonly": this.readonly() ? "true" : null,
      "aria-disabled": this.disabled() ? "true" : null,
      "aria-placeholder": this.placeholder() ?? null,
      "aria-controls": this.groups().length && this.editable() ? this.toolbarId() : null,
    }
    return Object.fromEntries(Object.entries(attributes).filter((entry): entry is [string, string] => entry[1] !== null))
  })

  private readonly root = viewChild.required<ElementRef<HTMLElement>>("root")
  private readonly place = viewChild<ElementRef<HTMLElement>>("place")
  private readonly linkRow = viewChild<ElementRef<HTMLElement>>("linkRow")
  private readonly injector = inject(Injector)
  private readonly page = inject(DOCUMENT)

  protected readonly linkOpen = signal(false)
  protected readonly linkDraft = signal("")
  protected readonly linkInvalid = signal(false)

  protected readonly classes = computed(() => cn(richTextEditorClassName, this.class()))
  protected readonly contentClasses = computed(() => cn(richTextContentClassName, this.contentClass()))
  protected readonly toolbarClasses = richTextToolbarClassName
  protected readonly separatorClasses = richTextSeparatorClassName
  protected readonly toolClasses = richTextToolClassName
  protected readonly plainToolClasses = cn(toggleVariants({ size: "sm", iconOnly: true }), richTextToolClassName)
  protected readonly linkRowClasses = richTextLinkRowClassName
  protected readonly placeholderClasses = richTextPlaceholderClassName
  protected readonly countClasses = richTextCountClassName
  protected readonly tools = TOOLS
  protected readonly IconCheck = IconCheck
  protected readonly IconLinkOff = IconLinkOff
  protected readonly IconX = IconX

  constructor() {
    super()
    inject(DestroyRef).onDestroy(() => this.editor()?.destroy())
    afterNextRender(() => this.mac.set(isMac()))
    effect(() => {
      const shown = this.showToolbar() && this.editable()
      this.actions.openLink = shown && this.formats().includes("link") ? () => this.openLink() : undefined
      this.actions.focusToolbar = shown ? () => this.toolButtons().find((button) => button.tabIndex === 0)?.focus() : undefined
    })
    // Made in the browser, and again when the toolbar allows other formats.
    afterRenderEffect(() => {
      const formats = this.formats()
      untracked(() => this.build(formats))
    })
    afterRenderEffect((onCleanup) => {
      const editor = this.editor()
      const place = this.place()?.nativeElement
      if (!editor || !place) return
      editor.mount(place)
      onCleanup(() => {
        if (!editor.isDestroyed) editor.unmount()
      })
    })
    // A value that changed outside the editor replaces the document.
    afterRenderEffect(() => {
      const next = this.value() ?? ""
      const editor = this.editor()
      if (!editor || next === this.emitted || next === htmlOf(editor)) return
      untracked(() => this.replace(editor, next))
    })
    afterRenderEffect(() => {
      const editable = this.editable()
      const editor = this.editor()
      if (!editable) this.linkOpen.set(false)
      if (editor && editor.isEditable !== editable) untracked(() => editor.setEditable(editable, false))
    })
    afterRenderEffect(() => {
      const attributes = this.attributes()
      const editor = this.editor()
      if (editor && !editor.isDestroyed) untracked(() => editor.setOptions({ editorProps: { ...editor.options.editorProps, attributes } }))
    })
    // A <label for> does not name or focus an editable div on its own. Without an aria name, the labels that point at
    // the id name the field, and a press on them focuses it, as with a native control (FieldLabel inside a Field).
    afterRenderEffect((onCleanup) => {
      const editor = this.editor()
      const id = this.fieldId()
      if (!editor || this.ariaLabel() || this.ariaLabelledby()) return this.labelIds.set(null)
      const labels = [...this.page.querySelectorAll("label")].filter((label) => label.htmlFor === id)
      this.labelIds.set(labels.map((label, index) => (label.id ||= `${id}_label${index || ""}`)).join(" ") || null)
      const focus = () => editor.commands.focus()
      labels.forEach((label) => label.addEventListener("click", focus))
      onCleanup(() => labels.forEach((label) => label.removeEventListener("click", focus)))
    })
    effect((onCleanup) => {
      const max = this.maxlength()
      const left = max === undefined ? undefined : max - this.length()
      if (!this.showCount() || max === undefined || left === undefined || left > announceFrom(max)) {
        this.announcement.set("")
        return
      }
      const timer = setTimeout(() => this.announcement.set(this.countLabel()(left)), ANNOUNCE_DELAY_MS)
      onCleanup(() => clearTimeout(timer))
    })
  }

  private build(formats: readonly string[]) {
    // A toolbar change makes the editor again; it keeps what was typed.
    this.editor()?.destroy()
    const on = (format: string) => (formats.includes(format) ? {} : false)
    const lists = formats.includes("bulletList") || formats.includes("orderedList") ? {} : false
    const levels = ([1, 2, 3] as const).filter((level) => formats.includes(`heading${level}`))
    const editor = new Editor({
      element: null,
      editable: this.editable(),
      autofocus: this.autofocus() ? "end" : false,
      content: this.value() ?? "",
      editorProps: { attributes: this.attributes() },
      extensions: [
        StarterKit.configure({
          bold: on("bold"),
          italic: on("italic"),
          underline: on("underline"),
          strike: on("strike"),
          code: on("code"),
          bulletList: on("bulletList"),
          orderedList: on("orderedList"),
          listItem: lists,
          listKeymap: lists,
          blockquote: on("blockquote"),
          codeBlock: on("codeBlock"),
          heading: levels.length ? { levels } : false,
          horizontalRule: false,
          link: formats.includes("link") ? { openOnClick: false, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: "noopener noreferrer nofollow", target: null } } : false,
        }),
        maxLengthExtension(() => this.maxlength()),
        shortcutsExtension(this.actions),
      ],
      onTransaction: () => this.revision.update((count) => count + 1),
      onUpdate: ({ editor }) => {
        this.emitted = htmlOf(editor)
        this.value.set(this.emitted)
      },
    })
    this.editor.set(editor)
  }

  // Replaces the document without a history step and without reporting it back.
  private replace(editor: Editor, html: string) {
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
    this.emitted = html
  }

  private toolButtons() {
    return [...this.root().nativeElement.querySelectorAll<HTMLButtonElement>('[data-slot="rich-text-editor-tool"]')].filter((button) => !button.disabled)
  }
  protected isEnabled(tool: RichTextTool) {
    return this.editable() && (this.view()?.enabled[tool] ?? (this.editor() !== undefined && !TOOLS[tool].can))
  }
  protected isPressed(tool: RichTextTool) {
    return (tool === "link" && this.linkOpen()) || Boolean(this.view()?.active[tool])
  }
  protected keysOf(tool: RichTextTool) {
    const { keys } = TOOLS[tool]
    return keys && shortcut(keys, this.mac())
  }
  protected tipOf(tool: RichTextTool) {
    const keys = this.keysOf(tool)
    return keys ? `${this.words()[tool]}  ${keys.shown}` : this.words()[tool]
  }

  // The tool's pressed state comes from the document, not from the press.
  protected run(tool: RichTextTool, event: Event) {
    event.preventDefault()
    const editor = this.editor()
    if (!editor) return
    if (tool !== "link") TOOLS[tool].run?.(editor)
    else if (this.linkOpen()) this.closeLink()
    else this.openLink()
  }
  protected toolbarKeydown(event: KeyboardEvent) {
    if (event.isComposing || event.keyCode === 229 || event.key !== "Escape") return
    event.preventDefault()
    this.editor()?.commands.focus()
  }
  protected left(event: FocusEvent) {
    if (!this.root().nativeElement.contains(event.relatedTarget as Node | null)) this.leave()
  }
  focus() {
    this.editor()?.commands.focus()
  }

  // The link row: an address field under the toolbar, for the selection or the link at the caret.
  private focusLinkInput() {
    this.linkRow()?.nativeElement.querySelector("input")?.focus()
  }
  private openLink() {
    const editor = this.editor()
    if (!editor?.isEditable) return
    this.linkDraft.set((editor.getAttributes("link")["href"] as string | undefined) ?? "")
    this.linkInvalid.set(false)
    this.linkOpen.set(true)
    afterNextRender(() => this.focusLinkInput(), { injector: this.injector })
  }
  protected closeLink() {
    this.linkOpen.set(false)
    this.focus()
  }
  protected applyLink() {
    const editor = this.editor()
    if (!editor) return
    const href = normalizeHref(this.linkDraft())
    if (!href) return this.removeLink()
    const chain = editor.chain().focus()
    const done = !editor.can().setLink({ href })
      ? false
      : editor.state.selection.empty && !editor.isActive("link")
        ? chain.insertContent({ type: "text", text: this.linkDraft().trim(), marks: [{ type: "link", attrs: { href } }] }).run()
        : chain.extendMarkRange("link").setLink({ href }).run()
    if (done) return this.linkOpen.set(false)
    // The address was refused (such as a script URL). Keep the row open and say so on the field.
    this.linkInvalid.set(true)
    this.focusLinkInput()
  }
  protected removeLink() {
    this.editor()?.chain().focus().extendMarkRange("link").unsetLink().run()
    this.linkOpen.set(false)
  }
  protected linkKeydown(event: KeyboardEvent) {
    if (event.isComposing || event.keyCode === 229) return
    if (event.key !== "Enter" && event.key !== "Escape") return
    event.preventDefault()
    if (event.key === "Enter") this.applyLink()
    else this.closeLink()
  }
}
