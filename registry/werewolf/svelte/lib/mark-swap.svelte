<script module lang="ts">
  import type { Snippet } from "svelte"
  import type { ClassValue } from "svelte/elements"

  export const markSwapClassName = "grid min-w-0 *:col-start-1 *:row-start-1"
  // A hidden spinner pauses instead of stopping, so it holds its angle while it fades.
  export const markClassName =
    "flex min-w-0 items-center justify-center transition-opacity duration-fast ease-standard not-data-initial:starting:opacity-0 not-data-current:opacity-0 not-data-current:**:[animation-play-state:paused]"

  export type MarkSwapProps = {
    /** Names what shows now. A new name cross-fades to what children draws for it. */
    mark: string
    class?: ClassValue
    markClass?: ClassValue
    /** Draws the mark it is given: every mark shown so far is drawn again in its own cell. */
    children: Snippet<[string]>
  }
</script>

<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"

  /**
   * Changes an icon or a line of text in place: every mark shown so far stays mounted in one cell, and only the current
   * one is visible and reachable. A mark that has not shown yet is not rendered. Give the state its words outside it.
   * children takes the mark's name, so each cell keeps drawing its own mark: {#snippet children(mark)}...{/snippet}.
   */
  let { mark, class: className, markClass, children }: MarkSwapProps = $props()
  // svelte-ignore state_referenced_locally
  const first = mark
  // svelte-ignore state_referenced_locally
  let shown = $state([mark])
  $effect.pre(() => {
    if (!shown.includes(mark)) shown = [...shown, mark]
  })
  const names = $derived(shown.includes(mark) ? shown : [...shown, mark])
</script>

<span data-slot="mark-swap" class={cn(markSwapClassName, className)}>
  {#each names as name (name)}
    <span
      data-slot="mark"
      data-current={name === mark || undefined}
      data-initial={name === first || undefined}
      aria-hidden={name === mark ? undefined : true}
      inert={name === mark ? undefined : true}
      class={cn(markClassName, markClass)}>{@render children(name)}</span
    >
  {/each}
</span>
