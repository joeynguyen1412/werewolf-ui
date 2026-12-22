import type { ClassValue, HTMLAttributes } from "svelte/elements"
import IconFile from "@tabler/icons-svelte-runes/icons/file"
import IconFileText from "@tabler/icons-svelte-runes/icons/file-text"
import IconFileTypePdf from "@tabler/icons-svelte-runes/icons/file-type-pdf"
import IconFileZip from "@tabler/icons-svelte-runes/icons/file-zip"
import IconMusic from "@tabler/icons-svelte-runes/icons/music"
import IconPhoto from "@tabler/icons-svelte-runes/icons/photo"
import IconVideo from "@tabler/icons-svelte-runes/icons/video"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as AttachmentPreview } from "./AttachmentPreview.svelte"

export type AttachmentPreviewLabels = {
  /** The name of the remove button. {name} is the file name. Default "Remove {name}". */
  remove?: string
  /** The name of the progress bar while the file uploads. Default "Uploading {name}". */
  uploading?: string
}

// Token bindings mirror components/attachment-preview.spec.json. A file attached to a message or a message being
// written: a thumbnail or a type icon, the file name, its size or upload progress or error, and a remove button.
// It fades in when it is added; a failed upload turns its edge to danger and says why under the name.
export const attachmentPreviewRootClassName = cn(
  "relative flex w-64 max-w-full min-w-0 items-center gap-sm font-sans",
  "rounded-container border border-transparent bg-background-surface shadow-panel p-sm",
  "transition-[opacity,border-color] duration-medium ease-enter not-data-initial:starting:opacity-0",
  "data-invalid:border-border-danger"
)
export const attachmentPreviewThumbnailClassName =
  "flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-inner bg-background-well text-icon-secondary"
export const attachmentPreviewImageClassName =
  "size-full object-cover transition-opacity duration-medium ease-standard starting:opacity-0 motion-reduce:transition-none in-data-uploading:opacity-pending"
export const attachmentPreviewBodyClassName = "flex min-w-0 flex-1 flex-col gap-xs"
export const attachmentPreviewNameClassName = "truncate text-sm font-medium text-text-primary"
export const attachmentPreviewMetaClassName = "truncate text-xs text-text-secondary"
export const attachmentPreviewErrorClassName = "truncate text-xs text-text-danger"
// The link that opens a sent file stretches over the tile; the remove button sits above it.
export const attachmentPreviewLinkClassName =
  "rounded-inner outline-hidden after:absolute after:inset-0 after:rounded-container focus-visible:focus-ring hover:underline"

export const defaultAttachmentPreviewLabels: Required<AttachmentPreviewLabels> = { remove: "Remove {name}", uploading: "Uploading {name}" }

export function attachmentPreviewIconFor(type: string | undefined, name: string) {
  const mime = (type ?? "").toLowerCase()
  const extension = name.toLowerCase().split(".").pop() ?? ""
  if (mime.startsWith("image/")) return IconPhoto
  if (mime.startsWith("video/")) return IconVideo
  if (mime.startsWith("audio/")) return IconMusic
  if (mime === "application/pdf" || extension === "pdf") return IconFileTypePdf
  if (/zip|compressed|tar|gzip/.test(mime) || ["zip", "gz", "tar", "rar", "7z"].includes(extension)) return IconFileZip
  if (mime.startsWith("text/") || ["txt", "md", "csv", "json", "doc", "docx"].includes(extension)) return IconFileText
  return IconFile
}

const UNITS = ["B", "KB", "MB", "GB"]

/** 482000 -> "482 KB", 1250000 -> "1.3 MB". Decimal units, as file managers show them. */
export function formatFileSize(bytes: number): string {
  let size = bytes
  let unit = 0
  while (size >= 1000 && unit < UNITS.length - 1) {
    size /= 1000
    unit += 1
  }
  const digits = unit === 0 || size >= 10 ? 0 : 1
  return `${size.toFixed(digits)} ${UNITS[unit]}`
}

export type AttachmentPreviewProps = {
  name: string
  /** The MIME type, which picks the icon: "application/pdf". */
  type?: string
  /** The size in bytes, shown under the name. */
  fileSize?: number
  /** A thumbnail URL, for an image. Without it the type icon shows. */
  src?: string
  /** Upload progress from 0 to 100. null is an upload of unknown length. Leave it out once the file is uploaded. */
  progress?: number | null
  /** Turns the edge to danger and shows under the name. */
  error?: string
  href?: string
  formatSize?: (bytes: number) => string
  labels?: AttachmentPreviewLabels
  /** Shows a remove button. */
  onRemove?: () => void
  class?: ClassValue
} & Omit<HTMLAttributes<HTMLDivElement>, "class" | "children">
