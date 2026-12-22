<script module lang="ts">
  import type { Snippet } from "svelte"
  import type { HTMLAttributes } from "svelte/elements"

  // It clips only while it moves: once settled, a focus ring or a shadow inside shows in full.
  export const revealClassName = [
    "min-w-0 overflow-hidden data-settled:overflow-visible",
    "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
    "not-data-initial:starting:opacity-0 motion-safe:not-data-initial:starting:h-0",
    "data-[state=closed]:animate-exit-collapse",
  ].join(" ")

  /** Puts each item that just left the list back after the one it followed, so its Reveal can close in place. */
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

  export type RevealProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
    open: boolean
    /** The part itself mounts to arrive, as a new row does. Without it, what is open at the first render shows at once. */
    arrives?: boolean
    as?: "div" | "li"
    onClosed?: () => void
    children?: Snippet
  }
</script>

<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { useInitial, usePresence } from "@/registry/werewolf/svelte/lib/presence.svelte"

  /**
   * A block that opens its own space and gives it back, so what sits below moves with it, as React's Reveal does. In a
   * parent with a gap, take the gap back with a negative margin and pad the content instead (`-mt-sm *:pt-sm`), so
   * nothing jumps when it mounts or leaves. Closing, it keeps rendering its children, out of reach: keep them as they were
   * until onClosed if they would change.
   */
  let { open, arrives = false, as = "div", onClosed, class: className, children, ...rest }: RevealProps = $props()
  const presence = usePresence(() => open)
  // svelte-ignore state_referenced_locally
  const late = arrives
  const wasOpen = useInitial(() => open)
  const initial = $derived(wasOpen.current && !late)
  let settled = $state(false)
  $effect.pre(() => {
    if (!open) settled = false
  })
  let wasPresent = presence.present
  $effect(() => {
    const present = presence.present
    if (wasPresent && !present && !open) onClosed?.()
    wasPresent = present
  })
</script>

{#if presence.present || open}
  <svelte:element
    this={as}
    data-slot="reveal"
    {...rest}
    data-state={open ? "open" : "closed"}
    data-initial={initial || undefined}
    data-settled={initial || (open && settled) || undefined}
    aria-hidden={open ? undefined : true}
    inert={!open || undefined}
    class={cn(revealClassName, className)}
    ontransitionend={(event: TransitionEvent) => {
      if (open && event.target === event.currentTarget) settled = true
    }}
    {@attach presence.attach}
  >
    <div>{@render children?.()}</div>
  </svelte:element>
{/if}
