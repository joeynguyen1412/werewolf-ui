<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { dialogBodyClassName, type DialogPartProps } from "."

  // Scrolls on its own between the header and the footer. The edge fade shows only while the content overflows.
  let { class: className, children, ...rest }: DialogPartProps = $props()
  let body = $state<HTMLDivElement | null>(null)
  let overflowing = $state(false)

  $effect(() => {
    const element = body
    if (!element || typeof ResizeObserver === "undefined") return
    const update = () => (overflowing = element.scrollHeight > element.clientHeight + 1)
    const observer = new ResizeObserver(update)
    const watchChildren = () => {
      observer.disconnect()
      observer.observe(element)
      for (const child of element.children) observer.observe(child)
      update()
    }
    watchChildren()
    const mutations = typeof MutationObserver === "undefined" ? null : new MutationObserver(watchChildren)
    mutations?.observe(element, { childList: true })
    return () => {
      mutations?.disconnect()
      observer.disconnect()
    }
  })
</script>

<div data-slot="dialog-body" {...rest} bind:this={body} data-overflow={overflowing ? "" : undefined} class={cn(dialogBodyClassName, className)}>{@render children?.()}</div>
