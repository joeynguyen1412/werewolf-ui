<script lang="ts">
  import { getContext } from "svelte"
  import { AlertDialog as AlertDialogPrimitive } from "bits-ui"

  import { omitProps } from "@/registry/werewolf/svelte/lib/props"
  import { Button, type ButtonProps } from "@/registry/werewolf/svelte/ui/button"
    import { alertDialogCloseKey } from "."

  // The button that does the destructive thing. Label it with the action ("Delete project"), never "Continue" or "OK".
  let { id, variant = "destructive", children, onclick, ...rest }: ButtonProps = $props()
  const close = getContext<() => void>(alertDialogCloseKey)
  // Your handler runs first; it can keep the dialog open with event.preventDefault(), for work that may fail.
  function press(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onclick?.(event)
    if (!event.defaultPrevented) close()
  }
</script>

<AlertDialogPrimitive.Action id={id ?? undefined}>
  {#snippet child({ props })}
    <Button data-slot="alert-dialog-action" {...rest} {...omitProps(props, ["data-state"])} {variant} onclick={press}>{@render children?.()}</Button>
  {/snippet}
</AlertDialogPrimitive.Action>
