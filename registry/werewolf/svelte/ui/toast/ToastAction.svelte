<script lang="ts">
  import { getContext } from "svelte"

  import { Button } from "@/registry/werewolf/svelte/ui/button"
  import { toastCloseKey, type ToastActionProps } from "."

  let { altText, class: className, onclick, children, ...rest }: ToastActionProps = $props()
  const close = getContext<(() => void) | undefined>(toastCloseKey)

  // One small secondary button. The toast closes when it is pressed.
  function press(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onclick?.(event)
    if (!event.defaultPrevented) close?.()
  }
</script>

<!-- Screen readers hear altText in its place when the toast arrives. -->
<Button data-slot="toast-action" {...rest} variant="secondary" size="sm" class={className} data-toast-announce-exclude="" data-toast-announce-alt={altText} onclick={press}>
  {@render children?.()}
</Button>
