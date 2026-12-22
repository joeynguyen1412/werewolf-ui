<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { cardClassName, cardVariantClassNames, type CardProps } from "."

  let { variant = "outline", size = "md", class: className, children, ...rest }: CardProps = $props()
</script>

<div
  data-slot="card"
  {...rest}
  data-variant={variant}
  data-size={size}
  data-dense={size === "sm" ? "" : undefined}
  class={cn(cardClassName, cardVariantClassNames[variant], className)}
>
  {@render children?.()}
</div>
