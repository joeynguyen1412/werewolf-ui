<script lang="ts">
  import { getContext } from "svelte"
  import type { ClassValue } from "svelte/elements"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { STEP_KEYS, areaBackground, clamp, colorPickerAreaClassName, colorPickerKey, colorPickerThumbClassName, useDrag, type Axis, type ColorPickerContext, type Hsv } from "."

  // The saturation and brightness area: drag anywhere in it, or move its thumb with the arrow keys.
  let { class: className }: { class?: ClassValue } = $props()
  const picker = getContext<ColorPickerContext | undefined>(colorPickerKey)
  if (!picker) throw new Error("ColorPicker parts must be used inside ColorPicker")
  const color = picker.state
  const drag = useDrag(
    () => {
      picker!.revertHex.value?.()
      picker!.areaThumb?.focus()
    },
    ({ x, y }) => color.apply({ h: color.hsv.h, s: x * 100, v: (1 - y) * 100 }),
    color.commit,
    () => picker!.disabled,
  )
  $effect(() => {
    if (picker!.disabled) drag.stop()
  })
  $effect(() => () => drag.detach())

  function onkeydown(e: KeyboardEvent) {
    if (picker!.disabled || !STEP_KEYS.has(e.key)) return
    const { h, s, v } = color.hsv
    const step = e.shiftKey || e.key === "PageUp" || e.key === "PageDown" ? 10 : 1
    let next: Hsv
    let moved: Axis
    switch (e.key) {
      case "ArrowLeft":
      case "ArrowRight":
        moved = "saturation"
        next = { h, s: clamp(Math.round(s) + (e.key === "ArrowRight" ? step : -step), 0, 100), v }
        break
      case "ArrowUp":
      case "ArrowDown":
      case "PageUp":
      case "PageDown":
        moved = "brightness"
        next = { h, s, v: clamp(Math.round(v) + (e.key === "ArrowUp" || e.key === "PageUp" ? step : -step), 0, 100) }
        break
      case "Home":
        moved = "saturation"
        next = { h, s: 0, v }
        break
      default:
        moved = "saturation"
        next = { h, s: 100, v }
    }
    e.preventDefault()
    color.axis = moved
    color.apply(next)
    color.commit()
  }

  const now = $derived(Math.round(color.axis === "saturation" ? color.hsv.s : color.hsv.v))
  const valueText = $derived(`${color.hex}, ${color.axis === "saturation" ? picker.labels.saturation : picker.labels.brightness} ${now}%`)
  const thumb = (element: HTMLElement) => {
    picker!.areaThumb = element
    return () => {
      if (picker!.areaThumb === element) picker!.areaThumb = null
    }
  }
</script>

<!-- Dragging here moves the thumb; a bottom Sheet around it must not take the drag as a swipe. -->
<div data-slot="color-picker-area" data-sheet-swipe-ignore="" class={cn(colorPickerAreaClassName, className)} style={`background: ${areaBackground(color.hsv.h)}`} {...drag.handlers}>
  <div
    data-slot="color-picker-area-thumb"
    role="slider"
    tabindex={picker.disabled ? undefined : 0}
    aria-disabled={picker.disabled || undefined}
    aria-label={picker.labels.area}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={now}
    aria-valuetext={valueText}
    class={colorPickerThumbClassName}
    style={`left: ${color.hsv.s}%; top: ${100 - color.hsv.v}%`}
    {onkeydown}
    {@attach thumb}
  ></div>
</div>
