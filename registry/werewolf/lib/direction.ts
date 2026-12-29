import * as React from "react"

export type Direction = "ltr" | "rtl"

/**
 * The child of a primitive root that has `asChild` and no `dir`: its slot hands this what the root made of that, which
 * is the direction of an app's DirectionProvider, or left to right. It passes on rtl only, the one an app asked for, so
 * a component reads the provider without importing its package.
 */
export function ProvidedDirection({ dir, children }: { dir?: string; children?: (provided: "rtl" | undefined) => React.ReactNode }) {
  return children?.(dir === "rtl" ? "rtl" : undefined)
}

/**
 * The direction around `ref`, for the arrow keys of a primitive that would otherwise read them as left to right. The
 * layout needs no help, since an element with no `dir` attribute inherits one. `explicit` wins when set; without it the
 * result is undefined until mounted, then follows every `dir` change in the document.
 */
export function useInheritedDirection(
  ref: React.RefObject<Element | null>,
  explicit: Direction | undefined,
) {
  const [inherited, setInherited] = React.useState<Direction>()
  React.useLayoutEffect(() => {
    const element = ref.current
    if (explicit || !element) return
    const read = () => {
      const attr = element.parentElement?.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir")
      setInherited(
        attr === "rtl" || attr === "ltr"
          ? attr
          : getComputedStyle(element).direction === "rtl"
            ? "rtl"
            : "ltr",
      )
    }
    read()
    const observer = new MutationObserver(read)
    observer.observe(element.ownerDocument.documentElement, {
      subtree: true,
      attributes: true,
      attributeFilter: ["dir"],
    })
    return () => observer.disconnect()
  }, [ref, explicit])
  return explicit ?? inherited
}
