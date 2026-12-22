<script lang="ts">
  import IconStar from "@tabler/icons-svelte-runes/icons/star"
  import IconStarFilled from "@tabler/icons-svelte-runes/icons/star-filled"

  import { ratingGlyphClassName } from "."

  let { index, fraction, size, rtl, disabled }: { index: number; fraction: number; size: number; rtl: boolean; disabled: boolean } = $props()
  const uid = $props.id()
  const fillId = $derived(`rf${uid.replace(/[^a-zA-Z0-9_-]/g, "")}i${index}`)
  const partial = $derived(fraction > 0 && fraction < 1)
  // The icon draws an <svg>, so its inline style is a string: the warning color, and the gradient as the fill.
  const glyphColor = $derived(disabled ? "var(--color-icon-disabled)" : "var(--color-warning)")
  const glyphStyle = $derived(`color: ${glyphColor}; fill: url(#${fillId})`)
</script>

<span data-slot="rating-icon" aria-hidden="true">
  {#if partial}
    <IconStar
      {size}
      class={ratingGlyphClassName}
      fill={`url(#${fillId})`}
      style={glyphStyle}
    >
      <defs>
        <linearGradient id={fillId} x1={rtl ? "1" : "0"} x2={rtl ? "0" : "1"} y1="0" y2="0">
          <stop offset={`${fraction * 100}%`} stop-color="currentColor" />
          <stop offset={`${fraction * 100}%`} stop-color="transparent" />
        </linearGradient>
      </defs>
    </IconStar>
  {:else if fraction >= 1}
    <IconStarFilled {size} class={ratingGlyphClassName} />
  {:else}
    <IconStar {size} class={ratingGlyphClassName} />
  {/if}
</span>
