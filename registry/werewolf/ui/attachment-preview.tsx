import * as React from "react"
// The ssr entry needs no React context, so AttachmentPreview stays usable in Server Components (DESIGN.md 9.1).
import {
  IconFile,
  IconFileText,
  IconFilePdf,
  IconFileZip,
  IconMusic,
  IconImage,
  IconVideo,
  IconClose,
  type IconComponent,
} from "@/registry/werewolf/lib/icons"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import { Progress } from "@/registry/werewolf/ui/progress"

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
  "rounded-container border border-border bg-background-surface p-sm",
  "transition-[opacity,border-color] duration-medium ease-enter starting:opacity-0",
  "data-invalid:border-border-danger"
)
// The thumbnail box nests in the tile's corners: container radius minus the padding.
export const attachmentPreviewThumbnailClassName =
  "flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-inner bg-background-sunken text-icon-secondary"
export const attachmentPreviewImageClassName =
  "size-full object-cover transition-opacity duration-medium ease-standard starting:opacity-0 motion-reduce:transition-none in-data-uploading:opacity-pending"
export const attachmentPreviewBodyClassName = "flex min-w-0 flex-1 flex-col gap-xs"
export const attachmentPreviewNameClassName = "truncate text-sm font-medium text-text-primary"
export const attachmentPreviewMetaClassName = "truncate text-xs text-text-secondary"
export const attachmentPreviewErrorClassName = "truncate text-xs text-text-danger"
// The link that opens a sent file stretches over the tile; the remove button sits above it.
export const attachmentPreviewLinkClassName =
  "rounded-inner outline-hidden after:absolute after:inset-0 after:rounded-container focus-visible:focus-ring hover:underline"

const DEFAULT_LABELS: Required<AttachmentPreviewLabels> = { remove: "Remove {name}", uploading: "Uploading {name}" }

function iconFor(type: string | undefined, name: string): IconComponent {
  const mime = (type ?? "").toLowerCase()
  const extension = name.toLowerCase().split(".").pop() ?? ""
  if (mime.startsWith("image/")) return IconImage
  if (mime.startsWith("video/")) return IconVideo
  if (mime.startsWith("audio/")) return IconMusic
  if (mime === "application/pdf" || extension === "pdf") return IconFilePdf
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

const fill = (template: string, name: string) => template.replaceAll("{name}", name)

export type AttachmentPreviewProps = Omit<React.ComponentPropsWithoutRef<"div">, "children"> & {
  /** The file name, shown and used in the button and progress names. */
  name: string
  /** The MIME type, which picks the icon: "application/pdf". */
  type?: string
  /** The size in bytes, shown under the name. */
  fileSize?: number
  /** A thumbnail URL, for an image. Without it the type icon shows. */
  src?: string
  /** Upload progress from 0 to 100. null is an upload of unknown length. Leave it out once the file is uploaded. */
  progress?: number | null
  /** Why the upload failed. Turns the edge to danger and shows under the name. */
  error?: string
  /** Opens or downloads the file, such as an attachment in a sent message. */
  href?: string
  /** Shows a remove button. */
  onRemove?: () => void
  /** Formats fileSize. Default decimal units: "482 KB". */
  formatSize?: (bytes: number) => string
  labels?: AttachmentPreviewLabels
}

function AttachmentPreview({
  name,
  type,
  fileSize,
  src,
  progress,
  error,
  href,
  onRemove,
  formatSize = formatFileSize,
  labels,
  className,
  ...props
}: AttachmentPreviewProps) {
  const words = { ...DEFAULT_LABELS, ...labels }
  const uploading = progress !== undefined && !error
  const Icon = iconFor(type, name)
  const errorId = React.useId()

  return (
    <div
      data-slot="attachment-preview"
      data-uploading={uploading || undefined}
      data-invalid={error ? true : undefined}
      className={cn(attachmentPreviewRootClassName, className)}
      {...props}
    >
      <span data-slot="attachment-preview-thumbnail" className={attachmentPreviewThumbnailClassName}>
        {src ? (
          // The name is written next to it, so the thumbnail is decorative.
          <img data-slot="attachment-preview-image" src={src} alt="" className={attachmentPreviewImageClassName} />
        ) : (
          <Icon size={20} aria-hidden="true" />
        )}
      </span>
      {/* A div: the progress bar inside it is a div too. */}
      <div data-slot="attachment-preview-body" className={attachmentPreviewBodyClassName}>
        <span data-slot="attachment-preview-name" className={attachmentPreviewNameClassName}>
          {href ? (
            <a href={href} aria-describedby={error ? errorId : undefined} className={attachmentPreviewLinkClassName}>
              {name}
            </a>
          ) : (
            name
          )}
        </span>
        {error ? (
          <span id={errorId} data-slot="attachment-preview-error" className={attachmentPreviewErrorClassName}>
            {error}
          </span>
        ) : uploading ? (
          <Progress size="sm" value={progress} aria-label={fill(words.uploading, name)} />
        ) : (
          fileSize !== undefined && (
            <span data-slot="attachment-preview-meta" className={attachmentPreviewMetaClassName}>
              {formatSize(fileSize)}
            </span>
          )
        )}
      </div>
      {onRemove && (
        <Button
          size="sm"
          variant="ghost"
          iconOnly
          aria-label={fill(words.remove, name)}
          aria-describedby={error ? errorId : undefined}
          onClick={onRemove}
          className="shrink-0"
        >
          <IconClose size={16} aria-hidden="true" />
        </Button>
      )}
    </div>
  )
}

// iconFor is shared with FileUpload, which lays out the same tile with a retry button and an uploaded mark.
export { AttachmentPreview, iconFor as attachmentPreviewIconFor }
