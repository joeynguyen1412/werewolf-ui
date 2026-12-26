import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core"
import { outputFromObservable } from "@angular/core/rxjs-interop"
import IconX from "@tabler/icons-angular/icons/IconX"
import { Subject } from "rxjs"
import IconFile from "@tabler/icons-angular/icons/IconFile"
import IconFileText from "@tabler/icons-angular/icons/IconFileText"
import IconFileTypePdf from "@tabler/icons-angular/icons/IconFileTypePdf"
import IconFileZip from "@tabler/icons-angular/icons/IconFileZip"
import IconMusic from "@tabler/icons-angular/icons/IconMusic"
import IconPhoto from "@tabler/icons-angular/icons/IconPhoto"
import IconVideo from "@tabler/icons-angular/icons/IconVideo"

import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { Button } from "@/registry/werewolf/angular/ui/button"
import { Progress } from "@/registry/werewolf/angular/ui/progress"
import { cn } from "@/registry/werewolf/lib/utils"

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

/** One attached file: `<ww-attachment-preview name="brief.pdf" [fileSize]="482000" (remove)="removeFile()" />`. */
@Component({
  selector: "ww-attachment-preview",
  imports: [Button, Icon, Progress, Rest],
  template: `
    <div
      data-slot="attachment-preview"
      [attr.data-uploading]="uploading() || null"
      [attr.data-invalid]="error() ? true : null"
      [class]="classes()"
      [wwRest]="rest"
    >
      <span data-slot="attachment-preview-thumbnail" [class]="thumbnailClasses">
        <!-- The name is written next to it, so the thumbnail is decorative. -->
        @if (src(); as src) {<img data-slot="attachment-preview-image" [src]="src" alt="" [class]="imageClasses" />} @else {<svg [wwIcon]="icon()" size="20" aria-hidden="true"></svg>}
      </span>
      <!-- A div: the progress bar inside it is a div too. -->
      <div data-slot="attachment-preview-body" [class]="bodyClasses">
        <span data-slot="attachment-preview-name" [class]="nameClasses">@if (href(); as href) {<a [href]="href" [attr.aria-describedby]="error() ? errorId : null" [class]="linkClasses">{{ name() }}</a>} @else {{{ name() }}}</span>
        @if (error(); as error) {
          <span data-slot="attachment-preview-error" [id]="errorId" [class]="errorClasses">{{ error }}</span>
        } @else if (uploading()) {
          <ww-progress size="sm" [value]="progress()" [aria-label]="fill(words().uploading)" />
        } @else if (meta() !== undefined) {
          <span data-slot="attachment-preview-meta" [class]="metaClasses">{{ meta() }}</span>
        }
      </div>
      @if (removes.observed) {
        <button wwButton size="sm" variant="ghost" iconOnly class="shrink-0" [attr.aria-label]="fill(words().remove)" [attr.aria-describedby]="error() ? errorId : null" (click)="removes.next()">
          <svg [wwIcon]="IconX" size="16" aria-hidden="true"></svg>
        </button>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttachmentPreview extends Part {
  readonly name = input.required<string>()
  /** The MIME type, which picks the icon: "application/pdf". */
  readonly type = input<string>()
  /** The size in bytes, shown under the name. */
  readonly fileSize = input<number>()
  /** A thumbnail URL, for an image. Without it the type icon shows. */
  readonly src = input<string>()
  /** Upload progress from 0 to 100. null is an upload of unknown length. Leave it out once the file is uploaded. */
  readonly progress = input<number | null>()
  /** Turns the edge to danger and shows under the name. */
  readonly error = input<string>()
  /** Makes the name a link to the file. */
  readonly href = input<string>()
  /** Turns the size in bytes into text. Default "482 KB". */
  readonly formatSize = input(formatFileSize)
  readonly labels = input<AttachmentPreviewLabels>()
  protected readonly removes = new Subject<void>()
  /** The remove button was pressed. It shows only with a listener. */
  readonly remove = outputFromObservable(this.removes)

  protected readonly errorId = useId("attachment-error")
  protected readonly words = computed(() => ({ ...defaultAttachmentPreviewLabels, ...this.labels() }))
  protected readonly uploading = computed(() => this.progress() !== undefined && !this.error())
  protected readonly icon = computed(() => attachmentPreviewIconFor(this.type(), this.name()))
  protected readonly meta = computed(() => {
    const size = this.fileSize()
    return size === undefined ? undefined : this.formatSize()(size)
  })
  protected readonly classes = computed(() => cn(attachmentPreviewRootClassName, this.class()))
  protected readonly thumbnailClasses = attachmentPreviewThumbnailClassName
  protected readonly imageClasses = attachmentPreviewImageClassName
  protected readonly bodyClasses = attachmentPreviewBodyClassName
  protected readonly nameClasses = attachmentPreviewNameClassName
  protected readonly metaClasses = attachmentPreviewMetaClassName
  protected readonly errorClasses = attachmentPreviewErrorClassName
  protected readonly linkClasses = attachmentPreviewLinkClassName
  protected readonly IconX = IconX

  protected fill(template: string) {
    return template.replaceAll("{name}", this.name())
  }
}
