<script lang="ts">
  import { setContext, untrack } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { tabsKey, tabsRootClassName, type TabsContext, type TabsEntry, type TabsProps } from "."

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    orientation = "horizontal",
    activationMode = "automatic",
    dir,
    class: className,
    children,
    ...rest
  }: TabsProps = $props()
  // Uncontrolled, the tabs start from defaultValue and keep their own selection.
  // svelte-ignore state_referenced_locally
  let own = $state(defaultValue)
  const current = $derived(value ?? own)
  const uid = $props.id()
  let items = $state.raw<TabsEntry[]>([])
  const enabled = $derived(items.filter((item) => !item.disabled))
  const tabStop = $derived(enabled.find((item) => item.value === current) ?? enabled[0])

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
    // Untracked, so the item's effect that registers it never reruns on the list it writes.
    register(item) {
      untrack(() => (items = [...items, item]))
      return () => untrack(() => (items = items.filter((other) => other !== item)))
    },
    isTabStop: (item) => item === tabStop,
  })
</script>

<div data-slot="tabs" {...rest} {...dir ? { dir } : {}} data-orientation={orientation} class={cn(tabsRootClassName, className)}>
  {@render children?.()}
</div>
