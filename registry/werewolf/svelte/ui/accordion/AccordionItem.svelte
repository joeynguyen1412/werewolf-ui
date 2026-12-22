<script lang="ts">
  import { getContext, setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { accordionItemClassName, accordionItemKey, accordionKey, type AccordionContext, type AccordionItemContext, type AccordionItemProps } from "."

  let { value, disabled: disabledProp = false, class: className, children, ...rest }: AccordionItemProps = $props()
  const root = getContext<AccordionContext>(accordionKey)
  const uid = $props.id()
  const open = $derived(root.isOpen(value))
  const disabled = $derived(root.disabled || disabledProp)

  setContext<AccordionItemContext>(accordionItemKey, {
    get value() {
      return value
    },
    get open() {
      return open
    },
    get disabled() {
      return disabled
    },
    triggerId: `${uid}-trigger`,
    contentId: `${uid}-content`,
  })
</script>

<div
  data-slot="accordion-item"
  {...rest}
  data-state={open ? "open" : "closed"}
  data-disabled={disabled ? "" : undefined}
  data-orientation={root.orientation}
  data-value={value}
  class={cn(accordionItemClassName, className)}
>
  {@render children?.()}
</div>
