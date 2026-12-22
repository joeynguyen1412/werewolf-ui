<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { hasFocusableChild, scrollAreaOrientationClassName, scrollAreaRootClassName, scrollAreaTypeClassName, scrollAreaViewportClassName, type ScrollAreaProps } from "."

  let { orientation = "vertical", type = "auto", label, "aria-label": ariaLabel, tabindex, class: className, children, ...rest }: ScrollAreaProps = $props()
  let viewport = $state<HTMLDivElement | null>(null)
  let hasFocusableChildren = $state(false)

  $effect(() => {
    const element = viewport
    if (!element) return
    const update = () => (hasFocusableChildren = hasFocusableChild(element))
    update()
    const observer = new MutationObserver(update)
    observer.observe(element, { attributes: true, childList: true, subtree: true })
    window.addEventListener("resize", update)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", update)
    }
  })
</script>

<div data-slot="scroll-area" class={cn(scrollAreaRootClassName, className)}>
  <!-- A named region with no control inside takes focus itself, so a keyboard user can still scroll it. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div
    {...rest}
    bind:this={viewport}
    data-slot="scroll-area-viewport"
    data-orientation={orientation}
    data-type={type}
    role="region"
    aria-label={label ?? ariaLabel}
    tabindex={tabindex ?? (hasFocusableChildren ? undefined : 0)}
    class={cn(scrollAreaViewportClassName, scrollAreaOrientationClassName[orientation], scrollAreaTypeClassName[type])}
  >
    {@render children?.()}
  </div>
</div>
