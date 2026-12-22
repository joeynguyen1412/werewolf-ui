<script lang="ts">
  import { setContext } from "svelte"
  import { Popover as PopoverPrimitive } from "bits-ui"

  import { HOVER_CARD_TOUCH_FOCUS_WINDOW, hoverCardKey, type HoverCardContext, type HoverCardProps } from "."

  let { open = $bindable(), defaultOpen = false, onOpenChange, openDelay = 600, closeDelay = 300, children }: HoverCardProps = $props()
  // Uncontrolled, the card starts from defaultOpen and keeps its own state.
  // svelte-ignore state_referenced_locally
  let own = $state(defaultOpen)
  const isOpen = $derived(open ?? own)
  let trigger = $state<HTMLElement | null>(null)
  let timer: ReturnType<typeof setTimeout> | null = null
  let lastTouchAt: number | null = null

  function clearTimer() {
    if (timer === null) return
    clearTimeout(timer)
    timer = null
  }
  function setOpen(next: boolean) {
    if (next === isOpen) return
    own = next
    if (open !== undefined) open = next
    onOpenChange?.(next)
  }
  $effect(() => clearTimer)

  setContext<HoverCardContext>(hoverCardKey, {
    get trigger() {
      return trigger
    },
    setTrigger(element) {
      trigger = element
    },
    scheduleOpen() {
      clearTimer()
      if (isOpen) return
      timer = setTimeout(() => setOpen(true), openDelay)
    },
    scheduleClose() {
      clearTimer()
      if (!isOpen) return
      timer = setTimeout(() => setOpen(false), closeDelay)
    },
    clearTimer,
    markTouch() {
      lastTouchAt = Date.now()
    },
    wasRecentlyTouched: () => lastTouchAt !== null && Date.now() - lastTouchAt < HOVER_CARD_TOUCH_FOCUS_WINDOW,
    setOpen,
    restoreFocus: false,
  })
</script>

<PopoverPrimitive.Root open={isOpen} onOpenChange={setOpen}>{@render children?.()}</PopoverPrimitive.Root>
