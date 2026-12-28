<script lang="ts">
  import { setContext, untrack } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { toggleGroupControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { indicatorStyle, useIndicatorBox } from "@/registry/werewolf/svelte/lib/indicator.svelte"
  import { useInsideCompositeFocus } from "@/registry/werewolf/svelte/lib/composite-focus.svelte"
  import { rovingKeydown } from "@/registry/werewolf/svelte/lib/roving-focus"
  import { toggleGroupIndicatorClassName, toggleGroupKey, type ToggleGroupContext, type ToggleGroupEntry, type ToggleGroupProps } from "."

  let {
    type,
    value = $bindable(),
    defaultValue,
    onValueChange,
    variant = "default",
    size = "md",
    orientation = "horizontal",
    loop = true,
    disabled = false,
    dir,
    class: className,
    children,
    onkeydown,
    ...rest
  }: ToggleGroupProps = $props()
  // Uncontrolled, the group starts from defaultValue and keeps its own state.
  // svelte-ignore state_referenced_locally
  let own = $state(defaultValue)
  const current = $derived(value ?? own)
  const isOn = (item: string) => (Array.isArray(current) ? current.includes(item) : current === item)
  const insideComposite = useInsideCompositeFocus()
  let items = $state.raw<ToggleGroupEntry[]>([])
  let lastFocused = $state<string | undefined>()
  const enabled = $derived(items.filter((item) => !item.disabled))
  const tabStop = $derived(enabled.find((item) => item.value === lastFocused) ?? enabled.find((item) => isOn(item.value)) ?? enabled[0])

  setContext<ToggleGroupContext>(toggleGroupKey, {
    get variant() {
      return variant
    },
    get size() {
      return size
    },
    get single() {
      return type === "single"
    },
    get disabled() {
      return disabled
    },
    get orientation() {
      return orientation
    },
    isOn,
    // Untracked, so the item's effect that registers it never reruns on the list it writes.
    register(item) {
      untrack(() => (items = [...items, item]))
      return () => untrack(() => (items = items.filter((other) => other !== item)))
    },
    isTabStop: (item) => item === tabStop,
    get roving() {
      return !insideComposite
    },
    focused(item) {
      lastFocused = item
    },
    toggle(item) {
      const list = [current ?? []].flat()
      // A single group turns the item off on a second press, so nothing may be on.
      const next = type === "single" ? (isOn(item) ? "" : item) : isOn(item) ? list.filter((v) => v !== item) : [...list, item]
      // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
      own = undefined
      value = next
      onValueChange?.(next)
    },
  })

  let element = $state<HTMLDivElement | null>(null)
  useAgentControl(() => toggleGroupControl(() => element, { type }))
  const indicator = useIndicatorBox(() => element, {
    selected: '[data-slot="toggle-group-item"][data-state="on"]:not(:disabled)',
    items: '[data-slot="toggle-group-item"]',
  })
  // A single-choice group in the default variant is a segmented control: one seat slides to the item turned on.
  const sliding = $derived(type === "single" && variant === "default")
  const shown = $derived(sliding ? indicator.box : null)

  function keydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onkeydown?.(event)
    // Inside a Toolbar the toolbar moves focus, so the whole row keeps one Tab stop.
    if (!insideComposite) rovingKeydown(event, event.currentTarget, { items: '[data-slot="toggle-group-item"]', orientation, loop, dir })
  }
</script>

<!-- A single group is a radio group of radios; a multiple one a toolbar of toggle buttons. -->
<div
  data-slot="toggle-group"
  {...rest}
  bind:this={element}
  {...dir ? { dir } : {}}
  role={type === "single" ? "radiogroup" : "toolbar"}
  data-roving-group=""
  data-variant={variant}
  data-size={size}
  data-orientation={insideComposite ? undefined : orientation}
  data-indicator={shown ? "" : undefined}
  class={cn("relative flex w-fit items-center gap-xs data-[orientation=vertical]:flex-col", className)}
  onkeydown={keydown}
>
  <!-- Once the seat is placed the item that is on stops drawing its own, so the selection never shows twice. -->
  {#if shown}
    <span data-slot="toggle-group-indicator" aria-hidden="true" class={toggleGroupIndicatorClassName} style={indicatorStyle(shown, indicator.slide, "both")}></span>
  {/if}
  {@render children?.()}
</div>
