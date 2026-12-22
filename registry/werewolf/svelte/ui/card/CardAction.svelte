<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { cardActionClassName, type CardPartProps } from "."

  let { class: className, children, ...rest }: CardPartProps = $props()
</script>

<div data-slot="card-action" {...rest} class={cn(cardActionClassName, className)}>{@render children?.()}</div>
