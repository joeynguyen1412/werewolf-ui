<script lang="ts">
  import { getContext, onDestroy, onMount } from "svelte"
  import IconGripHorizontal from "@tabler/icons-svelte-runes/icons/grip-horizontal"
  import IconGripVertical from "@tabler/icons-svelte-runes/icons/grip-vertical"

  import { cn } from "@/registry/werewolf/lib/utils"
  import {
    resizableGripClassName,
    resizableGripSizeClassNames,
    resizableGroupKey,
    resizableHandleClassName,
    resizableHandleOrientationClassNames,
    resizableKeyTarget,
    type ResizableGroupContext,
    type ResizableHandleProps,
  } from "."

  // A handle sits after the panel it resizes, between that panel and the next.
  let { label, withHandle = false, class: className, onkeydown, onpointerdown, ...rest }: ResizableHandleProps = $props()
  const injected = getContext<ResizableGroupContext | undefined>(resizableGroupKey)
  if (!injected) throw new Error("ResizablePanel and ResizableHandle must be used inside ResizablePanelGroup")
  const group = injected
  let element = $state<HTMLDivElement>()
  const written = group.handleIndex()
  const index = $derived(element ? group.handleIndex(element) : written)
  onMount(() => {
    const page = element!.getRootNode() as Document | ShadowRoot
    const sides = group.panels.map(({ id }) => page.getElementById(id)?.compareDocumentPosition(element!) ?? 0)
    const between = [Node.DOCUMENT_POSITION_FOLLOWING, Node.DOCUMENT_POSITION_PRECEDING].every((side) => sides.some((found) => found & side))
    if (!between) throw new Error("ResizableHandle must sit between two ResizablePanels")
  })

  const horizontal = $derived(group.orientation === "horizontal")
  // The next panel renders after the handle, so on the server its limits are not known yet; they fill in once mounted.
  const ready = $derived(Boolean(group.panels[index] && group.panels[index + 1]))
  const panel = $derived(group.panels[index])
  const size = $derived(group.sizes[index] ?? 50)
  const nextSize = $derived(group.sizes[index + 1] ?? 50)
  const min = $derived(Math.max(panel?.minSize ?? 0, size + nextSize - (group.panels[index + 1]?.maxSize ?? 100)))
  const max = $derived(Math.min(panel?.maxSize ?? 100, size + nextSize - (group.panels[index + 1]?.minSize ?? 0)))
  let dragging = $state(false)
  const rtl = (element: Element) => typeof getComputedStyle !== "undefined" && getComputedStyle(element).direction === "rtl"

  function keydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onkeydown?.(event)
    if (event.defaultPrevented) return
    const target = resizableKeyTarget(size, event.key, { min, max, step: group.keyboardStep, orientation: group.orientation, dir: horizontal && rtl(event.currentTarget) ? "rtl" : "ltr" })
    if (target === null) return
    event.preventDefault()
    group.resize(index, target)
    group.commit()
  }

  let stopDrag: (() => void) | null = null
  onDestroy(() => stopDrag?.())

  // The line takes the focus color from data-dragging while it moves, not a focus ring.
  function pointerdown(event: PointerEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onpointerdown?.(event)
    if (event.defaultPrevented || event.button !== 0) return
    const box = group.group()?.getBoundingClientRect()
    if (!box) return
    stopDrag?.()
    const perPixel = 100 / ((horizontal ? box.width : box.height) || 1)
    // No text selection while the handle moves.
    event.preventDefault()
    const handle = event.currentTarget
    const pointerId = event.pointerId
    const sign = horizontal && rtl(handle) ? -1 : 1
    const start = size
    const startX = event.clientX
    const startY = event.clientY
    const clamp = (next: number) => Math.min(Math.max(next, min), max)
    dragging = true
    try {
      handle.setPointerCapture?.(pointerId)
    } catch {
      // Synthetic pointer events in headless tests may have no active pointer id to capture.
    }
    const move = (pointer: PointerEvent) => {
      if (pointer.pointerId !== pointerId) return
      group.resize(index, clamp(start + (horizontal ? pointer.clientX - startX : pointer.clientY - startY) * sign * perPixel))
    }
    const detach = () => {
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", end)
      window.removeEventListener("pointercancel", end)
      handle.removeEventListener("lostpointercapture", onLostCapture)
      stopDrag = null
    }
    const end = (pointer?: PointerEvent) => {
      if (pointer && pointer.pointerId !== pointerId) return
      detach()
      try {
        handle.releasePointerCapture?.(pointerId)
      } catch {
        // Already released when capture was lost or synthetic.
      }
      if (dragging) {
        dragging = false
        group.commit()
      }
    }
    const onLostCapture = () => end()
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", end)
    window.addEventListener("pointercancel", end)
    handle.addEventListener("lostpointercapture", onLostCapture)
    stopDrag = detach
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
  bind:this={element}
  data-slot="resizable-handle"
  {...rest}
  role="separator"
  tabindex="0"
  aria-label={label}
  aria-controls={panel?.id}
  aria-orientation={horizontal ? "vertical" : "horizontal"}
  aria-valuenow={ready ? Math.round(size) : undefined}
  aria-valuemin={ready ? Math.round(min) : undefined}
  aria-valuemax={ready ? Math.round(max) : undefined}
  data-dragging={dragging || undefined}
  class={cn(resizableHandleClassName, resizableHandleOrientationClassNames[group.orientation], "touch-none", className)}
  onkeydown={keydown}
  onpointerdown={pointerdown}
>
  {#if withHandle}
    <span data-slot="resizable-grip" aria-hidden="true" class={cn(resizableGripClassName, resizableGripSizeClassNames[group.orientation])}>
      {#if horizontal}<IconGripVertical size={16} />{:else}<IconGripHorizontal size={16} />{/if}
    </span>
  {/if}
</div>
