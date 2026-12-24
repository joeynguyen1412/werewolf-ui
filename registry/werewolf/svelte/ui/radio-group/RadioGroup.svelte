<script lang="ts">
  import { setContext, untrack } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { choiceControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { rovingKeydown } from "@/registry/werewolf/svelte/lib/roving-focus"
  import { radioGroupKey, radioGroupVariants, type RadioGroupContext, type RadioGroupEntry, type RadioGroupProps } from "."

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    orientation = "vertical",
    variant = "default",
    disabled = false,
    required = false,
    name,
    loop = true,
    dir = "ltr",
    class: className,
    children,
    onkeydown,
    ...rest
  }: RadioGroupProps = $props()
  // Uncontrolled, the group starts from defaultValue and keeps its own pick.
  // svelte-ignore state_referenced_locally
  let own = $state(defaultValue)
  const current = $derived(value ?? own)
  // svelte-ignore state_referenced_locally
  const initialValue = current ?? ""
  let items = $state.raw<RadioGroupEntry[]>([])
  const enabled = $derived(items.filter((item) => !item.disabled))
  const tabStop = $derived(enabled.find((item) => item.value === current) ?? enabled[0])

  function select(next: string) {
    if (next === current) return
    own = next
    value = next
    onValueChange?.(next)
  }
  setContext<RadioGroupContext>(radioGroupKey, {
    get disabled() {
      return disabled
    },
    get variant() {
      return variant
    },
    get value() {
      return current
    },
    get required() {
      return required
    },
    get name() {
      return name
    },
    get orientation() {
      return orientation
    },
    initialValue,
    select,
    // Untracked, so the item's effect that registers it never reruns on the list it writes.
    register(item) {
      untrack(() => (items = [...items, item]))
      return () => untrack(() => (items = items.filter((other) => other !== item)))
    },
    isTabStop: (item) => item === tabStop,
  })

  let group = $state<HTMLDivElement | null>(null)
  useAgentControl(() =>
    choiceControl(() => group, {
      kind: "radiogroup",
      option: '[role="radio"]',
      selected: (element) => element.getAttribute("aria-checked") === "true",
      valueOf: (element) => (element as HTMLButtonElement).value,
    }),
  )

  // A form reset puts it back to what it started with, as a native control goes back to its default.
  $effect(() => {
    const page = group?.getRootNode()
    const reset = (event: Event) => {
      if (event.defaultPrevented || event.target !== group?.closest("form")) return
      if ((current ?? "") !== initialValue) select(initialValue)
    }
    page?.addEventListener("reset", reset)
    return () => page?.removeEventListener("reset", reset)
  })

  // The arrow keys move between the options and pick the one they land on, as native radios do.
  function keydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onkeydown?.(event)
    const radio = rovingKeydown(event, event.currentTarget, { items: "[role=radio]", orientation: "both", loop, dir })
    if (radio) select((radio as HTMLButtonElement).value)
  }
</script>

<div
  data-slot="radio-group"
  {...rest}
  bind:this={group}
  role="radiogroup"
  aria-required={required}
  aria-orientation={orientation}
  {dir}
  data-roving-group=""
  data-variant={variant}
  data-orientation={orientation}
  data-disabled={disabled ? "" : undefined}
  class={cn(radioGroupVariants({ orientation, variant }), className)}
  onkeydown={keydown}
>
  {@render children?.()}
</div>
