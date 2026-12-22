<script lang="ts">
  import { setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { buttonGroupKey, type ButtonGroupContext } from "@/registry/werewolf/svelte/ui/button"
  import { GROUP_SHADOW, SECONDARY_SEAM, buttonGroupVariants, type ButtonGroupAttributes, type ButtonGroupProps } from "."

  let { orientation = "horizontal", attached = true, size = "lg", variant = "secondary", fullWidth = false, class: className, children, ...rest }: ButtonGroupProps & ButtonGroupAttributes =
    $props()
  // size and variant reach the Buttons inside as defaults. A Button that sets its own size or variant keeps it.
  setContext<ButtonGroupContext>(buttonGroupKey, {
    get size() {
      return size
    },
    get variant() {
      return variant
    },
  })
</script>

<div
  {...rest}
  role="group"
  data-slot="button-group"
  data-orientation={orientation}
  data-attached={attached || undefined}
  data-size={size}
  data-variant={variant}
  class={cn(buttonGroupVariants({ orientation, attached, fullWidth }), attached && GROUP_SHADOW[variant], attached && variant === "secondary" && SECONDARY_SEAM[orientation], className)}
>
  {@render children?.()}
</div>
