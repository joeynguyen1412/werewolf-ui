<script lang="ts">
  import type { ClassValue } from "svelte/elements"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { colorPickerSwatchClassName, colorPickerSwatchSizeClassName, type ColorPickerSize } from "."

  let { color, size, class: className }: { color: string; size: ColorPickerSize; class?: ClassValue } = $props()
</script>

<span data-slot="color-picker-swatch" aria-hidden="true" class={cn(colorPickerSwatchClassName, colorPickerSwatchSizeClassName[size], className)} style={`background-color: ${color}`}></span>
