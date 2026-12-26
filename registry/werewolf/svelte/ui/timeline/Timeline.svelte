<script lang="ts">
  import { setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { DEFAULT_STATUS_LABELS, timelineKey, timelineRootClassNames, timelineScrollClassName, type TimelineContext, type TimelineProps } from "."

  let { orientation = "vertical", size = "md", statusLabels, scrollLabel = "Timeline", class: className, children, ...rest }: TimelineProps = $props()

  let version = $state(0)
  setContext<TimelineContext>(timelineKey, {
    get orientation() {
      return orientation
    },
    get size() {
      return size
    },
    get labels() {
      return { ...DEFAULT_STATUS_LABELS, ...statusLabels }
    },
    get version() {
      return version
    },
    register() {
      version += 1
      return () => (version += 1)
    },
  })

  // Items that change places neither join nor leave, so the list watches its own children.
  let root = $state<HTMLOListElement | null>(null)
  $effect(() => {
    if (!root) return
    const observer = new MutationObserver(() => (version += 1))
    observer.observe(root, { childList: true })
    return () => observer.disconnect()
  })

  // True while the scroll region is wider inside than out, so it can scroll sideways.
  let scroll = $state<HTMLDivElement | null>(null)
  let overflows = $state(false)
  $effect(() => {
    const node = scroll
    if (!node || orientation !== "horizontal") return
    const measure = () => {
      overflows = node.scrollWidth > node.clientWidth
    }
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    if (node.firstElementChild) observer.observe(node.firstElementChild)
    return () => observer.disconnect()
  })
</script>

{#snippet list()}
  <ol bind:this={root} data-slot="timeline" {...rest} data-orientation={orientation} data-size={size} class={cn(timelineRootClassNames[orientation], className)}>{@render children?.()}</ol>
{/snippet}

{#if orientation === "horizontal"}
  <!-- Keyboard users only need a tab stop when there is something to scroll. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div bind:this={scroll} data-slot="timeline-scroll" role="region" aria-label={scrollLabel} tabindex={overflows ? 0 : undefined} class={timelineScrollClassName}>
    {@render list()}
  </div>
{:else}
  {@render list()}
{/if}
