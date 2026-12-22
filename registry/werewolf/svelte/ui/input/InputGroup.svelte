<script lang="ts">
  import { setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { focusInput, inputGroupKey, inputGroupVariants, type InputGroupContext, type InputGroupProps } from "."

  // The field box around an Input and real controls: an InputGroupButton, a Kbd hint in an InputGroupAddon.
  let { size = "md", class: className, children, onpointerdown, ...rest }: InputGroupProps = $props()
  setContext<InputGroupContext>(inputGroupKey, {
    get size() {
      return size
    },
  })

  function pointerdown(event: PointerEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onpointerdown?.(event)
    if (!event.defaultPrevented) focusInput(event)
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions: a press on the box focuses the input, which is the control. -->
<div {...rest} data-slot="input-group" data-size={size} class={cn(inputGroupVariants({ size }), className)} onpointerdown={pointerdown}>{@render children?.()}</div>
