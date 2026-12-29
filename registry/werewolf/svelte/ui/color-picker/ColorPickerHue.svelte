<script lang="ts">
  import { getContext } from "svelte"
  import type { ClassValue } from "svelte/elements"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { STEP_KEYS, clamp, colorPickerHueClassName, colorPickerHueGripClassName, colorPickerHueThumbClassName, colorPickerKey, hueBackground, useDrag, type ColorPickerContext } from "."

  // The hue bar: drag along it, or move its thumb with the arrow keys.
  let { class: className }: { class?: ClassValue } = $props()
  const picker = getContext<ColorPickerContext | undefined>(colorPickerKey)
  if (!picker) throw new Error("ColorPicker parts must be used inside ColorPicker")
  const color = picker.state
  let thumb = $state<HTMLElement | null>(null)
  const drag = useDrag(
    () => {
      picker!.revertHex.value?.()
      thumb?.focus()
    },
    ({ x }) => color.apply({ ...color.hsv, h: x * 359 }),
    color.commit,
    () => picker!.disabled,
  )
  $effect(() => {
    if (picker!.disabled) drag.stop()
  })
  $effect(() => () => drag.detach())

  function onkeydown(e: KeyboardEvent) {
    if (picker!.disabled || !STEP_KEYS.has(e.key)) return
    const { h } = color.hsv
    const step = e.shiftKey || e.key === "PageUp" || e.key === "PageDown" ? 10 : 1
    let next: number
    if (e.key === "Home") next = 0
    else if (e.key === "End") next = 359
    else next = clamp(Math.round(h) + (e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "PageUp" ? step : -step), 0, 359)
    e.preventDefault()
    color.apply({ ...color.hsv, h: next })
    color.commit()
  }

  const now = $derived(Math.round(color.hsv.h))
</script>

<!-- Dragging here moves the thumb; a bottom Sheet around it must not take the drag as a swipe. -->
<div data-slot="color-picker-hue" data-sheet-swipe-ignore="" class={cn(colorPickerHueClassName, className)} style={`background: ${hueBackground}`} {...drag.handlers}>
  <div
    bind:this={thumb}
    data-slot="color-picker-hue-thumb"
    role="slider"
    tabindex={picker.disabled ? undefined : 0}
    aria-disabled={picker.disabled || undefined}
    aria-label={picker.labels.hue}
    aria-valuemin={0}
    aria-valuemax={359}
    aria-valuenow={now}
    aria-valuetext={`${color.hex}, ${now}°`}
    class={colorPickerHueThumbClassName}
    style={`left: ${(color.hsv.h / 359) * 100}%; top: 50%`}
    {onkeydown}
  >
    <span aria-hidden="true" class={colorPickerHueGripClassName}></span>
  </div>
</div>
