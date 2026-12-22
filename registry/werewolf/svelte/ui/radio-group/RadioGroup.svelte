<script lang="ts">
  import { setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { choiceControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { rovingKeydown } from "@/registry/werewolf/svelte/lib/roving-focus"
  import { radioGroupKey, radioGroupVariants, type RadioGroupContext, type RadioGroupProps } from "."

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
    select,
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

  // The arrow keys move between the options and pick the one they land on, as native radios do.
  function keydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onkeydown?.(event)
    const radio = rovingKeydown(event, event.currentTarget, { items: "[role=radio]", orientation: "both", loop, dir })
    if (radio) select((radio as HTMLButtonElement).value)
  }
</script>

<div
  {...rest}
  bind:this={group}
  role="radiogroup"
  aria-required={required}
  aria-orientation={orientation}
  {dir}
  data-roving-group=""
  data-slot="radio-group"
  data-variant={variant}
  data-orientation={orientation}
  data-disabled={disabled ? "" : undefined}
  class={cn(radioGroupVariants({ orientation, variant }), className)}
  onkeydown={keydown}
>
  {@render children?.()}
</div>
