<script lang="ts">
  import IconLoader2 from "@tabler/icons-svelte-runes/icons/loader-2"

  import { cn } from "@/registry/werewolf/lib/utils"

  // The same Tabler IconLoader2 as Input's spinner. It takes the label color and holds still under reduced motion. It
  // is decorative: aria-busy on the button carries the wait, and the button keeps its own name. `paused` keeps a
  // spinner that stays mounted (fading out with its label) at its angle instead of snapping back to the start.
  let { size, paused = false }: { size: number; paused?: boolean } = $props()
</script>

<IconLoader2 data-slot="button-spinner" {size} aria-hidden="true" class={cn("shrink-0 motion-safe:animate-spin", paused && "[animation-play-state:paused]")} />
