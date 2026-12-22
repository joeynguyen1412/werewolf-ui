import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"
import { cva } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { attachmentPreviewRootClassName } from "@/registry/werewolf/svelte/ui/attachment-preview"

export { default as FileUpload } from "./FileUpload.svelte"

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
// The list, its rows and the error open their own space, so what sits below moves with them.
export const fileUploadRevealClassName = "-mt-sm *:pt-sm"
export const fileUploadRowRevealClassName = "not-first:*:pt-xs"
export const fileUploadItemClassName = cn(attachmentPreviewRootClassName, "w-full")
export const fileUploadDoneClassName =
  "flex shrink-0 items-center text-text-success transition-opacity duration-fast ease-standard not-data-initial:starting:opacity-0"
// Holds the check's place while the file uploads, so the name keeps its width.
export const fileUploadDoneSlotClassName = "flex size-icon-md shrink-0 items-center"

// Button's own disabled look, for the browse span, which is not a control.
export const fileUploadBrowseDisabledClassName =
  "pointer-events-none border-transparent bg-background-disabled bg-none shadow-none inset-shadow-none text-text-disabled [&_svg]:text-icon-disabled"

// #hint and #error take richer content than the props.
export type FileUploadProps = Omit<HTMLAttributes<HTMLDivElement>, "class" | "children"> & {
  /** The files: bind them with bind:value, or pass them with onValueChange. */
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
  /** Marks the field invalid. Give it error too, so the danger edge always comes with words that say why. */
  invalid?: boolean
  /** Shown under the dropzone and read with it. */
  error?: string | Snippet
  /** A line under the prompt, such as the types and the size limit. */
  hint?: string | Snippet
  size?: "sm" | "md" | "lg"
  /** The input's name, for a form post. */
  name?: string
  /** The input's id, for a Label. */
  inputId?: string
  formatSize?: (bytes: number) => string
  labels?: FileUploadLabels
  "aria-describedby"?: string
  class?: ClassValue
}
