"use client"

import * as React from "react"
import { IconCircleCheck, IconRefresh, IconUpload, IconX } from "@tabler/icons-react"
import { cva } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { Reveal, useLeaving } from "@/registry/werewolf/lib/reveal"
import { MarkSwap } from "@/registry/werewolf/lib/mark-swap"
import { useInitial } from "@/registry/werewolf/lib/presence"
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
} from "@/registry/werewolf/ui/attachment-preview"
import { Button, buttonVariants } from "@/registry/werewolf/ui/button"
import { Progress } from "@/registry/werewolf/ui/progress"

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

const DEFAULT_LABELS: Required<FileUploadLabels> = {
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

const fill = (template: string, words: Record<string, string | number>) =>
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
const newId = () => `file-${Date.now().toString(36)}-${(nextId++).toString(36)}`

// Token bindings mirror components/file-upload.spec.json. A dashed dropzone with an upload icon, a prompt, the
// limits and a browse button. The real file input sits in a label inside it, so a click, Enter or Space opens the
// picker and the focus ring shows on the dropzone. The hint sits outside the label so it is read once, as a description. Picked files list below as tiles that reuse AttachmentPreview's layout.
const fileUploadDropzoneVariants = cva(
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
  }
)
// The icon circle is a fixed 32, 40 or 48px on purpose: it is an illustration, not a control, so it stays outside the
// density-driven size-element-* scale. The icon inside is 16px at every size.
const fileUploadIconVariants = cva(
  "flex shrink-0 items-center justify-center rounded-full bg-background-well text-icon-secondary",
  { variants: { size: { sm: "size-8", md: "size-10", lg: "size-12" } }, defaultVariants: { size: "md" } }
)
const BUTTON_SIZES = { sm: "sm", md: "sm", lg: "md" } as const

const fileUploadLabelVariants = cva("flex cursor-pointer flex-col items-center", {
  variants: { size: { sm: "gap-xs", md: "gap-sm", lg: "gap-md" } },
  defaultVariants: { size: "md" },
})

export const fileUploadRootClassName = "flex w-full flex-col gap-sm"
export const fileUploadHintClassName = "text-xs text-text-secondary in-data-disabled:text-text-disabled"
export const fileUploadInputClassName = "sr-only"
export const fileUploadErrorClassName = "text-xs text-text-danger"
export const fileUploadListClassName = "flex flex-col"
// The list, its rows and the error open their own space, so what sits below moves with them.
export const fileUploadRevealClassName = "-mt-sm *:pt-sm"
export const fileUploadRowRevealClassName = "not-first:*:pt-xs"
export const fileUploadItemClassName = cn(attachmentPreviewRootClassName, "w-full")
export const fileUploadDoneClassName =
  "flex shrink-0 items-center text-text-success transition-opacity duration-fast ease-standard not-data-initial:starting:opacity-0"
// Holds the check's place while the file uploads, so the name keeps its width.
export const fileUploadDoneSlotClassName = "flex size-icon-md shrink-0 items-center"

export type FileUploadProps = Omit<React.ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange"> & {
  /** The files, controlled. */
  value?: FileUploadItem[]
  /** The first files, uncontrolled. */
  defaultValue?: FileUploadItem[]
  onValueChange?: (items: FileUploadItem[]) => void
  onFilesAdd?: (items: FileUploadItem[]) => void
  onRemove?: (item: FileUploadItem) => void
  /** Shows a retry button on failed uploads. */
  onRetry?: (item: FileUploadItem) => void
  /** File types, as on the input: "image/*,.pdf". */
  accept?: string
  /** The largest file in bytes. */
  maxSize?: number
  /** The most files in the list. */
  maxFiles?: number
  /** Allows picking more than one file. Default false. */
  multiple?: boolean
  disabled?: boolean
  /** A line under the prompt, such as the types and the size limit. */
  hint?: React.ReactNode
  size?: "sm" | "md" | "lg"
  /** The input's name, for a form post. */
  name?: string
  /** The input's id, for a Label. */
  inputId?: string
  formatSize?: (bytes: number) => string
  labels?: FileUploadLabels
} & (
    | {
        invalid?: false
        /** Shown under the dropzone and read with it. */
        error?: React.ReactNode
      }
    | {
        /** Marks the field invalid. It needs error, so the danger edge always comes with words that say why. */
        invalid: boolean
        error: React.ReactNode
      }
  )

// Button's own disabled look, for the browse span, which is not a control.
const fileUploadBrowseDisabledClassName =
  "pointer-events-none border-transparent bg-background-disabled bg-none shadow-none inset-shadow-none text-text-disabled [&_svg]:text-icon-disabled"

function FileUpload({
  value,
  defaultValue,
  onValueChange,
  onFilesAdd,
  onRemove,
  onRetry,
  accept,
  maxSize,
  maxFiles,
  multiple = false,
  disabled = false,
  invalid = false,
  error,
  hint,
  size = "md",
  name,
  inputId,
  formatSize = formatFileSize,
  labels,
  className,
  "aria-describedby": describedBy,
  ...props
}: FileUploadProps) {
  const words = { ...DEFAULT_LABELS, ...labels }
  const [inner, setInner] = React.useState<FileUploadItem[]>(defaultValue ?? [])
  const items = value ?? inner
  const [rows, forgetRows] = useLeaving(items, (item) => item.id)
  const liveIds = new Set(items.map((item) => item.id))
  const listOpen = React.useRef(false)
  React.useEffect(() => {
    listOpen.current = items.length > 0
  }, [items.length])
  const [dragging, setDragging] = React.useState(false)
  const [notice, setNotice] = React.useState<string | null>(null)
  const dragDepth = React.useRef(0)
  const focusedRow = React.useRef<Element | null>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const hintId = React.useId()
  const errorId = React.useId()
  const listId = React.useId()
  // Turned-down files are announced here, since their error only shows inside the list.
  const [announcement, setAnnouncement] = React.useState("")

  React.useEffect(() => {
    if (!disabled) return
    dragDepth.current = 0
    setDragging(false)
  }, [disabled])

  React.useEffect(() => {
    // Prevent browser file navigation when a drag misses the dropzone or hits a disabled one.
    const guard = (event: DragEvent) => {
      if (event.defaultPrevented || !event.dataTransfer?.types.includes("Files")) return
      event.preventDefault()
      if (event.type === "dragover") event.dataTransfer.dropEffect = "none"
    }
    window.addEventListener("dragover", guard)
    window.addEventListener("drop", guard)
    return () => {
      window.removeEventListener("dragover", guard)
      window.removeEventListener("drop", guard)
    }
  }, [])

  React.useLayoutEffect(() => {
    const row = focusedRow.current
    if (!row || (row.isConnected && !row.closest("[inert]"))) return
    focusedRow.current = null
    if (!disabled) inputRef.current?.focus()
  }, [items, disabled])

  const commit = (next: FileUploadItem[]) => {
    if (value === undefined) setInner(next)
    onValueChange?.(next)
  }

  const addFiles = (files: File[]) => {
    if (disabled || files.length === 0) return
    const picked = multiple ? files : files.slice(0, 1)
    const room = maxFiles === undefined ? Infinity : Math.max(0, maxFiles - (multiple ? items.length : 0))
    const kept = picked.slice(0, room)
    setNotice(kept.length < picked.length && maxFiles !== undefined ? fill(words.tooMany, { max: maxFiles }) : null)
    const added: FileUploadItem[] = kept.map((file) => {
      const base = { id: newId(), file, name: file.name, type: file.type || undefined, size: file.size }
      if (!fileMatchesAccept(file, accept)) return { ...base, status: "error", rejected: true, error: fill(words.wrongType, { name: file.name, accept: accept ?? "" }) }
      if (maxSize !== undefined && file.size > maxSize)
        return { ...base, status: "error", rejected: true, error: fill(words.tooLarge, { name: file.name, size: formatSize(maxSize) }) }
      return base
    })
    const turnedDown = added.filter((item) => item.rejected)
    const message = turnedDown.map((item) => fill(words.rejected, { name: item.name, error: item.error ?? "" })).join(". ")
    // The same words again would not change the status, so readers would stay silent. A trailing no-break space,
    // toggled on each repeat, changes the text without changing what is read.
    setAnnouncement((previous) => (message && previous === message ? `${message}\u00a0` : message))
    if (added.length === 0) return
    commit(multiple ? [...items, ...added] : added)
    const accepted = added.filter((item) => !item.rejected)
    if (accepted.length > 0) onFilesAdd?.(accepted)
  }

  const remove = (item: FileUploadItem) => {
    setAnnouncement("")
    onRemove?.(item)
    commit(items.filter((other) => other.id !== item.id))
    setNotice(null)
    inputRef.current?.focus()
  }

  const onDragEnter = (event: React.DragEvent) => {
    if (disabled || !event.dataTransfer?.types.includes("Files")) return
    event.preventDefault()
    dragDepth.current += 1
    setDragging(true)
  }
  const onDragLeave = () => {
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setDragging(false)
  }
  const onDrop = (event: React.DragEvent) => {
    event.preventDefault()
    dragDepth.current = 0
    setDragging(false)
    addFiles(Array.from(event.dataTransfer?.files ?? []))
  }

  const [promptBefore, promptAfter = ""] = words.prompt.includes("{browse}") ? words.prompt.split("{browse}", 2) : [words.prompt]
  const errorText = error ?? notice
  const showError = Boolean(errorText)
  const described = [describedBy, hint ? hintId : null, showError ? errorId : null, items.length > 0 ? listId : null]
    .filter(Boolean)
    .join(" ")

  return (
    <div
      data-slot="file-upload"
      data-size={size}
      data-dragging={dragging || undefined}
      data-disabled={disabled || undefined}
      data-invalid={invalid || undefined}
      className={cn(fileUploadRootClassName, className)}
      {...props}
    >
      <div
        data-slot="file-upload-dropzone"
        data-dragging={dragging || undefined}
        data-invalid={invalid || undefined}
        data-disabled={disabled || undefined}
        className={fileUploadDropzoneVariants({ size })}
        // The padding and the hint open the picker too; the label already does on its own.
        onClick={(event) => {
          if (!(event.target as Element).closest("label")) inputRef.current?.click()
        }}
        onDragEnter={onDragEnter}
        onDragOver={(event) => {
          if (disabled) return
          event.preventDefault()
          event.dataTransfer.dropEffect = "copy"
        }}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        <label data-slot="file-upload-label" className={fileUploadLabelVariants({ size })}>
        <input
          ref={inputRef}
          data-slot="file-upload-input"
          type="file"
          id={inputId}
          name={name}
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={described || undefined}
          className={fileUploadInputClassName}
          // Enter on a file input does not open the picker in every browser; Space does.
          onKeyDown={(event) => {
            if (event.key !== "Enter") return
            event.preventDefault()
            inputRef.current?.click()
          }}
          onChange={(event) => {
            addFiles(Array.from(event.currentTarget.files ?? []))
            // Cleared because the input ignores a second pick of the same file, which must work again after a removal.
            event.currentTarget.value = ""
          }}
        />
        <span data-slot="file-upload-icon" aria-hidden="true" className={fileUploadIconVariants({ size })}>
          <IconUpload size={16} />
        </span>
        <span data-slot="file-upload-prompt" className="flex flex-wrap items-center justify-center gap-xs">
          {promptBefore && <span>{promptBefore}</span>}
          {/* Styled as a Button, but a span: the whole label opens the picker and holds the input's name.
              It is not a control, so it carries data-disabled (not aria-disabled) and takes Button's disabled look. */}
          <span
            data-slot="file-upload-browse"
            data-disabled={disabled || undefined}
            className={cn(buttonVariants({ variant: "secondary", size: BUTTON_SIZES[size] }), disabled && fileUploadBrowseDisabledClassName)}
          >
            {words.browse}
          </span>
          {promptAfter && <span>{promptAfter}</span>}
        </span>
        </label>
        {hint && (
          <span id={hintId} data-slot="file-upload-hint" className={fileUploadHintClassName}>
            {hint}
          </span>
        )}
      </div>
      <Reveal open={Boolean(showError)} className={fileUploadRevealClassName}>
        <p id={errorId} data-slot="file-upload-error" role={notice && !error ? "alert" : undefined} className={fileUploadErrorClassName}>
          {errorText}
        </p>
      </Reveal>
      <Reveal open={items.length > 0} onClosed={() => forgetRows(() => true)} className={fileUploadRevealClassName}>
        <ul
          id={listId}
          data-slot="file-upload-list"
          aria-label={words.list}
          className={fileUploadListClassName}
          onFocus={(event) => {
            focusedRow.current = (event.target as Element).closest('[data-slot="file-upload-row"]')
          }}
          onBlur={(event) => {
            const row = focusedRow.current
            const next = event.relatedTarget as Node | null
            if (row && (next ? !row.contains(next) : row.isConnected && !row.closest("[inert]"))) focusedRow.current = null
          }}
        >
          {rows.map((item) => (
            <FileUploadRow
              key={item.id}
              item={item}
              open={liveIds.has(item.id)}
              arrives={listOpen.current}
              onClosed={() => forgetRows((other) => other.id === item.id)}
              words={words}
              disabled={disabled}
              formatSize={formatSize}
              onRemove={() => remove(item)}
              onRetry={onRetry && !item.rejected ? () => onRetry(item) : undefined}
            />
          ))}
        </ul>
      </Reveal>
      <span data-slot="file-upload-status" role="status" className="sr-only">
        {announcement}
      </span>
    </div>
  )
}

function FileUploadRow({
  item,
  open,
  arrives,
  onClosed,
  words,
  disabled,
  formatSize,
  onRemove,
  onRetry,
}: {
  item: FileUploadItem
  open: boolean
  arrives: boolean
  onClosed: () => void
  words: Required<FileUploadLabels>
  disabled: boolean
  formatSize: (bytes: number) => string
  onRemove: () => void
  onRetry?: () => void
}) {
  const errorId = React.useId()
  const failed = item.status === "error"
  const uploading = item.status === "uploading"
  const Icon = attachmentPreviewIconFor(item.type, item.name)
  const describedBy = failed && item.error ? errorId : undefined
  const done = item.status === "done"
  const doneInitially = useInitial(done)
  const line = failed ? "error" : uploading ? "progress" : item.size !== undefined ? "size" : undefined

  return (
    <Reveal as="li" data-slot="file-upload-row" open={open} arrives={arrives} onClosed={onClosed} className={fileUploadRowRevealClassName}>
      <div
        data-slot="file-upload-item"
        data-initial
        data-status={item.status ?? "idle"}
        data-uploading={uploading || undefined}
        data-invalid={failed || undefined}
        className={fileUploadItemClassName}
      >
        <span data-slot="file-upload-thumbnail" className={attachmentPreviewThumbnailClassName}>
          {item.src ? (
            <img data-slot="file-upload-image" src={item.src} alt="" className={attachmentPreviewImageClassName} />
          ) : (
            <Icon size={20} aria-hidden="true" />
          )}
        </span>
        <div data-slot="file-upload-body" className={attachmentPreviewBodyClassName}>
          <span data-slot="file-upload-name" className={attachmentPreviewNameClassName}>
            {item.name}
          </span>
          {line && (
            <MarkSwap mark={line} className="min-h-4" markClassName="*:min-w-0 *:flex-1">
              {line === "error" ? (
                <span id={errorId} data-slot="file-upload-item-error" className={attachmentPreviewErrorClassName}>
                  {item.error}
                </span>
              ) : line === "progress" ? (
                <Progress size="sm" value={item.progress ?? null} aria-label={fill(words.uploading, { name: item.name })} />
              ) : (
                <span data-slot="file-upload-meta" className={attachmentPreviewMetaClassName}>
                  {formatSize(item.size ?? 0)}
                </span>
              )}
            </MarkSwap>
          )}
        </div>
        {(uploading || done) && (
          <span data-slot="file-upload-done-slot" className={fileUploadDoneSlotClassName}>
            {done && (
              <span data-slot="file-upload-done" data-initial={doneInitially || undefined} className={fileUploadDoneClassName}>
                <IconCircleCheck size={16} aria-hidden="true" />
                <span className="sr-only">{words.done}</span>
              </span>
            )}
          </span>
        )}
        {failed && onRetry && (
          <Button
            data-slot="file-upload-retry"
            size="sm"
            variant="ghost"
            iconOnly
            disabled={disabled}
            aria-label={fill(words.retry, { name: item.name })}
            aria-describedby={describedBy}
            onClick={onRetry}
            className="shrink-0"
          >
            <IconRefresh size={16} aria-hidden="true" />
          </Button>
        )}
        <Button
          data-slot="file-upload-remove"
          size="sm"
          variant="ghost"
          iconOnly
          disabled={disabled}
          aria-label={fill(words.remove, { name: item.name })}
          aria-describedby={describedBy}
          onClick={onRemove}
          className="shrink-0"
        >
          <IconX size={16} aria-hidden="true" />
        </Button>
      </div>
    </Reveal>
  )
}

export { FileUpload, fileUploadDropzoneVariants }
