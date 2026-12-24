<script lang="ts">
  import { getContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { tabsContentId, tabsKey, tabsListKey, tabsTriggerId, tabsTriggerVariants, type TabsContext, type TabsListContext, type TabsTriggerProps } from "."

  // An icon-only tab has no visible text, so it must carry its name in aria-label.
  let { value, iconOnly = false, disabled = false, class: className, children, onmousedown, onkeydown, onfocus, ...rest }: TabsTriggerProps = $props()
  const tabs = getContext<TabsContext>(tabsKey)
  const list = getContext<TabsListContext | undefined>(tabsListKey)
  const selected = $derived(tabs.value === value)
  const entry = {
    get value() {
      return value
    },
    get disabled() {
      return disabled
    },
  }
  $effect(() => tabs.register(entry))

  // A press selects on mouse down, like a native tab; Enter and Space select too, and with automatic activation focus
  // alone does.
  function mousedown(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onmousedown?.(event)
    if (!disabled && event.button === 0 && !event.ctrlKey && !event.defaultPrevented) tabs.select(value)
    else if (!event.defaultPrevented) event.preventDefault()
  }
  function keydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onkeydown?.(event)
    if (!event.defaultPrevented && (event.key === " " || event.key === "Enter")) tabs.select(value)
  }
  function focus(event: FocusEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onfocus?.(event)
    if (!selected && !disabled && tabs.activationMode === "automatic") tabs.select(value)
  }
</script>

<button
  data-slot="tabs-trigger"
  {...rest}
  type="button"
  role="tab"
  aria-selected={selected}
  aria-controls={tabsContentId(tabs.baseId, value)}
  data-state={selected ? "active" : "inactive"}
  data-disabled={disabled ? "" : undefined}
  disabled={disabled || undefined}
  id={tabsTriggerId(tabs.baseId, value)}
  data-value={value}
  data-icon-only={iconOnly || undefined}
  tabindex={(selected && !disabled) || tabs.isTabStop(entry) ? 0 : -1}
  data-orientation={tabs.orientation}
  class={cn(tabsTriggerVariants({ variant: list?.variant ?? "underline", size: list?.size ?? "md", fullWidth: list?.fullWidth ?? false, iconOnly }), className)}
  onmousedown={mousedown}
  onkeydown={keydown}
  onfocus={focus}
>
  {@render children?.()}
</button>
