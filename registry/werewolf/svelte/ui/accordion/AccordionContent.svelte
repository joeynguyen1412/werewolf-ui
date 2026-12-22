<script lang="ts">
  import { getContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { usePresence } from "@/registry/werewolf/svelte/lib/presence.svelte"
  import { accordionBodyClassName, accordionContentClassName, accordionItemKey, accordionKey, type AccordionContentProps, type AccordionContext, type AccordionItemContext } from "."

  let { id, class: className, children }: AccordionContentProps = $props()
  const root = getContext<AccordionContext>(accordionKey)
  const item = getContext<AccordionItemContext>(accordionItemKey)
  const presence = usePresence(() => item.open)
</script>

<!-- A closed section keeps its region, hidden and empty, once its closing animation ends. -->
<div
  {@attach presence.attach}
  data-state={item.open ? "open" : "closed"}
  data-disabled={item.disabled ? "" : undefined}
  id={id ?? item.contentId}
  hidden={presence.present ? undefined : true}
  role="region"
  aria-labelledby={item.triggerId}
  data-orientation={root.orientation}
  data-slot="accordion-content"
  class={accordionContentClassName}
>
  {#if presence.present}<div class={cn(accordionBodyClassName, className)}>{@render children?.()}</div>{/if}
</div>
