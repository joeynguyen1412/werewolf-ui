import { defineComponent, h, type VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"

export const markSwapClassName = "grid min-w-0 *:col-start-1 *:row-start-1"
// A hidden spinner pauses instead of stopping, so it holds its angle while it fades.
export const markClassName =
  "flex min-w-0 items-center justify-center transition-opacity duration-fast ease-standard not-data-initial:starting:opacity-0 not-data-current:opacity-0 not-data-current:**:[animation-play-state:paused]"

/**
 * Changes an icon or a line of text in place: every mark shown so far stays mounted in one cell, and only the current
 * one is visible and reachable. A mark that has not shown yet is not rendered. Give the state its words outside it.
 */
export const MarkSwap = defineComponent({
  name: "MarkSwap",
  props: {
    /** Names what shows now. A new name cross-fades to the new slot content. */
    mark: { type: String, required: true },
    markClass: { type: String, default: undefined },
  },
  setup(props, { slots }) {
    const first = props.mark
    const last = new Map<string, VNode[] | undefined>()
    return () => {
      last.set(props.mark, slots.default?.())
      return h(
        "span",
        { "data-slot": "mark-swap", class: markSwapClassName },
        [...last].map(([name, nodes]) =>
          h(
            "span",
            {
              key: name,
              "data-slot": "mark",
              "data-current": name === props.mark || undefined,
              "data-initial": name === first || undefined,
              "aria-hidden": name === props.mark ? undefined : true,
              inert: name === props.mark ? undefined : true,
              class: cn(markClassName, props.markClass),
            },
            nodes,
          ),
        ),
      )
    }
  },
})
