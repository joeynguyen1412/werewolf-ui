<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { cardHeaderClassName, type CardPartProps } from "."

  let { class: className, children, ...rest }: CardPartProps = $props()
</script>

<div data-slot="card-header" {...rest} class={cn(cardHeaderClassName, className)}>{@render children?.()}</div>
