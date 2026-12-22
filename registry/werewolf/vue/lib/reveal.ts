import { defineComponent, h, nextTick, onBeforeUnmount, ref, shallowRef, watch, type ShallowRef, type VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { useInitial } from "@/registry/werewolf/vue/lib/presence"

// It clips only while it moves: once settled, a focus ring or a shadow inside shows in full.
export const revealClassName = [
  "min-w-0 overflow-hidden data-settled:overflow-visible",
  "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
  "not-data-initial:starting:opacity-0 motion-safe:not-data-initial:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ")

/**
 * A block that opens its own space and gives it back, so what sits below moves with it. Closing, it keeps what it last
 * showed, out of reach. In a parent with a gap, take the gap back with a negative margin and pad the content instead
 * (`-mt-sm *:pt-sm`), so nothing jumps when it mounts or leaves.
 */
export const Reveal = defineComponent({
  name: "Reveal",
  inheritAttrs: false,
  props: {
    open: { type: Boolean, required: true },
    /** The part itself mounts to arrive, as a new row does. Without it, what is open at the first render shows at once. */
    arrives: { type: Boolean, default: false },
    as: { type: String, default: "div" },
  },
  emits: {
    closed: () => true,
  },
  setup(props, { slots, attrs, emit }) {
    const element = ref<HTMLElement>()
    const mounted = ref(props.open)
    const settled = ref(false)
    const late = props.arrives
    const wasOpen = useInitial(() => props.open)
    let last: VNode[] | undefined
    let cancel: (() => void) | undefined

    function leave() {
      mounted.value = false
      emit("closed")
    }
    watch(
      () => props.open,
      async (open) => {
        cancel?.()
        cancel = undefined
        if (open) {
          mounted.value = true
          return
        }
        settled.value = false
        await nextTick()
        if (props.open || !mounted.value) return
        const node = element.value
        const animation = node ? getComputedStyle(node).animationName : ""
        if (!node || !animation || animation === "none") return leave()
        const done = (event: AnimationEvent) => {
          if (event.target !== node) return
          cancel?.()
          leave()
        }
        node.addEventListener("animationend", done)
        node.addEventListener("animationcancel", done)
        cancel = () => {
          node.removeEventListener("animationend", done)
          node.removeEventListener("animationcancel", done)
          cancel = undefined
        }
      },
    )
    onBeforeUnmount(() => cancel?.())

    return () => {
      if (!mounted.value && !props.open) return null
      if (props.open) last = slots.default?.()
      const initial = wasOpen.value && !late
      const { class: className, ...rest } = attrs
      return h(
        props.as,
        {
          "data-slot": "reveal",
          ...rest,
          ref: element,
          "data-state": props.open ? "open" : "closed",
          "data-initial": initial || undefined,
          "data-settled": initial || (props.open && settled.value) || undefined,
          "aria-hidden": props.open ? undefined : true,
          inert: props.open ? undefined : true,
          class: cn(revealClassName, className as string | undefined),
          onTransitionend: (event: TransitionEvent) => {
            if (props.open && event.target === event.currentTarget) settled.value = true
          },
        },
        [h("div", null, last)],
      )
    }
  },
})

/** Puts each item that just left the list back after the one it followed. */
export function withLeaving<T>(shown: readonly T[], items: readonly T[], keyOf: (item: T) => string): T[] {
  const live = new Set(items.map(keyOf))
  const result = [...items]
  shown.forEach((item, index) => {
    if (live.has(keyOf(item))) return
    const previous = index > 0 ? keyOf(shown[index - 1]) : undefined
    result.splice(result.findIndex((other) => keyOf(other) === previous) + 1, 0, item)
  })
  return result
}

/** The items to draw, with the ones that are leaving, and a function that drops those once their Reveal has closed. */
export function useLeaving<T>(items: () => readonly T[], keyOf: (item: T) => string) {
  const shown = shallowRef(items()) as ShallowRef<readonly T[]>
  watch(() => [...items()], (next) => (shown.value = withLeaving(shown.value, next, keyOf)), { flush: "sync" })
  const forget = (gone: (item: T) => boolean) => {
    shown.value = shown.value.filter((item) => !gone(item))
  }
  return [shown, forget] as const
}
