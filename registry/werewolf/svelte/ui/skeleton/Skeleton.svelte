<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { cssLength, skeletonLastLineClassName, skeletonLinesClassName, skeletonVariants, type SkeletonProps } from "."

  let { shape = "text", size = "md", width, height, lines = 1, class: className, ...rest }: SkeletonProps = $props()
  const sized = $derived(shape === "circular" || shape === "control")
</script>

<!-- Hidden from screen readers: the region that loads sets aria-busy and says "Loading" (SkeletonGroup does both). -->
{#if shape === "text" && lines > 1}
  <div {...rest} data-slot="skeleton-lines" aria-hidden="true" class={cn(skeletonLinesClassName, className)} style:width={cssLength(width)}>
    {#each { length: lines }, i (i)}
      <div
        data-slot="skeleton"
        data-shape="text"
        class={cn(skeletonVariants({ shape }), i === lines - 1 && skeletonLastLineClassName)}
        style:height={cssLength(height)}
      ></div>
    {/each}
  </div>
{:else}
  <div
    {...rest}
    data-slot="skeleton"
    data-shape={shape}
    data-size={sized ? size : undefined}
    aria-hidden="true"
    class={cn(skeletonVariants({ shape, size }), className)}
    style:width={cssLength(width)}
    style:height={cssLength(height)}
  ></div>
{/if}
