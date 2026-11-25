"use client"

import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

const IMAGE_RATIOS = {
  "1:1": "1 / 1",
  "4:3": "4 / 3",
  "3:2": "3 / 2",
  "16:9": "16 / 9",
  "21:9": "21 / 9",
} as const

type ImageRatio = keyof typeof IMAGE_RATIOS

const imageRadiusVariants = {
  auto: "rounded-container",
  full: "rounded-full",
} as const

type ImageRadius = keyof typeof imageRadiusVariants

// Token bindings mirror components/image.spec.json. An image that never shows an empty box or pops in: the frame keeps
// its size from ratio (or the width and height you give it), a small blurred copy of the picture (placeholderSrc,
// inlined as a data URL so it needs no request) shows at once, and the full image fades in over it once it has loaded.
// No fade under prefers-reduced-motion: the image just appears. Works in any React app; it needs no framework.
const imageRootClassName = "relative block overflow-hidden bg-background-gray"
// The blurred copy fills the frame. The blur smooths the few pixels of the data URL as it is scaled up.
const imageBlurredClassName = "absolute inset-0 size-full object-cover blur-lg"
// The full image starts transparent and fades in on load, with duration-medium, the same duration a skeleton uses to
// give way to content.
const imageClassName = [
  "relative block size-full object-cover opacity-0",
  "transition-opacity duration-medium ease-standard motion-reduce:transition-none",
  "data-loaded:opacity-100",
].join(" ")

type ImageStatus = "loading" | "loaded" | "error"

type ImageProps = Omit<React.ComponentProps<"img">, "className" | "style" | "placeholder" | "src" | "alt"> & {
  /** The full image. Until it is set and loaded, the blurred placeholder (or the gray frame) shows. */
  src?: string
  /** What the image shows, for screen readers. Pass "" for a decorative image. */
  alt: string
  /**
   * A small blurred version of the same image, best a data URL of a few hundred bytes (16 by 9 pixels is enough), so
   * it shows with the page and needs no request of its own. Without it the frame shows the soft gray fill.
   */
  placeholderSrc?: string
  /** Width to height of the frame: "1:1", "4:3", "3:2", "16:9", "21:9", or a custom CSS aspect-ratio / number. Reserves the space before anything loads. */
  ratio?: ImageRatio | number | (string & {})
  /** Corner radius of the frame: "auto" follows the theme's container radius; "full" clips to a pill or circle. */
  radius?: ImageRadius
  /** Classes for the frame: size, corners. */
  className?: string
  /** Style for the frame. */
  style?: React.CSSProperties
}

function Image({ src, alt, placeholderSrc, ratio, radius = "auto", className, style, onLoad, onError, ref, ...props }: ImageProps) {
  const [status, setStatus] = React.useState<ImageStatus>("loading")
  const [shownSrc, setShownSrc] = React.useState(src)
  // A new src starts over: the placeholder shows again until the new image loads.
  if (src !== shownSrc) {
    setShownSrc(src)
    setStatus("loading")
  }

  const imgRef = React.useRef<HTMLImageElement | null>(null)
  const setRefs = React.useCallback(
    (node: HTMLImageElement | null) => {
      imgRef.current = node
      if (typeof ref === "function") ref(node)
      else if (ref) ref.current = node
    },
    [ref]
  )

  // An image already in the cache, or one that loaded before the page became interactive, has fired its load event
  // before React listened. Read it before the first paint, so a cached image shows at once with no blur.
  React.useLayoutEffect(() => {
    const img = imgRef.current
    if (!img || !src || !img.complete) return
    setStatus(img.naturalWidth > 0 ? "loaded" : "error")
  }, [src])

  const resolvedRatio = typeof ratio === "string" && ratio in IMAGE_RATIOS ? IMAGE_RATIOS[ratio as ImageRatio] : ratio

  return (
    <span
      data-slot="image"
      data-status={status}
      // Until there is a src the frame stands in for the image, so it carries the name.
      role={!src && alt ? "img" : undefined}
      aria-label={!src && alt ? alt : undefined}
      className={cn(imageRootClassName, imageRadiusVariants[radius], className)}
      style={resolvedRatio === undefined ? style : { aspectRatio: resolvedRatio, ...style }}
    >
      {placeholderSrc && (
        <img data-slot="image-blurred" src={placeholderSrc} alt="" aria-hidden="true" className={imageBlurredClassName} />
      )}
      {src && (
        <img
          ref={setRefs}
          data-slot="image-full"
          // A failed image shows too, so the browser's broken-image box and the alt text replace the placeholder.
          data-loaded={status !== "loading" ? "" : undefined}
          src={src}
          alt={alt}
          className={imageClassName}
          onLoad={(event) => {
            setStatus("loaded")
            onLoad?.(event)
          }}
          onError={(event) => {
            setStatus("error")
            onError?.(event)
          }}
          {...props}
        />
      )}
      {/* Without JavaScript the load event never reaches React, so the image is drawn plainly on top. */}
      {src && (
        <noscript>
          <img src={src} alt={alt} className="absolute inset-0 size-full object-cover" />
        </noscript>
      )}
    </span>
  )
}

export { Image, imageRootClassName, imageRadiusVariants, imageBlurredClassName, imageClassName, type ImageProps, type ImageRatio, type ImageRadius }
