<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { matchesFocusVisible, sliderGripClassName, sliderInlineThumbClassName, sliderThumbClassName, sliderValueClassName, sliderValuePlacement } from "."

  // One thumb, in a wrapper placed along the track as React's primitive places it. Slider passes everything in.
  let {
    value,
    min,
    max,
    disabled,
    orientation,
    position,
    offset,
    label,
    labelledby,
    valueText,
    announceValueText,
    pressing,
    pressed,
    inline = false,
    onkeydown,
    onfocusthumb,
    measure,
  }: {
    value: number
    min: number
    max: number
    disabled: boolean
    orientation: "horizontal" | "vertical"
    /** Where the thumb's center sits along the track, from 0 to 100, from the start in reading order or the bottom. */
    position: number
    /** px that keep the thumb inside the track at either end. */
    offset: number
    label?: string
    labelledby?: string
    valueText?: string
    /** True with formatValue: screen readers read valueText instead of the bare number. */
    announceValueText: boolean
    pressing: boolean
    /** True from a press on the slider until it is let go, read during the focus the press causes. */
    pressed: () => boolean
    /** variant inline: a 2px handle line with no grip and no tooltip, since the value is always printed. */
    inline?: boolean
    onkeydown: (event: KeyboardEvent) => void
    onfocusthumb: () => void
    measure: (element: HTMLElement) => () => void
  } = $props()
  let focused = $state(false)
  // True after a keyboard move, or a keyboard focus (focus-visible); a pointer press turns it off.
  let keyboard = $state(false)
  const open = $derived(!inline && focused && (pressing || keyboard))
  const side = $derived(orientation === "vertical" ? "bottom" : "left")
</script>

<span style:transform={orientation === "vertical" ? "translateY(50%)" : "translateX(-50%)"} style:position="absolute" style:left={side === "left" ? `calc(${position}% + ${offset}px)` : undefined} style:bottom={side === "bottom" ? `calc(${position}% + ${offset}px)` : undefined}>
  <span
    role="slider"
    data-slot="slider-thumb"
    aria-label={label}
    aria-labelledby={labelledby}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuenow={value}
    aria-valuetext={announceValueText ? valueText : undefined}
    aria-orientation={orientation}
    data-orientation={orientation}
    data-disabled={disabled ? "" : undefined}
    tabindex={disabled ? undefined : 0}
    class={inline ? sliderInlineThumbClassName : sliderThumbClassName}
    onfocus={(event) => {
      focused = true
      onfocusthumb()
      // A press moves focus to the nearest thumb; that focus is not a keyboard one.
      keyboard = !pressed() && matchesFocusVisible(event.currentTarget)
    }}
    onblur={() => {
      focused = false
      keyboard = false
    }}
    onkeydown={(event) => {
      keyboard = true
      onkeydown(event)
    }}
    onpointerdown={() => (keyboard = false)}
    {@attach measure}
  >
    {#if !inline}<span aria-hidden="true" data-slot="slider-grip" class={sliderGripClassName}></span>{/if}
    {#if open && valueText !== undefined}
      <span data-slot="slider-value" aria-hidden="true" class={cn(sliderValueClassName, sliderValuePlacement[orientation])}>{valueText}</span>
    {/if}
  </span>
</span>
