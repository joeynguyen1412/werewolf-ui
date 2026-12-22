<script lang="ts">
  import { setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { tabsKey, tabsRootClassName, type TabsContext, type TabsProps } from "."

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    orientation = "horizontal",
    activationMode = "automatic",
    dir = "ltr",
    class: className,
    children,
    ...rest
  }: TabsProps = $props()
  // Uncontrolled, the tabs start from defaultValue and keep their own selection.
  // svelte-ignore state_referenced_locally
  let own = $state(defaultValue)
  const current = $derived(value ?? own)
  const uid = $props.id()

  setContext<TabsContext>(tabsKey, {
    get value() {
      return current
    },
    get orientation() {
      return orientation
    },
    get activationMode() {
      return activationMode
    },
    baseId: uid,
    select(next) {
      if (next === current) return
      own = next
      value = next
      onValueChange?.(next)
    },
  })
</script>

<div {...rest} {dir} data-orientation={orientation} data-slot="tabs" class={cn(tabsRootClassName, className)}>
  {@render children?.()}
</div>
