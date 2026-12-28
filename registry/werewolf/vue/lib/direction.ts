import { onBeforeUnmount, onMounted, ref, watch, type Ref } from "vue"
import { useDirection } from "reka-ui"

export type Direction = "ltr" | "rtl"

/**
 * For a primitive root that would otherwise force left to right. `own` goes on the element (undefined lets the layout inherit)
 * and `direction` goes to the primitive for its arrow keys. A `dir` prop wins, then a ConfigProvider that says rtl, then
 * whatever surrounds `element`, followed through every `dir` change in the document.
 */
export function useInheritedDirection(
  element: Ref<Element | null | undefined>,
  dir: () => Direction | undefined,
) {
  const provided = useDirection()
  const own = () => dir() ?? (provided.value === "rtl" ? "rtl" : undefined)
  const inherited = ref<Direction>()
  let observer: MutationObserver | undefined
  const read = () => {
    if (element.value && !own())
      inherited.value =
        getComputedStyle(element.value).direction === "rtl" ? "rtl" : "ltr"
  }
  onMounted(() => {
    read()
    observer = new MutationObserver(read)
    observer.observe(document.documentElement, {
      subtree: true,
      attributes: true,
      attributeFilter: ["dir"],
    })
  })
  watch(own, read, { flush: "post" })
  onBeforeUnmount(() => observer?.disconnect())
  return { own, direction: () => own() ?? inherited.value }
}
