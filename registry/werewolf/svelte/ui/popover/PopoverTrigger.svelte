<script lang="ts">
  import { getContext } from "svelte"
  import { Popover as PopoverPrimitive } from "bits-ui"

  import { popoverKey, type PopoverContext, type PopoverTriggerProps } from "."

  // child puts the trigger's behavior on your own Button: spread the props it gets.
  let { child, children, ref = $bindable(null), ...rest }: PopoverTriggerProps = $props()
  const popover = getContext<PopoverContext>(popoverKey)
  $effect(() => {
    const el = ref
    popover.trigger = el
    return () => {
      if (popover.trigger === el) popover.trigger = null
    }
  })
</script>

<PopoverPrimitive.Trigger data-slot="popover-trigger" bind:ref {...rest} {child} {children} />
