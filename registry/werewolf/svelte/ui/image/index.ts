import type { ClassValue, HTMLImgAttributes } from "svelte/elements"

export { default as Image } from "./Image.svelte"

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

export interface ImageProps extends Omit<HTMLImgAttributes, "class" | "style" | "src" | "alt"> {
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
  class?: ClassValue
  /** Style for the frame. */
  style?: string
}
