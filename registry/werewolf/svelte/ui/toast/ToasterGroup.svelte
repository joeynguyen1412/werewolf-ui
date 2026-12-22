<script lang="ts">
  import { onMount, setContext, type Snippet } from "svelte"
  import type { ClassValue } from "svelte/elements"

  import { cn } from "@/registry/werewolf/lib/utils"
  import Toast from "./Toast.svelte"
  import { closeToasts, forgetToast } from "./store.svelte"
  import {
    SWIPE_THRESHOLD,
    TOAST_DURATION,
    layoutToastStack,
    toastGroupKey,
    toastPositionKey,
    toastStackClassName,
    toastStackTopClassName,
    toastViewportBaseClassName,
    toastViewportPositionClassNames,
    type ToastGroupContext,
    type ToastPosition,
    type ToastPositionContext,
    type ToastRecord,
    type ToasterLabels,
  } from "."

  // The toasts of one position: its own list and stack, since a list sits in one place on the screen.
  let {
    position,
    stack = true,
    maxVisible = 3,
    words,
    shown,
    label,
    class: className,
    children,
  }: {
    position: ToastPosition
    stack?: boolean
    maxVisible?: number
    words: Required<ToasterLabels>
    shown: ToastRecord[]
    label?: string
    class?: ClassValue
    children?: Snippet
  } = $props()

  let viewport = $state<HTMLOListElement | null>(null)
  let hovered = $state(false)
  let focused = $state(false)
  const expanded = $derived(stack && (hovered || focused))
  const edge = $derived(position.startsWith("top") ? "top" : "bottom")
  // Every timer waits while the pointer is over the toasts, focus is in them or the window is in the background.
  let windowBlurred = $state(false)
  const paused = $derived(hovered || focused || windowBlurred)

  setContext<ToastPositionContext>(toastPositionKey, {
    get position() {
      return position
    },
  })
  setContext<ToastGroupContext>(toastGroupKey, {
    get viewport() {
      return viewport
    },
    get paused() {
      return paused
    },
    get region() {
      return words.region
    },
    duration: TOAST_DURATION,
    swipeThreshold: SWIPE_THRESHOLD,
  })

  function focusOut(event: FocusEvent) {
    if (!viewport?.contains(event.relatedTarget as Node | null)) focused = false
  }
  onMount(() => {
    // F8 moves focus to the toasts.
    const hotkey = (event: KeyboardEvent) => {
      if (event.key === "F8" && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) viewport?.focus()
    }
    const blur = () => (windowBlurred = true)
    const focus = () => (windowBlurred = false)
    document.addEventListener("keydown", hotkey)
    window.addEventListener("blur", blur)
    window.addEventListener("focus", focus)
    return () => {
      document.removeEventListener("keydown", hotkey)
      window.removeEventListener("blur", blur)
      window.removeEventListener("focus", focus)
    }
  })

  $effect(() => {
    if (viewport) return layoutToastStack(viewport, stack, expanded, Math.max(1, maxVisible), edge)
  })

  const regionLabel = $derived((label ?? `${words.region} ({hotkey})`).replace("{hotkey}", "F8"))
</script>

<div role="region" aria-label={regionLabel} tabindex="-1">
  <ol
    bind:this={viewport}
    tabindex="-1"
    data-slot="toast-viewport"
    data-position={position}
    data-stack={stack || undefined}
    data-expanded={expanded || undefined}
    class={cn(
      toastViewportBaseClassName,
      toastViewportPositionClassNames[position],
      stack ? (edge === "top" ? toastStackTopClassName : toastStackClassName) : edge === "top" && "flex-col-reverse",
      className,
    )}
    onpointerenter={() => (hovered = true)}
    onpointerleave={() => (hovered = false)}
    onfocusin={() => (focused = true)}
    onfocusout={focusOut}
  >
    {#each shown as record (record.key)}
      <Toast
        variant={record.variant}
        title={record.title}
        description={record.description}
        action={record.action}
        dismissible={record.dismissible}
        duration={record.duration}
        open={record.open}
        onOpenChange={(next) => (next ? undefined : closeToasts([record.key]))}
        onExit={() => forgetToast(record.key)}
      />
    {/each}
    {@render children?.()}
  </ol>
</div>
