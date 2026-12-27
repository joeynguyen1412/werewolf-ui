<script lang="ts">
  import { getContext, setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { choiceControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { indicatorStyle, useIndicatorBox } from "@/registry/werewolf/svelte/lib/indicator.svelte"
  import { rovingKeydown } from "@/registry/werewolf/svelte/lib/roving-focus"
  import {
    tabsIndicatorHorizontalClassName,
    tabsIndicatorLayerClassName,
    tabsIndicatorVariants,
    tabsIndicatorVerticalClassName,
    tabsKey,
    tabsListKey,
    tabsListVariants,
    type TabsContext,
    type TabsListContext,
    type TabsListProps,
  } from "."

  let { variant = "underline", size = "md", fullWidth = false, loop = true, class: className, children, onkeydown, ...rest }: TabsListProps = $props()
  const tabs = getContext<TabsContext>(tabsKey)
  setContext<TabsListContext>(tabsListKey, {
    get variant() {
      return variant
    },
    get size() {
      return size
    },
    get fullWidth() {
      return fullWidth
    },
  })

  let element = $state<HTMLDivElement | null>(null)
  useAgentControl(() =>
    choiceControl(() => element, {
      kind: "tabs",
      option: '[role="tab"]',
      selected: (tab) => tab.getAttribute("aria-selected") === "true",
      valueOf: (tab) => tab.getAttribute("data-value") ?? "",
    }),
  )
  // Null until measured, and wherever there is no layout, so the selected tab keeps drawing its own mark.
  const indicator = useIndicatorBox(() => element, { selected: "[role=tab][data-state=active]", items: "[role=tab]" })
  const segmented = $derived(variant === "segmented")
  // A vertical underline bar stands on the end edge and follows the tab down; the segment moves both ways.
  const verticalBar = $derived(tabs.orientation === "vertical" && !segmented)

  // The arrow keys move between the tabs; with automatic activation the tab they land on is selected.
  function keydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onkeydown?.(event)
    const tab = rovingKeydown(event, event.currentTarget, { items: "[role=tab]", orientation: tabs.orientation, loop })
    if (tab && tabs.activationMode === "automatic") tabs.select(tab.dataset.value!)
  }
</script>

<div
  data-slot="tabs-list"
  {...rest}
  bind:this={element}
  role="tablist"
  aria-orientation={tabs.orientation}
  data-roving-group=""
  data-orientation={tabs.orientation}
  data-variant={variant}
  data-size={size}
  data-full-width={fullWidth || undefined}
  data-indicator={indicator.box ? "" : undefined}
  class={cn(tabsListVariants({ variant, size, fullWidth }), className)}
  onkeydown={keydown}
>
  <!-- Once the indicator is placed the tabs stop drawing their own mark, so the selection never shows twice. -->
  {#if indicator.box}
    <span aria-hidden="true" class={tabsIndicatorLayerClassName}>
      <span
        data-slot="tabs-indicator"
        aria-hidden="true"
        class={cn(tabsIndicatorVariants({ variant }), verticalBar ? tabsIndicatorVerticalClassName : tabsIndicatorHorizontalClassName)}
        style={indicatorStyle(indicator.box, indicator.slide, segmented ? "both" : verticalBar ? "y" : "x")}
      ></span>
    </span>
  {/if}
  {@render children?.()}
</div>
