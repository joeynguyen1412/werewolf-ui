<script lang="ts">
  import { getContext, onDestroy, onMount, setContext, tick, untrack, type Snippet } from "svelte"
  import { Portal } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import ToastClose from "./ToastClose.svelte"
  import ToastDescription from "./ToastDescription.svelte"
  import ToastTitle from "./ToastTitle.svelte"
  import {
    STATUS_ICONS,
    SWIPE_DIRECTIONS,
    SWIPE_THRESHOLD,
    TOAST_DURATION,
    toastBaseClassName,
    toastCloseKey,
    toastGroupKey,
    toastIconVariants,
    toastMotionClassNames,
    toastPositionKey,
    toastTextClassName,
    type ToastGroupContext,
    type ToastPositionContext,
    type ToastProps,
  } from "."

  // Attributes go on the toast, not on the live region beside it. Polite: a toast never interrupts what a screen reader
  // is reading. Errors that block work belong in the page.
  let {
    variant = "default",
    title,
    description,
    action,
    dismissible = true,
    duration: durationProp,
    open = $bindable(),
    defaultOpen = true,
    onOpenChange,
    onExit,
    class: className,
    onkeydown,
    onpointerdown,
    onpointermove,
    onpointerup,
    onpointercancel,
    onanimationend,
    children,
    ...rest
  }: ToastProps = $props()

  // svelte-ignore state_referenced_locally
  let own = $state(defaultOpen)
  const isOpen = $derived(open ?? own)

  const positioned = getContext<ToastPositionContext | undefined>(toastPositionKey)
  const group = getContext<ToastGroupContext | undefined>(toastGroupKey)
  const position = $derived(positioned?.position ?? "bottom-right")
  const direction = $derived(SWIPE_DIRECTIONS[position])
  const vertical = $derived(position.endsWith("center"))
  const Icon = $derived(variant === "default" ? undefined : STATUS_ICONS[variant])
  let root = $state<HTMLLIElement | null>(null)
  // Read-only for an agent: the feedback a person reads after an action. Its action Button is listed on its own.
  const slotText = (selector: string) => (root?.querySelector(selector)?.textContent ?? "").replace(/\s+/g, " ").trim()
  useAgentControl(() => ({
    kind: "toast",
    name: () => slotText('[data-slot="toast-title"]'),
    element: () => (root?.getAttribute("data-state") === "closed" ? null : root),
    state: () => {
      const text = slotText('[data-slot="toast-description"]')
      return { variant, title: slotText('[data-slot="toast-title"]'), ...(text ? { description: text } : {}) }
    },
    actions: {},
  }))

  // Stays in the list with data-state closed until its exit animation has played.
  // svelte-ignore state_referenced_locally
  let present = $state(isOpen)

  function setOpen(next: boolean) {
    own = next
    open = next
    onOpenChange?.(next)
  }

  function close() {
    // Focus would be lost with the toast: it goes to the list of toasts instead.
    if (root?.contains(document.activeElement)) group?.viewport?.focus()
    setOpen(false)
  }
  setContext(toastCloseKey, close)

  // svelte-ignore state_referenced_locally
  let wasOpen = isOpen
  $effect.pre(() => {
    const next = isOpen
    if (next === wasOpen) return
    wasOpen = next
    if (next) {
      present = true
      tick().then(() => requestAnimationFrame(announce))
      return
    }
    const element = root
    const animation = element ? getComputedStyle(element).animationName : "none"
    if (!element || !animation || animation === "none") {
      present = false
      onExit?.()
    }
  })

  function handleAnimationEnd(event: AnimationEvent & { currentTarget: EventTarget & HTMLLIElement }) {
    onanimationend?.(event)
    if (isOpen || event.target !== event.currentTarget) return
    present = false
    onExit?.()
  }

  // The timer: it waits while the pointer is over the toasts or focus is in them, then runs on from where it stopped.
  const duration = $derived(durationProp ?? group?.duration ?? TOAST_DURATION)
  let timer: ReturnType<typeof setTimeout> | undefined
  let startedAt = 0
  let remaining = 0
  function startTimer(ms: number) {
    clearTimeout(timer)
    if (!isOpen || !Number.isFinite(ms)) return
    remaining = ms
    if (group?.paused) return
    startedAt = Date.now()
    timer = setTimeout(close, ms)
  }
  let mounted = $state(false)
  $effect(() => {
    if (!mounted) return
    const ms = duration
    if (isOpen) untrack(() => startTimer(ms))
    else clearTimeout(timer)
  })
  // svelte-ignore state_referenced_locally
  let wasPaused = group?.paused ?? false
  $effect(() => {
    const paused = group?.paused ?? false
    if (paused === wasPaused) return
    wasPaused = paused
    untrack(() => {
      if (!isOpen || !Number.isFinite(duration)) return
      if (paused) {
        clearTimeout(timer)
        remaining -= Date.now() - startedAt
      } else startTimer(Math.max(0, remaining))
    })
  })

  // What screen readers hear when it arrives: the region's name and the toast's text, an action by its altText. Read
  // from a live region for a second, then removed.
  let announcement = $state("")
  let announceTimer: ReturnType<typeof setTimeout> | undefined
  function announce() {
    const element = root
    if (!element) return
    const parts: string[] = []
    // The spaces between tags in the markup are not part of the toast's text.
    const walk = (node: Node) => {
      if (node instanceof HTMLElement) {
        if (node.dataset.toastAnnounceAlt !== undefined) return void parts.push(node.dataset.toastAnnounceAlt)
        if (node.dataset.toastAnnounceExclude !== undefined || node.getAttribute("aria-hidden") === "true") return
        node.childNodes.forEach(walk)
      } else if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) parts.push(node.textContent)
    }
    walk(element)
    announcement = `${group?.region ?? ""} ${parts.join("")}`.trim()
    clearTimeout(announceTimer)
    announceTimer = setTimeout(() => (announcement = ""), 1000)
  }

  onMount(() => {
    mounted = true
    if (isOpen) requestAnimationFrame(announce)
  })
  onDestroy(() => {
    clearTimeout(timer)
    clearTimeout(announceTimer)
  })

  // Swipe to dismiss, along the edge it hangs on. The toast follows the finger and closes past the threshold; let go
  // early, it springs back. In a stack it keeps its place in the stack while it moves.
  let swipeStart: { x: number; y: number } | null = null
  let swipeDelta = { x: 0, y: 0 }
  let swiping = false
  const stackY = () => Number(root?.dataset.stackY ?? 0)

  function handlePointerDown(event: PointerEvent & { currentTarget: EventTarget & HTMLLIElement }) {
    onpointerdown?.(event)
    if (event.button !== 0) return
    swipeStart = { x: event.clientX, y: event.clientY }
    swipeDelta = { x: 0, y: 0 }
    swiping = false
  }
  function handlePointerMove(event: PointerEvent & { currentTarget: EventTarget & HTMLLIElement }) {
    onpointermove?.(event)
    const element = root
    if (!swipeStart || !element) return
    const x = event.clientX - swipeStart.x
    const y = event.clientY - swipeStart.y
    const horizontal = direction === "left" || direction === "right"
    const clamp = direction === "left" || direction === "up" ? Math.min : Math.max
    const along = { x: horizontal ? clamp(0, x) : 0, y: horizontal ? 0 : clamp(0, y) }
    const buffer = event.pointerType === "touch" ? 10 : 2
    if (swiping || Math.abs(horizontal ? along.x : along.y) > buffer) {
      if (!swiping) {
        swiping = true
        try {
          element.setPointerCapture?.(event.pointerId)
        } catch {
          // Synthetic pointer events may have no active pointer id to capture.
        }
      }
      swipeDelta = along
      element.dataset.swipe = "move"
      element.style.translate = vertical ? `0 ${stackY() + along.y}px` : `${along.x}px ${stackY()}px`
    } else if (Math.abs(horizontal ? y : x) > buffer) swipeStart = null
  }
  function release(element: HTMLLIElement, pointerId: number) {
    try {
      element.releasePointerCapture?.(pointerId)
    } catch {
      // Capture may already have been released.
    }
  }
  function springBack(element: HTMLLIElement) {
    element.dataset.swipe = "cancel"
    const y = element.dataset.stackY
    element.style.translate = y ? `0 ${y}px` : ""
  }
  function handlePointerCancel(event: PointerEvent & { currentTarget: EventTarget & HTMLLIElement }) {
    onpointercancel?.(event)
    const element = root
    const wasSwiping = swiping
    swipeStart = null
    swiping = false
    if (!element || !wasSwiping) return
    release(element, event.pointerId)
    springBack(element)
  }
  function handlePointerUp(event: PointerEvent & { currentTarget: EventTarget & HTMLLIElement }) {
    onpointerup?.(event)
    const element = root
    const wasSwiping = swiping
    swipeStart = null
    swiping = false
    if (!element || !wasSwiping) return
    release(element, event.pointerId)
    const distance = Math.abs(swipeDelta.x) + Math.abs(swipeDelta.y)
    if (distance >= (group?.swipeThreshold ?? SWIPE_THRESHOLD)) {
      element.dataset.swipe = "end"
      close()
    } else springBack(element)
    // The click synthesized right after pointerup does not press a button inside; expire immediately if no click follows.
    const suppressClick = (click: MouseEvent) => click.preventDefault()
    element.addEventListener("click", suppressClick, { once: true })
    setTimeout(() => element.removeEventListener("click", suppressClick), 0)
  }

  function handleKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLLIElement }) {
    onkeydown?.(event)
    if (event.key !== "Escape") return
    event.preventDefault()
    close()
  }
</script>

{#snippet text(content: string | Snippet)}{#if typeof content === "function"}{@render content()}{:else}{content}{/if}{/snippet}

{#if present}
  <!-- The toast is focusable so F8 and Tab reach it, and Escape closes it. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <li
    bind:this={root}
    {...rest}
    tabindex="0"
    data-slot="toast"
    data-variant={variant}
    data-state={isOpen ? "open" : "closed"}
    data-swipe-direction={direction}
    class={cn(toastBaseClassName, toastMotionClassNames[position], className)}
    style="user-select: none; touch-action: none"
    onkeydown={handleKeydown}
    onpointerdown={handlePointerDown}
    onpointermove={handlePointerMove}
    onpointerup={handlePointerUp}
    onpointercancel={handlePointerCancel}
    onanimationend={handleAnimationEnd}
  >
    {#if Icon}<span data-slot="toast-icon" aria-hidden="true" class={toastIconVariants({ variant })}><Icon size={16} /></span>{/if}
    <div class={toastTextClassName}>
      <ToastTitle>{#if title}{@render text(title)}{/if}</ToastTitle>
      {#if description}<ToastDescription>{@render text(description)}</ToastDescription>{/if}
      {@render children?.()}
    </div>
    {@render action?.()}
    {#if dismissible}<ToastClose />{/if}
  </li>
{/if}
{#if mounted}
  <Portal><span role="status" aria-live="polite" class="sr-only">{announcement}</span></Portal>
{/if}
