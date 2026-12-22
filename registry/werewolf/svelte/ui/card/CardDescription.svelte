<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { cardDescriptionClassName, type CardPartProps } from "."

  let { class: className, children, ...rest }: CardPartProps = $props()
</script>

<p {...rest} data-slot="card-description" class={cn(cardDescriptionClassName, className)}>{@render children?.()}</p>
