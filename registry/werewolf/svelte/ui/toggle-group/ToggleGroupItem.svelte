<script lang="ts">
  // In a single group each item is a radio (aria-checked); in a multiple group a toggle button (aria-pressed).
  import { getContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { toggleVariants } from "@/registry/werewolf/svelte/ui/toggle"
  import { toggleGroupItemClassName, toggleGroupKey, toggleGroupSlidingItemClassName, type ToggleGroupContext, type ToggleGroupItemProps } from "."

  let { value, variant, size, iconOnly = false, disabled: disabledProp = false, class: className, children, onclick, onfocus, ...rest }: ToggleGroupItemProps = $props()
  const group = getContext<ToggleGroupContext>(toggleGroupKey)
  const itemVariant = $derived(variant ?? group.variant)
  const itemSize = $derived(size ?? group.size)
  const on = $derived(group.isOn(value))
  const disabled = $derived(group.disabled || disabledProp)
  const entry = {
    get value() {
      return value
    },
    get disabled() {
      return disabled
    },
  }
  $effect(() => group.register(entry))

  function press(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onclick?.(event)
    if (!event.defaultPrevented && !disabled) group.toggle(value)
  }
</script>

<button
  data-slot="toggle-group-item"
  {...rest}
  type="button"
  data-state={on ? "on" : "off"}
  data-disabled={disabled ? "" : undefined}
  disabled={disabled || undefined}
  role={group.single ? "radio" : undefined}
  aria-checked={group.single ? on : undefined}
  aria-pressed={group.single ? undefined : on}
  data-variant={itemVariant}
  data-size={itemSize}
  data-icon-only={iconOnly || undefined}
  data-value={value}
  data-orientation={group.roving ? group.orientation : undefined}
  {...(group.roving ? { tabindex: group.isTabStop(entry) ? 0 : -1 } : {})}
  class={cn(toggleVariants({ variant: itemVariant, size: itemSize, iconOnly }), toggleGroupItemClassName, toggleGroupSlidingItemClassName, className)}
  onclick={press}
  onfocus={(event) => {
    onfocus?.(event)
    group.focused(value)
  }}
>
  {@render children?.()}
</button>
