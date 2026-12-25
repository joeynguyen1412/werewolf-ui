import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, computed, input, linkedSignal, output, viewChild } from "@angular/core"

import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

export const IMAGE_RATIOS = {
  "1:1": "1 / 1",
  "4:3": "4 / 3",
  "3:2": "3 / 2",
  "16:9": "16 / 9",
  "21:9": "21 / 9",
} as const

export type ImageRatio = keyof typeof IMAGE_RATIOS

export const imageRadiusVariants = {
  auto: "rounded-container",
  full: "rounded-full",
} as const

export type ImageRadius = keyof typeof imageRadiusVariants

// Token bindings mirror components/image.spec.json. An image that never shows an empty box or pops in: the frame keeps
// its size from ratio (or the width and height you give it), a small blurred copy of the picture (placeholderSrc,
// inlined as a data URL so it needs no request) shows at once, and the full image fades in over it once it has loaded.
// No fade under prefers-reduced-motion: the image just appears.
export const imageRootClassName = "relative block overflow-hidden bg-background-gray"

// The blurred copy fills the frame. The blur smooths the few pixels of the data URL as it is scaled up.
export const imageBlurredClassName = "absolute inset-0 size-full object-cover blur-lg"

// The full image starts transparent and fades in on load, with duration-medium, the same duration a skeleton uses to
// give way to content.
export const imageClassName = [
  "relative block size-full object-cover opacity-0",
  "transition-opacity duration-medium ease-standard motion-reduce:transition-none",
  "data-loaded:opacity-100",
].join(" ")

export type ImageStatus = "loading" | "loaded" | "error"

const escape = (value = "") => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")

/** `<ww-image src="/photo.jpg" alt="A lake at dawn" ratio="16:9" />`. `class` goes to the frame, other attributes (`loading`, `srcset`) to the image. */
@Component({
  selector: "ww-image",
  imports: [Rest],
  template: `
    <!-- Until there is a src the frame stands in for the image, so it carries the name. -->
    <span
      data-slot="image"
      [attr.data-status]="status()"
      [attr.role]="!src() && alt() ? 'img' : null"
      [attr.aria-label]="!src() && alt() ? alt() : null"
      [class]="classes()"
      [style.aspect-ratio]="resolvedRatio()"
      [wwRest]="frameRest"
    >
      @if (placeholderSrc()) {<img data-slot="image-blurred" [src]="placeholderSrc()" alt="" aria-hidden="true" [class]="blurredClasses" />}
      <!-- A failed image shows too, so the browser's broken-image box and the alt text replace the placeholder. -->
      @if (src(); as src) {
        <img
          #img
          data-slot="image-full"
          [attr.data-loaded]="status() !== 'loading' ? '' : null"
          [src]="src"
          [alt]="alt()"
          [class]="imageClasses"
          [wwRest]="imageRest"
          (load)="finish('loaded', $event)"
          (error)="finish('error', $event)"
        />
        <!-- Without JavaScript the load event never fires, so the image is drawn plainly on top. Written as a string:
             with JavaScript on, the browser reads what is in here as text, where hydration would look for an element. -->
        <noscript [innerHTML]="plain()"></noscript>
      }
    </span>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Image extends Part {
  /** The full image. Until it is set and loaded, the blurred placeholder (or the gray frame) shows. */
  readonly src = input<string>()
  /** What the image shows, for screen readers. Pass "" for a decorative image. */
  readonly alt = input.required<string>()
  /**
   * A small blurred version of the same image, best a data URL of a few hundred bytes (16 by 9 pixels is enough), so
   * it shows with the page and needs no request of its own. Without it the frame shows the soft gray fill.
   */
  readonly placeholderSrc = input<string>()
  /** Width to height of the frame: "1:1", "4:3", "3:2", "16:9", "21:9", or a custom CSS aspect-ratio / number. Reserves the space before anything loads. */
  readonly ratio = input<ImageRatio | number | (string & {})>()
  /** Corner radius of the frame: "auto" follows the theme's container radius; "full" clips to a pill or circle. */
  readonly radius = input<ImageRadius>("auto")
  /** The image loaded. */
  readonly loadedImage = output<Event>({ alias: "loaded" })
  /** The image failed to load. */
  readonly failed = output<Event>()

  protected readonly frameRest: Record<string, string> = this.rest["style"] ? { style: this.rest["style"] } : {}
  protected readonly imageRest = Object.fromEntries(Object.entries(this.rest).filter(([name]) => name !== "style"))
  private readonly img = viewChild<ElementRef<HTMLImageElement>>("img")
  // A new src starts over: the placeholder shows again until the new image loads.
  protected readonly status = linkedSignal<string | undefined, ImageStatus>({ source: this.src, computation: () => "loading" })
  protected readonly resolvedRatio = computed(() => {
    const ratio = this.ratio()
    return typeof ratio === "string" && ratio in IMAGE_RATIOS ? IMAGE_RATIOS[ratio as ImageRatio] : ratio
  })
  protected readonly classes = computed(() => cn(imageRootClassName, imageRadiusVariants[this.radius()], this.class()))
  protected readonly blurredClasses = imageBlurredClassName
  protected readonly imageClasses = imageClassName
  protected readonly plain = computed(() => `<img src="${escape(this.src())}" alt="${escape(this.alt())}" class="absolute inset-0 size-full object-cover">`)

  constructor() {
    super()
    // An image already in the cache, or one that loaded before the page became interactive, has fired its load event
    // before Angular listened. Read it once drawn, so a cached image shows at once with no blur.
    afterRenderEffect(() => {
      const element = this.img()?.nativeElement
      if (this.src() && element?.complete) this.status.set(element.naturalWidth > 0 ? "loaded" : "error")
    })
  }

  protected finish(status: "loaded" | "error", event: Event) {
    this.status.set(status)
    if (status === "loaded") this.loadedImage.emit(event)
    else this.failed.emit(event)
  }
}
