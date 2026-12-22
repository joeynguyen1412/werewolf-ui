<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { cardActionClassName, type CardPartProps } from "."

  let { class: className, children, ...rest }: CardPartProps = $props()
</script>

<div {...rest} data-slot="card-action" class={cn(cardActionClassName, className)}>{@render children?.()}</div>
