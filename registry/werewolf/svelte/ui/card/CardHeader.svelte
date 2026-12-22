<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { cardHeaderClassName, type CardPartProps } from "."

  let { class: className, children, ...rest }: CardPartProps = $props()
</script>

<div {...rest} data-slot="card-header" class={cn(cardHeaderClassName, className)}>{@render children?.()}</div>
