<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { cardContentClassName, type CardPartProps } from "."

  let { class: className, children, ...rest }: CardPartProps = $props()
</script>

<div {...rest} data-slot="card-content" class={cn(cardContentClassName, className)}>{@render children?.()}</div>
