<script lang="ts">
  import { AlertDialog as AlertDialogPrimitive } from "bits-ui"

  import { omitProps } from "@/registry/werewolf/svelte/lib/props"
  import { Button, type ButtonProps } from "@/registry/werewolf/svelte/ui/button"
  
  // Only closes. It gets focus when the dialog opens, so a stray Enter loses nothing.
  let { id, variant = "secondary", children, onclick, ...rest }: ButtonProps = $props()
  type Press = (event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) => void
</script>

<AlertDialogPrimitive.Cancel id={id ?? undefined}>
  {#snippet child({ props })}
    <!-- Your handler runs first; event.preventDefault() in it keeps the dialog open. -->
    <Button
      data-slot="alert-dialog-cancel"
      {...rest}
      {...omitProps(props, ["data-state"])}
      {variant}
      onclick={(event) => {
        onclick?.(event)
        if (!event.defaultPrevented) (props.onclick as Press | undefined)?.(event)
      }}
    >
      {@render children?.()}
    </Button>
  {/snippet}
</AlertDialogPrimitive.Cancel>
