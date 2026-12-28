<script lang="ts">
  import { onMount, setContext, type Snippet } from "svelte"
  import type { ClassValue, HTMLAttributes } from "svelte/elements"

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
    ...rest
  }: {
    position: ToastPosition
    stack?: boolean
    maxVisible?: number
    words: Required<ToasterLabels>
    shown: ToastRecord[]
    label?: string
    class?: ClassValue
    children?: Snippet
  } & Omit<HTMLAttributes<HTMLOListElement>, "class" | "children"> = $props()

  let viewport = $state<HTMLOListElement | null>(null)
  let hovered = $state(false)
  let focused = $state(false)
  let keyboard = $state(false)
  const expanded = $derived(stack && (hovered || focused))
  const edge = $derived(position.startsWith("top") ? "top" : "bottom")
  // Every timer waits while the pointer is over the toasts, keyboard focus is in them or the page is in the background.
  // The focus a press leaves behind only spreads the stack.
  let background = $state(false)
  const paused = $derived(hovered || keyboard || background)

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

  function focusIn(event: FocusEvent) {
    focused = true
    keyboard = (event.target as Element).matches(":focus-visible")
  }
  function focusOut(event: FocusEvent) {
    if (viewport?.contains(event.relatedTarget as Node | null)) return
    focused = false
    keyboard = false
  }
  onMount(() => {
    // F8 moves focus to the toasts.
    const hotkey = (event: KeyboardEvent) => {
      if (event.key === "F8" && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) viewport?.focus()
    }
    let blurred = false
    const check = () => (background = document.hidden || blurred)
    // A frame that loses focus to the page around it is still in sight, so only a top page counts a lost focus.
    const blur = () => {
      blurred = window.parent === window
      check()
    }
    const focus = () => {
      blurred = false
      check()
    }
    document.addEventListener("keydown", hotkey)
    window.addEventListener("blur", blur)
    window.addEventListener("focus", focus)
    document.addEventListener("visibilitychange", check)
    check()
    return () => {
      document.removeEventListener("keydown", hotkey)
      window.removeEventListener("blur", blur)
      window.removeEventListener("focus", focus)
      document.removeEventListener("visibilitychange", check)
    }
  })

  $effect(() => {
    if (viewport) return layoutToastStack(viewport, stack, expanded, Math.max(1, maxVisible), edge)
  })

  const regionLabel = $derived((label ?? `${words.region} ({hotkey})`).replace("{hotkey}", "F8"))
</script>

<div role="region" aria-label={regionLabel} tabindex="-1">
  <!-- The list listens to keys only to tell that the keyboard is in use. -->
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <ol
    bind:this={viewport}
    tabindex="-1"
    data-slot="toast-viewport"
    data-position={position}
    data-stack={stack || undefined}
    data-expanded={expanded || undefined}
    {...rest}
    class={cn(
      toastViewportBaseClassName,
      toastViewportPositionClassNames[position],
      stack ? (edge === "top" ? toastStackTopClassName : toastStackClassName) : edge === "top" && "flex-col-reverse",
      className,
    )}
    onpointerenter={(event) => {
      rest.onpointerenter?.(event)
      hovered = true
    }}
    onpointerleave={(event) => {
      rest.onpointerleave?.(event)
      hovered = false
    }}
    onkeydown={(event) => {
      rest.onkeydown?.(event)
      keyboard = true
    }}
    onfocusin={(event) => {
      rest.onfocusin?.(event)
      focusIn(event)
    }}
    onfocusout={(event) => {
      rest.onfocusout?.(event)
      focusOut(event)
    }}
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
