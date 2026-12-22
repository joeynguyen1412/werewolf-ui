<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { cardMediaClassName, type CardPartProps } from "."

  let { class: className, children, ...rest }: CardPartProps = $props()
</script>

<div data-slot="card-media" {...rest} class={cn(cardMediaClassName, className)}>{@render children?.()}</div>
