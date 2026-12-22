<script lang="ts">
  import { getContext } from "svelte"
  import { createAttachmentKey } from "svelte/attachments"

  import { popoverKey, type PopoverAnchorProps, type PopoverContext } from "."

  // Positions the panel against another element than the trigger, such as a whole input group.
  let { child, children, ...rest }: PopoverAnchorProps = $props()
  const popover = getContext<PopoverContext>(popoverKey)
  const anchorProps = $derived({
    ...rest,
    "data-slot": "popover-anchor",
    [createAttachmentKey()]: (element: HTMLElement) => {
      popover.anchor = element
      return () => {
        if (popover.anchor === element) popover.anchor = null
      }
    },
  })
</script>

{#if child}
  {@render child({ props: anchorProps })}
{:else}
  <div {...anchorProps}>{@render children?.()}</div>
{/if}
