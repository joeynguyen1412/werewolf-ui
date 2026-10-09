// Edge refraction for material-refract (glass that bends the background at its edges).
//
// Only Chromium-based browsers draw an SVG displacement filter inside backdrop-filter. Other engines either ignore it
// or report support through @supports and then draw a see-through hole, so support is never read from @supports.
// This check runs in the browser and marks the root with data-material-refract; the material-refract utility adds
// the filter only under that attribute. Without it, material-refract looks exactly like material-thick.
// No framework dependency: call it once on the client (a Vite entry, a React effect, a plain script).

export const MATERIAL_REFRACT_ATTRIBUTE = "data-material-refract"

type BrandsNavigator = Navigator & { userAgentData?: { brands?: { brand: string }[] } }

/** True when the engine is Chromium (User-Agent Client Hints list a Chromium brand) and backdrop blur works. */
export function supportsMaterialRefraction(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined" || typeof CSS === "undefined") return false
  try {
    const brands = (navigator as BrandsNavigator).userAgentData?.brands ?? []
    const chromium = brands.some((b) => /chromium/i.test(b.brand))
    return chromium && CSS.supports("backdrop-filter", "blur(1px)")
  } catch {
    return false
  }
}

/**
 * Sets data-material-refract on `root` (default: the document element) when refraction is supported, and removes
 * it otherwise. Returns whether it is on. Safe to call more than once and on the server (it does nothing there).
 */
export function enableMaterialRefraction(root?: HTMLElement): boolean {
  if (typeof document === "undefined") return false
  const el = root ?? document.documentElement
  const on = supportsMaterialRefraction()
  if (on) el.setAttribute(MATERIAL_REFRACT_ATTRIBUTE, "")
  else el.removeAttribute(MATERIAL_REFRACT_ATTRIBUTE)
  return on
}
