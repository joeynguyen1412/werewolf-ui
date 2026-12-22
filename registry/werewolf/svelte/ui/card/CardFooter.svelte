<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { cardFooterClassName, type CardPartProps } from "."

  let { class: className, children, ...rest }: CardPartProps = $props()
</script>

<div data-slot="card-footer" {...rest} class={cn(cardFooterClassName, className)}>{@render children?.()}</div>
