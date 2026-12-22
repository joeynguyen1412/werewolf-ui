<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { cardMediaClassName, type CardPartProps } from "."

  let { class: className, children, ...rest }: CardPartProps = $props()
</script>

<div {...rest} data-slot="card-media" class={cn(cardMediaClassName, className)}>{@render children?.()}</div>
