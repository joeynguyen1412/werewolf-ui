<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { pressableControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { toggleVariants, type ToggleProps } from "."

  let {
    variant = "default",
    size = "md",
    iconOnly = false,
    defaultPressed = false,
    pressed = $bindable(),
    onPressedChange,
    disabled,
    type = "button",
    class: className,
    children,
    onclick,
    ...rest
  }: ToggleProps = $props()

  // Uncontrolled, the toggle starts from defaultPressed and keeps its own state.
  // svelte-ignore state_referenced_locally
  let own = $state(defaultPressed)
  const on = $derived(pressed ?? own)

  let button = $state<HTMLButtonElement | null>(null)
  useAgentControl(() => pressableControl(() => button))

  function press(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
    onclick?.(event)
    if (event.defaultPrevented || disabled) return
    const next = !on
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    own = false
    pressed = next
    onPressedChange?.(next)
  }
</script>

<button
  data-slot="toggle"
  {...rest}
  bind:this={button}
  {type}
  aria-pressed={on}
  data-state={on ? "on" : "off"}
  data-disabled={disabled ? "" : undefined}
  {disabled}
  data-variant={variant}
  data-size={size}
  data-icon-only={iconOnly || undefined}
  class={cn(toggleVariants({ variant, size, iconOnly }), className)}
  onclick={press}
>
  {@render children?.()}
</button>
