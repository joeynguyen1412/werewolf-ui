import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, ElementRef, TemplateRef, afterNextRender, afterRenderEffect, booleanAttribute, computed, contentChild, effect, inject, input, linkedSignal, model, numberAttribute, output, signal, viewChild } from "@angular/core"
import { outputFromObservable } from "@angular/core/rxjs-interop"
import IconCircleCheck from "@tabler/icons-angular/icons/IconCircleCheck"
import IconRefresh from "@tabler/icons-angular/icons/IconRefresh"
import IconUpload from "@tabler/icons-angular/icons/IconUpload"
import IconX from "@tabler/icons-angular/icons/IconX"
import { Subject } from "rxjs"
import { cva } from "class-variance-authority"

import { isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { FormPart } from "@/registry/werewolf/angular/lib/form"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { MarkSwap } from "@/registry/werewolf/angular/lib/mark-swap"
import { Rest } from "@/registry/werewolf/angular/lib/part"
import { useInitial } from "@/registry/werewolf/angular/lib/presence"
import { Reveal, withLeaving } from "@/registry/werewolf/angular/lib/reveal"
import {
  attachmentPreviewBodyClassName,
  attachmentPreviewErrorClassName,
  attachmentPreviewIconFor,
  attachmentPreviewImageClassName,
  attachmentPreviewMetaClassName,
  attachmentPreviewNameClassName,
  attachmentPreviewRootClassName,
  attachmentPreviewThumbnailClassName,
  formatFileSize,
} from "@/registry/werewolf/angular/ui/attachment-preview"
import { Button, buttonVariants } from "@/registry/werewolf/angular/ui/button"
import { Progress } from "@/registry/werewolf/angular/ui/progress"
import { cn } from "@/registry/werewolf/lib/utils"

export type FileUploadStatus = "uploading" | "done" | "error"

export type FileUploadItem = {
  /** A stable key for the row. */
  id: string
  /** The picked file. Left out for files that are already on the server. */
  file?: File
  name: string
  /** The MIME type, which picks the icon. */
  type?: string
  /** The size in bytes. */
  size?: number
  /** A thumbnail URL for an image. */
  src?: string
  /** Left out: the file is picked but not sent yet. */
  status?: FileUploadStatus
  /** Upload progress from 0 to 100 while uploading; null for an unknown length. */
  progress?: number | null
  /** Shown in the row of a failed upload or a rejected file. */
  error?: string
  /** Set on files turned down by accept or maxSize. They can be removed but not retried, because the same file would be turned down again. */
  rejected?: boolean
}

export type FileUploadLabels = {
  /** The dropzone's main line; {browse} marks where the browse button goes. Default "Drop files here or {browse}". */
  prompt?: string
  /** The words on the browse button. Default "Browse files". */
  browse?: string
  /** The list's name. Default "Files". */
  list?: string
  /** {name} is the file name. */
  remove?: string
  retry?: string
  uploading?: string
  done?: string
  /** Shown on a file over maxSize. Can use {name} and {size} (maxSize formatted). Default "Larger than {size}". */
  tooLarge?: string
  /** Shown on a file accept turns down. Can use {name} and {accept}. Default "Not an accepted file type". */
  wrongType?: string
  /** Announced for each turned-down file. {name} and {error}. Default "{name}, {error}". */
  rejected?: string
  /** {max} is maxFiles. */
  tooMany?: string
}

export const defaultFileUploadLabels: Required<FileUploadLabels> = {
  prompt: "Drop files here or {browse}",
  browse: "Browse files",
  list: "Files",
  remove: "Remove {name}",
  retry: "Retry {name}",
  uploading: "Uploading {name}",
  done: "Uploaded",
  tooLarge: "Larger than {size}",
  wrongType: "Not an accepted file type",
  tooMany: "You can add up to {max} files",
  rejected: "{name}, {error}",
}

export const fillFileUploadLabel = (template: string, words: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => (key in words ? String(words[key]) : match))

/** Whether a file matches an accept string such as "image/*,.pdf", as the browser's picker reads it. */
export function fileMatchesAccept(file: { name: string; type?: string }, accept: string | undefined): boolean {
  if (!accept) return true
  const name = file.name.toLowerCase()
  const type = (file.type ?? "").toLowerCase()
  return accept
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) => {
      if (rule.startsWith(".")) return name.endsWith(rule)
      if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1))
      return type === rule
    })
}

let nextId = 0

export const newFileUploadId = () => `file-${Date.now().toString(36)}-${(nextId++).toString(36)}`

// Token bindings mirror components/file-upload.spec.json. A dashed dropzone with an upload icon, a prompt, the
// limits and a browse button. The real file input sits in a label inside it, so a click, Enter or Space opens the
// picker and the focus ring shows on the dropzone. The hint sits outside the label so it is read once, as a description. Picked files list below as tiles that reuse AttachmentPreview's layout.
export const fileUploadDropzoneVariants = cva(
  [
    "relative flex flex-col items-center justify-center text-center font-sans",
    "rounded-container border border-dashed border-border-control bg-background-sunken text-text-primary",
    "cursor-pointer transition-[border-color,background-color] duration-fast ease-standard",
    "hover:overlay-hover has-focus-visible:focus-ring",
    "data-dragging:border-border-info data-dragging:bg-background-info",
    "data-invalid:border-border-danger",
    "data-disabled:pointer-events-none data-disabled:bg-transparent data-disabled:text-text-disabled data-disabled:[&_svg]:text-icon-disabled",
  ],
  {
    variants: {
      size: {
        sm: "gap-xs p-md text-sm",
        md: "gap-sm p-lg text-sm",
        lg: "gap-md p-xl text-md",
      },
    },
    defaultVariants: { size: "md" },
  },
)

// The icon circle is a fixed 32, 40 or 48px on purpose: it is an illustration, not a control, so it stays outside the
// density-driven size-element-* scale. The icon inside is 16px at every size.
export const fileUploadIconVariants = cva(
  "flex shrink-0 items-center justify-center rounded-full bg-background-well text-icon-secondary",
  { variants: { size: { sm: "size-8", md: "size-10", lg: "size-12" } }, defaultVariants: { size: "md" } },
)

export const FILE_UPLOAD_BUTTON_SIZES = { sm: "sm", md: "sm", lg: "md" } as const

export const fileUploadLabelVariants = cva("flex cursor-pointer flex-col items-center", {
  variants: { size: { sm: "gap-xs", md: "gap-sm", lg: "gap-md" } },
  defaultVariants: { size: "md" },
})

export const fileUploadRootClassName = "flex w-full flex-col gap-sm"

export const fileUploadHintClassName = "text-xs text-text-secondary in-data-disabled:text-text-disabled"

export const fileUploadInputClassName = "sr-only"

export const fileUploadErrorClassName = "text-xs text-text-danger"

export const fileUploadListClassName = "flex flex-col"

// The list, its rows and the error open their own space, so what sits below moves with them. Each row is in a tag of its
// own, so to CSS it is always a first child, and the list says which one is.
export const fileUploadRevealClassName = "-mt-sm *:pt-sm"

export const fileUploadRowRevealClassName = "*:pt-xs"

export const fileUploadItemClassName = cn(attachmentPreviewRootClassName, "w-full")

export const fileUploadDoneClassName =
  "flex shrink-0 items-center text-text-success transition-opacity duration-fast ease-standard not-data-initial:starting:opacity-0"

// Holds the check's place while the file uploads, so the name keeps its width.
export const fileUploadDoneSlotClassName = "flex size-icon-md shrink-0 items-center"

// Button's own disabled look, for the browse span, which is not a control.
export const fileUploadBrowseDisabledClassName =
  "pointer-events-none border-transparent bg-background-disabled bg-none shadow-none inset-shadow-none text-text-disabled [&_svg]:text-icon-disabled"

/** One file of the list. */
@Component({
  selector: "ww-file-upload-row",
  imports: [Button, Icon, MarkSwap, Progress, Reveal],
  template: `
    @let file = item();
    <ww-reveal as="li" data-slot="file-upload-row" [open]="open()" [arrives]="arrives()" [class]="first() ? null : revealClasses" (closed)="closed.emit()">
      <div data-slot="file-upload-item" data-initial="true" [attr.data-status]="file.status ?? 'idle'" [attr.data-uploading]="uploading() || null" [attr.data-invalid]="failed() || null" [class]="itemClasses">
        <span data-slot="file-upload-thumbnail" [class]="thumbnailClasses">@if (file.src) {<img data-slot="file-upload-image" [src]="file.src" alt="" [class]="imageClasses" />} @else {<svg [wwIcon]="icon()" size="20" aria-hidden="true"></svg>}</span>
        <div data-slot="file-upload-body" [class]="bodyClasses">
          <span data-slot="file-upload-name" [class]="nameClasses">{{ file.name }}</span>
          @if (line(); as line) {
            <span [wwMarkSwap]="line" class="min-h-4" markClass="*:min-w-0 *:flex-1">
              <ng-template let-mark>
                @switch (mark) {
                  @case ("error") {<span [id]="errorId" data-slot="file-upload-item-error" [class]="errorClasses">{{ item().error }}</span>}
                  @case ("progress") {<ww-progress size="sm" [value]="item().progress ?? null" [aria-label]="label('uploading')" />}
                  @default {<span data-slot="file-upload-meta" [class]="metaClasses">{{ formatSize()(item().size ?? 0) }}</span>}
                }
              </ng-template>
            </span>
          }
        </div>
        @if (uploading() || done()) {
          <span data-slot="file-upload-done-slot" [class]="doneSlotClasses">
            @if (done()) {
              <span data-slot="file-upload-done" [attr.data-initial]="doneInitially() || null" [class]="doneClasses"><svg [wwIcon]="IconCircleCheck" size="16" aria-hidden="true"></svg><span class="sr-only">{{ words().done }}</span></span>
            }
          </span>
        }
        @if (failed() && retries()) {
          <button wwButton data-slot="file-upload-retry" size="sm" variant="ghost" iconOnly [disabled]="disabled()" [attr.aria-label]="label('retry')" [attr.aria-describedby]="describedBy()" class="shrink-0" (click)="retry.emit()"><svg [wwIcon]="IconRefresh" size="16" aria-hidden="true"></svg></button>
        }
        <button wwButton data-slot="file-upload-remove" size="sm" variant="ghost" iconOnly [disabled]="disabled()" [attr.aria-label]="label('remove')" [attr.aria-describedby]="describedBy()" class="shrink-0" (click)="remove.emit()"><svg [wwIcon]="IconX" size="16" aria-hidden="true"></svg></button>
      </div>
    </ww-reveal>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class FileUploadRow {
  readonly item = input.required<FileUploadItem>()
  readonly open = input.required<boolean>()
  readonly arrives = input.required<boolean>()
  readonly first = input.required<boolean>()
  readonly words = input.required<Required<FileUploadLabels>>()
  readonly disabled = input.required<boolean>()
  readonly formatSize = input.required<(bytes: number) => string>()
  /** The upload can be tried again. */
  readonly retries = input.required<boolean>()
  /** The retry button of a failed upload was pressed. */
  readonly retry = output<void>()
  /** The remove button was pressed. */
  readonly remove = output<void>()
  readonly closed = output<void>()

  protected readonly errorId = useId("file-upload-item-error")
  protected readonly failed = computed(() => this.item().status === "error")
  protected readonly uploading = computed(() => this.item().status === "uploading")
  protected readonly done = computed(() => this.item().status === "done")
  protected readonly doneInitially = useInitial(this.done)
  protected readonly line = computed(() => (this.failed() ? "error" : this.uploading() ? "progress" : this.item().size !== undefined ? "size" : undefined))
  protected readonly icon = computed(() => attachmentPreviewIconFor(this.item().type, this.item().name))
  protected readonly describedBy = computed(() => (this.failed() && this.item().error ? this.errorId : null))
  protected readonly revealClasses = fileUploadRowRevealClassName
  protected readonly itemClasses = fileUploadItemClassName
  protected readonly doneClasses = fileUploadDoneClassName
  protected readonly doneSlotClasses = fileUploadDoneSlotClassName
  protected readonly thumbnailClasses = attachmentPreviewThumbnailClassName
  protected readonly imageClasses = attachmentPreviewImageClassName
  protected readonly bodyClasses = attachmentPreviewBodyClassName
  protected readonly nameClasses = attachmentPreviewNameClassName
  protected readonly errorClasses = attachmentPreviewErrorClassName
  protected readonly metaClasses = attachmentPreviewMetaClassName
  protected readonly IconCircleCheck = IconCircleCheck
  protected readonly IconRefresh = IconRefresh
  protected readonly IconX = IconX

  protected label(name: "uploading" | "retry" | "remove") {
    return fillFileUploadLabel(this.words()[name], { name: this.item().name })
  }
}

/**
 * Files to send, picked or dropped, with how each upload goes: `<ww-file-upload multiple [(value)]="files" (filesAdd)="upload($event)" />`.
 * It keeps the list; your app sends the files and sets the status and progress of each item.
 */
@Component({
  selector: "ww-file-upload",
  imports: [FileUploadRow, Icon, NgTemplateOutlet, Rest, Reveal],
  template: `
    @let line = hintTemplate() ?? hint();
    @let problem = errorTemplate() ?? error();
    <div data-slot="file-upload" [attr.data-size]="size()" [attr.data-dragging]="dragging() || null" [attr.data-disabled]="disabled() || null" [attr.data-invalid]="showInvalid()" [class]="classes()" [wwRest]="rest">
      <!-- The padding and the hint open the picker too; the keyboard reaches the file input inside. -->
      <div
        data-slot="file-upload-dropzone"
        [attr.data-dragging]="dragging() || null"
        [attr.data-invalid]="showInvalid()"
        [attr.data-disabled]="disabled() || null"
        [class]="dropzoneClasses()"
        (click)="press($event)"
        (dragenter)="dragenter($event)"
        (dragover)="dragover($event)"
        (dragleave)="dragleave()"
        (drop)="drop($event)"
      >
        <label data-slot="file-upload-label" [class]="labelClasses()">
          <input
            #input
            data-slot="file-upload-input"
            type="file"
            [attr.id]="inputId() ?? id()"
            [attr.name]="name()"
            [attr.accept]="accept()"
            [multiple]="multiple()"
            [disabled]="disabled()"
            [required]="required() && !items().length"
            [attr.aria-invalid]="showInvalid()"
            [attr.aria-label]="ariaLabel()"
            [attr.aria-labelledby]="ariaLabelledby()"
            [attr.aria-describedby]="describedBy()"
            [class]="inputClasses"
            (keydown)="keydown($event)"
            (change)="picked()"
            (blur)="leave()"
          />
          <span data-slot="file-upload-icon" aria-hidden="true" [class]="iconClasses()"><svg [wwIcon]="IconUpload" size="16"></svg></span>
          <span data-slot="file-upload-prompt" class="flex flex-wrap items-center justify-center gap-xs">
            @if (prompt().before) {<span>{{ prompt().before }}</span>}
            <!-- Styled as a Button, but a span: the whole label opens the picker and holds the input's name. It is not a
                 control, so it carries data-disabled (not aria-disabled) and takes Button's disabled look. -->
            <span data-slot="file-upload-browse" [attr.data-disabled]="disabled() || null" [class]="browseClasses()">{{ words().browse }}</span>
            @if (prompt().after) {<span>{{ prompt().after }}</span>}
          </span>
        </label>
        @if (line) {<span [id]="hintId" data-slot="file-upload-hint" [class]="hintClasses">@if (isTemplate(line)) {<ng-container [ngTemplateOutlet]="line" />} @else {{{ line }}}</span>}
      </div>
      <ww-reveal [open]="!!problem || !!notice()" [class]="revealClasses">
        <p [id]="errorId" data-slot="file-upload-error" [attr.role]="notice() && !problem ? 'alert' : null" [class]="errorClasses">@if (isTemplate(problem)) {<ng-container [ngTemplateOutlet]="problem" />} @else {{{ problem || notice() }}}</p>
      </ww-reveal>
      <ww-reveal [open]="items().length > 0" [class]="revealClasses" (closed)="rows.set([])">
        <ul [id]="listId" data-slot="file-upload-list" [attr.aria-label]="words().list" [class]="listClasses" (focusin)="onListFocusin($event)" (focusout)="onListFocusout($event)">
          @for (item of rows(); track item.id) {
            <ww-file-upload-row [item]="item" [open]="isLive(item.id)" [arrives]="wasOpen" [first]="$first" [words]="words()" [disabled]="disabled()" [formatSize]="formatSize()" [retries]="retries.observed && !item.rejected" (retry)="retries.next(item)" (remove)="removeItem(item)" (closed)="forget(item.id)" />
          }
        </ul>
      </ww-reveal>
      <span data-slot="file-upload-status" role="status" class="sr-only">{{ announcement() }}</span>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FileUpload extends FormPart {
  /** The files: bind them with [(value)]. */
  readonly value = model<FileUploadItem[]>([])
  /** File types, as on the input: "image/*,.pdf". */
  readonly accept = input<string>()
  /** The largest file in bytes. */
  readonly maxSize = input<number | undefined, unknown>(undefined, { transform: (value) => (value === undefined ? undefined : numberAttribute(value)) })
  /** The most files in the list. */
  readonly maxFiles = input<number | undefined, unknown>(undefined, { transform: (value) => (value === undefined ? undefined : numberAttribute(value)) })
  /** Allows picking more than one file. Default false. */
  readonly multiple = input(false, { transform: booleanAttribute })
  /** Shown under the dropzone and read with it. An <ng-template #error> takes richer content. */
  readonly error = input<Content>()
  /** A line under the prompt, such as the types and the size limit. An <ng-template #hint> takes richer content. */
  readonly hint = input<Content>()
  /** The size in bytes. */
  readonly size = input<"sm" | "md" | "lg">("md")
  /** The input's id, for a Label. */
  readonly inputId = input<string>()
  readonly formatSize = input(formatFileSize)
  readonly labels = input<FileUploadLabels>()
  /** Shown under the dropzone and read with it. */
  readonly errorTemplate = contentChild("error", { read: TemplateRef, descendants: false })
  /** A line under the prompt, such as the types and the size limit. */
  readonly hintTemplate = contentChild("hint", { read: TemplateRef, descendants: false })

  /** The files that were just added and passed accept, maxSize and maxFiles: send them. */
  readonly filesAdd = output<FileUploadItem[]>()
  /** The remove button of a file was pressed. The file leaves the value by itself. */
  readonly remove = output<FileUploadItem>()
  protected readonly retries = new Subject<FileUploadItem>()
  /** The retry button of a failed upload was pressed. It shows only with a listener. */
  readonly retry = outputFromObservable(this.retries)

  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>("input")
  protected readonly items = computed(() => this.value() ?? [])
  // The rows to draw: the files, with the ones that are leaving kept in place until their Reveal has closed.
  protected readonly rows = linkedSignal<FileUploadItem[], FileUploadItem[]>({ source: this.items, computation: (next, previous) => withLeaving(previous?.value ?? next, next, (item) => item.id) })
  // Whether the list was open before the latest change, read as a row first draws: a row that joins an open list grows
  // in, and the rows of a list that opens with them arrive with it.
  protected wasOpen = false
  protected readonly dragging = signal(false)
  private dragDepth = 0
  private focusedRow: Element | null = null
  protected readonly notice = signal<string | null>(null)
  // Turned-down files are announced here, since their error only shows inside the list.
  protected readonly announcement = signal("")
  protected readonly hintId = useId("file-upload-hint")
  protected readonly errorId = useId("file-upload-error")
  protected readonly listId = useId("file-upload-list")
  protected readonly words = computed(() => ({ ...defaultFileUploadLabels, ...this.labels() }))
  protected readonly prompt = computed(() => {
    const [before, after = ""] = this.words().prompt.split("{browse}", 2)
    return { before, after }
  })
  protected readonly describedBy = computed(
    () =>
      [
        this.ariaDescribedby(),
        this.hintTemplate() || this.hint() ? this.hintId : null,
        this.errorTemplate() || this.error() || this.notice() ? this.errorId : null,
        this.items().length > 0 ? this.listId : null,
      ]
        .filter(Boolean)
        .join(" ") || null,
  )
  protected readonly classes = computed(() => cn(fileUploadRootClassName, this.class()))
  protected readonly dropzoneClasses = computed(() => fileUploadDropzoneVariants({ size: this.size() }))
  protected readonly labelClasses = computed(() => fileUploadLabelVariants({ size: this.size() }))
  protected readonly iconClasses = computed(() => fileUploadIconVariants({ size: this.size() }))
  protected readonly browseClasses = computed(() => cn(buttonVariants({ variant: "secondary", size: FILE_UPLOAD_BUTTON_SIZES[this.size()] }), this.disabled() && fileUploadBrowseDisabledClassName))
  protected readonly inputClasses = fileUploadInputClassName
  protected readonly hintClasses = fileUploadHintClassName
  protected readonly errorClasses = fileUploadErrorClassName
  protected readonly listClasses = fileUploadListClassName
  protected readonly revealClasses = fileUploadRevealClassName
  protected readonly isTemplate = isTemplate
  protected readonly IconUpload = IconUpload

  constructor() {
    super()
    const { defaultView } = inject(DOCUMENT)
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      if (!defaultView) return
      // Prevent browser file navigation when a drag misses the dropzone or hits a disabled one.
      const guard = (event: DragEvent) => {
        if (event.defaultPrevented || !event.dataTransfer?.types.includes("Files")) return
        event.preventDefault()
        if (event.type === "dragover") event.dataTransfer.dropEffect = "none"
      }
      defaultView.addEventListener("dragover", guard)
      defaultView.addEventListener("drop", guard)
      destroyRef.onDestroy(() => {
        defaultView.removeEventListener("dragover", guard)
        defaultView.removeEventListener("drop", guard)
      })
    })
    afterRenderEffect(() => {
      this.wasOpen = this.items().length > 0
      if (!this.focusedRow || (this.focusedRow.isConnected && !this.focusedRow.closest("[inert]"))) return
      this.focusedRow = null
      if (!this.disabled()) this.focus()
    })
    effect(() => {
      if (this.disabled()) this.stopDragging()
    })
  }

  protected onListFocusin(event: FocusEvent) {
    this.focusedRow = (event.target as Element).closest('[data-slot="file-upload-row"]')
  }
  protected onListFocusout(event: FocusEvent) {
    const next = event.relatedTarget as Node | null
    if (this.focusedRow && (next ? !this.focusedRow.contains(next) : this.focusedRow.isConnected && !this.focusedRow.closest("[inert]"))) {
      this.focusedRow = null
    }
  }

  /** Moves focus to the file input. */
  focus(options?: FocusOptions) {
    this.inputRef().nativeElement.focus(options)
  }

  protected isLive(id: string) {
    return this.items().some((item) => item.id === id)
  }
  protected forget(id: string) {
    this.rows.update((rows) => rows.filter((item) => item.id !== id))
  }

  private addFiles(files: File[]) {
    if (this.disabled() || files.length === 0) return
    const [multiple, maxFiles, maxSize, accept, words] = [this.multiple(), this.maxFiles(), this.maxSize(), this.accept(), this.words()]
    const picked = multiple ? files : files.slice(0, 1)
    const room = maxFiles === undefined ? Infinity : Math.max(0, maxFiles - (multiple ? this.items().length : 0))
    const kept = picked.slice(0, room)
    this.notice.set(kept.length < picked.length && maxFiles !== undefined ? fillFileUploadLabel(words.tooMany, { max: maxFiles }) : null)
    const added: FileUploadItem[] = kept.map((file) => {
      const base = { id: newFileUploadId(), file, name: file.name, type: file.type || undefined, size: file.size }
      if (!fileMatchesAccept(file, accept)) return { ...base, status: "error", rejected: true, error: fillFileUploadLabel(words.wrongType, { name: file.name, accept: accept ?? "" }) }
      if (maxSize !== undefined && file.size > maxSize) return { ...base, status: "error", rejected: true, error: fillFileUploadLabel(words.tooLarge, { name: file.name, size: this.formatSize()(maxSize) }) }
      return base
    })
    const message = added
      .filter((item) => item.rejected)
      .map((item) => fillFileUploadLabel(words.rejected, { name: item.name, error: item.error ?? "" }))
      .join(". ")
    // The same words again would not change the status, so readers would stay silent. A trailing no-break space,
    // toggled on each repeat, changes the text without changing what is read.
    this.announcement.update((last) => (message && last === message ? `${message}\u00a0` : message))
    if (added.length === 0) return
    this.value.set(multiple ? [...this.items(), ...added] : added)
    const accepted = added.filter((item) => !item.rejected)
    if (accepted.length > 0) this.filesAdd.emit(accepted)
  }

  protected removeItem(item: FileUploadItem) {
    this.announcement.set("")
    this.remove.emit(item)
    this.value.set(this.items().filter((other) => other.id !== item.id))
    this.notice.set(null)
    this.focus()
  }

  private stopDragging() {
    this.dragDepth = 0
    this.dragging.set(false)
  }
  protected dragenter(event: DragEvent) {
    if (this.disabled() || !event.dataTransfer?.types.includes("Files")) return
    event.preventDefault()
    this.dragDepth += 1
    this.dragging.set(true)
  }
  protected dragover(event: DragEvent) {
    if (this.disabled()) return
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy"
  }
  protected dragleave() {
    this.dragDepth = Math.max(0, this.dragDepth - 1)
    if (this.dragDepth === 0) this.dragging.set(false)
  }
  protected drop(event: DragEvent) {
    event.preventDefault()
    this.stopDragging()
    this.addFiles(Array.from(event.dataTransfer?.files ?? []))
  }

  // The padding and the hint open the picker too; the label already does on its own.
  protected press(event: MouseEvent) {
    if (!(event.target as Element).closest("label")) this.inputRef().nativeElement.click()
  }
  // Enter on a file input does not open the picker in every browser; Space does.
  protected keydown(event: KeyboardEvent) {
    if (event.key !== "Enter") return
    event.preventDefault()
    this.inputRef().nativeElement.click()
  }
  protected picked() {
    const field = this.inputRef().nativeElement
    this.addFiles(Array.from(field.files ?? []))
    // Cleared because the input ignores a second pick of the same file, which must work again after a removal.
    field.value = ""
  }
}
