<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { sliderGroupClassName, type SliderGroupProps } from "."

  // Lines up the names and the values of the inline sliders inside it.
  let { class: className, children, ...rest }: SliderGroupProps = $props()
</script>

<div {...rest} role="group" data-slot="slider-group" class={cn(sliderGroupClassName, className)}>{@render children?.()}</div>
