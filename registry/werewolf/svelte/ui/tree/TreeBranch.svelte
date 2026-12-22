<script lang="ts">
  import type { Snippet } from "svelte"

  import { useInitial, usePresence } from "@/registry/werewolf/svelte/lib/presence.svelte"
  import { treeGroupClassName } from "."

  // The wrapper has no role, so the rows stay owned by the tree with their own aria-level. A closing branch is inert
  // at once, because rows that shrink away must not take focus or be read. It stays mounted until its exit animation
  // ends, so data-[state=closed]:animate-exit-collapse can play.
  let { open, children }: { open: boolean; children?: Snippet } = $props()
  const presence = usePresence(() => open)
  const initial = useInitial(() => open)
  // svelte-ignore state_referenced_locally
  let settled = $state(open)
  let element = $state<HTMLDivElement | null>(null)

  // Open and done growing, it stops clipping, so a row's focus ring shows. With no transition it is done at once.
  $effect(() => {
    if (!open) {
      settled = false
      return
    }
    const node = element
    if (!node) return
    const duration = Number.parseFloat(getComputedStyle(node).transitionDuration) || 0
    if (duration <= 0) settled = true
  })

  function onTransitionEnd(event: TransitionEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    if (event.target === event.currentTarget && open) settled = true
  }
  const attach = (node: HTMLDivElement) => {
    element = node
    const detach = presence.attach(node)
    return () => {
      detach()
      if (element === node) element = null
    }
  }
</script>

{#if presence.present}
  <div
    data-slot="tree-group"
    data-state={open ? "open" : "closed"}
    data-initial={initial.current || undefined}
    data-settled={(open && settled) || undefined}
    inert={!open || undefined}
    class={treeGroupClassName}
    ontransitionend={onTransitionEnd}
    {@attach attach}
  >
    {@render children?.()}
  </div>
{/if}
