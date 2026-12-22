<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { cardTitleClassName, type CardPartProps } from "."

  let { class: className, children, ...rest }: CardPartProps = $props()
</script>

<h3 {...rest} data-slot="card-title" class={cn(cardTitleClassName, className)}>{@render children?.()}</h3>
