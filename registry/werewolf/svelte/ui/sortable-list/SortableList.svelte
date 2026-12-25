<script lang="ts">
  import { onDestroy, setContext, tick, untrack } from "svelte"
  import IconGripVertical from "@tabler/icons-svelte-runes/icons/grip-vertical"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { useAgentControl, type AgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { orderedParts } from "@/registry/werewolf/svelte/lib/ordered-parts.svelte"
  import {
    defaultSortableListLabels,
    fillSortableListLabel,
    moveValue,
    putBack,
    resolveOrder,
    sortableListContentClassName,
    sortableListHandleClassName,
    sortableListItemClassName,
    sortableListItemSizeClassNames,
    sortableListKey,
    sortableListListClassName,
    sortableListRootClassName,
    sortableReorderOffset,
    sortableReorderTarget,
    type SortableDrag,
    type SortableListContext,
    type SortableListEntry,
    type SortableListProps,
  } from "."

  let {
    label,
    value = $bindable(),
    defaultValue,
    onValueChange,
    size = "md",
    disabled = false,
    labels,
    class: className,
    children,
    ...rest
  }: SortableListProps = $props()

  const uid = $props.id()
  const instructionsId = `${uid}-instructions`

  // The items, in the order their parts stand in the page.
  const parts = orderedParts<SortableListEntry>()
  setContext<SortableListContext>(sortableListKey, { register: parts.register })
  const items = $derived(parts.list.filter((item) => typeof item.value === "string"))
  const byValue = $derived(new Map(items.map((item) => [item.value, item])))

  // svelte-ignore state_referenced_locally
  let own = $state<readonly string[] | undefined>(defaultValue)
  const order = $derived(
    resolveOrder(
      value ?? own ?? [],
      items.map((item) => item.value),
    ),
  )
  const words = $derived({ ...defaultSortableListLabels, ...labels })

  let announcement = $state("")
  // asked: whether a move was asked of the app since the pick up, which Escape then has to take back.
  let grab = $state<{ value: string; label: string; origin: string[]; asked: boolean } | null>(null)
  let drag = $state<SortableDrag | null>(null)
  let shift = 0
  // The running pointer drag: its row, the order it was measured in, and how to stop following the pointer.
  let pointerDrag: { value: string; label: string; order: string; stop: () => void } | null = null
  const elements = new Map<string, HTMLLIElement>()
  let moving = false
  // Where the dropped row was on screen when the pointer lifted, so it can glide into its slot instead of jumping.
  let settle: { value: string; top: number } | null = null

  function commit(next: string[]) {
    own = next
    value = next
    onValueChange?.(next)
  }
  let listElement = $state<HTMLUListElement | null>(null)
  const isItemDisabled = (itemValue: string) => disabled || Boolean(byValue.get(itemValue)?.disabled)
  useAgentControl((): AgentControl => {
    const current = order
    const labelOf = (itemValue: string) => byValue.get(itemValue)?.label ?? itemValue
    // A person moves only items whose handle is enabled, so disabled items can be passed but keep their order.
    const keepsDisabledOrder = (next: readonly string[]) => {
      const before = current.filter(isItemDisabled)
      const after = next.filter(isItemDisabled)
      return before.every((itemValue, index) => after[index] === itemValue)
    }
    const step = (name: unknown, by: -1 | 1) => {
      const key = String(name)
      const itemValue = current.includes(key) ? key : current.find((entry) => labelOf(entry) === key)
      if (itemValue === undefined) throw new Error(`No item ${key}.`)
      if (isItemDisabled(itemValue)) throw new Error(`${key} is disabled.`)
      const from = current.indexOf(itemValue)
      const to = from + by
      if (to < 0 || to >= current.length) throw new Error(`${key} is already ${by < 0 ? "first" : "last"}.`)
      commit(moveValue(current, from, to))
    }
    return {
      kind: "sortablelist",
      element: () => listElement,
      state: () => ({
        value: [...current],
        items: current.map((itemValue) => ({ value: itemValue, label: labelOf(itemValue), disabled: isItemDisabled(itemValue) })),
      }),
      actions: disabled
        ? {}
        : {
            moveUp: ({ value: name }) => step(name, -1),
            moveDown: ({ value: name }) => step(name, 1),
            setValue: ({ value: next }) => {
              if (!Array.isArray(next)) throw new Error("Give the order as a list of values.")
              const wanted = next.map(String)
              const complete = wanted.length === current.length && new Set(wanted).size === wanted.length && wanted.every((entry) => current.includes(entry))
              if (!complete) throw new Error(`Give each of the ${current.length} values once.`)
              if (!keepsDisabledOrder(wanted)) throw new Error("Disabled items keep their order.")
              commit(wanted)
            },
          },
    }
  })
  const position = (list: readonly string[], itemValue: string) => ({ position: list.indexOf(itemValue) + 1, total: list.length })
  const say = (template: string, itemLabel: string, list: readonly string[], itemValue: string) => {
    announcement = fillSortableListLabel(template, { label: itemLabel, ...position(list, itemValue) })
  }

  // Moving a row in the DOM can take focus from it, whether the move was the person's or the app's. This runs before the
  // rows move, and gives focus back once the new order is on screen.
  $effect.pre(() => {
    void order
    const focused = document.activeElement as HTMLElement
    if (!listElement?.contains(focused)) return
    moving = true
    void tick().then(() => {
      moving = false
      focused.focus({ preventScroll: true })
    })
  })

  function endPointerDrag() {
    pointerDrag?.stop()
    pointerDrag = null
    drag = null
  }
  onDestroy(endPointerDrag)

  // What a move was measured or started on can change under it: the app sets an order, adds or removes a row, or turns
  // one off. A pointer drag then ends with nothing asked, and a picked-up row that cannot move is put down.
  $effect(() => {
    // pointerDrag is not reactive, so only these reads bring the effect back while a drag runs.
    const rows = order
    const held = grab
    void [disabled, byValue]
    untrack(() => {
      if (pointerDrag && (String(rows) !== pointerDrag.order || isItemDisabled(pointerDrag.value))) {
        const { value: dragged, label: draggedLabel } = pointerDrag
        endPointerDrag()
        if (rows.includes(dragged)) say(words.canceled, draggedLabel, rows, dragged)
      }
      if (held && (!rows.includes(held.value) || isItemDisabled(held.value))) {
        grab = null
        if (rows.includes(held.value)) say(words.dropped, held.label, rows, held.value)
      }
    })
  })

  function afterMove() {
    // The dropped row eases from where the finger left it to its new slot. The other rows are already in place: their
    // slide offsets equal the reorder, so only the dragged row moves.
    const drop = settle
    if (!drop) return
    settle = null
    const element = elements.get(drop.value)
    if (!element) return
    const distance = drop.top - element.getBoundingClientRect().top
    if (Math.abs(distance) < 0.5) return
    // Start where the finger left the row, then let data-settling's translate transition carry it to its slot. Under
    // reduced motion the class adds no transition and the row is simply there.
    element.style.translate = `0 ${distance}px`
    element.getBoundingClientRect()
    element.dataset.settling = ""
    element.style.translate = ""
    const done = (event: Event) => {
      // Only the glide ends it: the lift's fill and shadow fade on their own timing.
      if (event.type === "transitionend" && (event as TransitionEvent).propertyName !== "translate") return
      delete element.dataset.settling
      element.removeEventListener("transitionend", done)
      element.removeEventListener("transitioncancel", done)
    }
    element.addEventListener("transitionend", done)
    element.addEventListener("transitioncancel", done)
  }

  function onHandleKeydown(itemValue: string, itemLabel: string, event: KeyboardEvent) {
    // One move at a time: keys wait while a pointer drags.
    if (drag) return
    const list = order
    const index = list.indexOf(itemValue)
    if (!grab || grab.value !== itemValue) {
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault()
        grab = { value: itemValue, label: itemLabel, origin: list, asked: false }
        say(words.pickedUp, itemLabel, list, itemValue)
      }
      return
    }
    // The person's own move may scroll to follow the row, so its focus comes back here, ahead of the restore that never scrolls.
    const handle = event.target as HTMLElement
    void tick().then(() => handle.focus())
    const to =
      event.key === "ArrowDown" || event.key === "ArrowRight"
        ? Math.min(index + 1, list.length - 1)
        : event.key === "ArrowUp" || event.key === "ArrowLeft"
          ? Math.max(index - 1, 0)
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? list.length - 1
              : null
    if (to !== null) {
      event.preventDefault()
      if (to === index) return
      const next = moveValue(list, index, to)
      grab.asked = true
      commit(next)
      say(words.moved, itemLabel, next, itemValue)
      return
    }
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault()
      grab = null
      say(words.dropped, itemLabel, list, itemValue)
    } else if (event.key === "Escape") {
      event.preventDefault()
      const { origin, asked } = grab
      const next = asked ? putBack(list, origin, itemValue) : list
      grab = null
      if (asked) commit(next)
      say(words.canceled, itemLabel, next, itemValue)
    }
  }

  // A dialog around the list hears Escape before the handle does, and closes even when the key was handled. So while a
  // row is picked up, its Escape is taken on the window and goes no further.
  $effect(() => {
    const held = grab
    if (!held) return
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.target !== elements.get(held.value)?.querySelector("button")) return
      event.stopPropagation()
      onHandleKeydown(held.value, held.label, event)
    }
    window.addEventListener("keydown", escape, true)
    return () => window.removeEventListener("keydown", escape, true)
  })

  // Focus leaving a picked-up handle drops it where it is.
  function onHandleBlur(itemValue: string, itemLabel: string) {
    if (grab?.value !== itemValue || moving) return
    grab = null
    // A removed row's handle blurs too, and it has no position to announce.
    if (order.includes(itemValue)) say(words.dropped, itemLabel, order, itemValue)
  }

  // Pointer reordering: the rows are measured when a drag starts, the pointer is followed, and the order changes when it lifts.
  function onHandlePointerdown(itemValue: string, itemLabel: string, event: PointerEvent & { currentTarget: HTMLButtonElement }) {
    // A disabled button still gets pointer events. A second finger must not start a drag over the one that is running.
    if (event.button !== 0 || event.currentTarget.disabled || grab || pointerDrag) return
    const list = order
    const from = list.indexOf(itemValue)
    const boxes: DOMRect[] = []
    for (const entry of list) {
      const box = elements.get(entry)?.getBoundingClientRect()
      if (!box) return
      boxes.push(box)
    }
    const centers = boxes.map((box) => box.top + box.height / 2)
    const gap = boxes.length > 1 ? Math.max(boxes[1].top - (boxes[0].top + boxes[0].height), 0) : 0
    shift = boxes[from].height + gap
    const targetFor = (delta: number) => sortableReorderTarget(centers, from, centers[from] + delta)
    const handle = event.currentTarget
    const startY = event.clientY
    const { pointerId } = event
    try {
      handle.setPointerCapture?.(pointerId)
    } catch {
      // A pointer that is no longer active, as in a synthetic event, cannot be captured; the listeners still follow it.
    }
    const move = (pointer: PointerEvent) => {
      if (pointer.pointerId !== pointerId) return
      const delta = pointer.clientY - startY
      drag = { from, to: targetFor(delta), delta }
    }
    const finish = (canceled: boolean, to = from) => {
      const dropped = elements.get(itemValue)
      if (dropped) settle = { value: itemValue, top: dropped.getBoundingClientRect().top }
      endPointerDrag()
      const next = to === from ? list : moveValue(list, from, to)
      if (to !== from) commit(next)
      void tick().then(afterMove)
      say(canceled ? words.canceled : words.dropped, itemLabel, next, itemValue)
    }
    const up = (pointer: PointerEvent) => {
      if (pointer.pointerId === pointerId) finish(false, targetFor(pointer.clientY - startY))
    }
    const cancel = (pointer: PointerEvent) => {
      if (pointer.pointerId === pointerId) finish(true)
    }
    // On the window and before anything else: focus may be anywhere, and a dialog around the list must not close.
    const escape = (keyboard: KeyboardEvent) => {
      if (keyboard.key !== "Escape") return
      keyboard.preventDefault()
      keyboard.stopPropagation()
      finish(true)
    }
    handle.addEventListener("pointermove", move)
    handle.addEventListener("pointerup", up)
    handle.addEventListener("pointercancel", cancel)
    window.addEventListener("keydown", escape, true)
    const stop = () => {
      handle.removeEventListener("pointermove", move)
      handle.removeEventListener("pointerup", up)
      handle.removeEventListener("pointercancel", cancel)
      window.removeEventListener("keydown", escape, true)
    }
    pointerDrag = { value: itemValue, label: itemLabel, order: String(list), stop }
    // A row still gliding from the last drop stops gliding, so it follows the pointer with no lag.
    for (const element of elements.values()) delete element.dataset.settling
    drag = { from, to: from, delta: 0 }
    say(words.pickedUp, itemLabel, list, itemValue)
  }

  function track(itemValue: string) {
    return (element: HTMLLIElement) => {
      elements.set(itemValue, element)
      return () => {
        if (elements.get(itemValue) === element) elements.delete(itemValue)
      }
    }
  }

  // Each row's place, state and slide while another row is dragged.
  function rowState(item: SortableListEntry, index: number) {
    const offset = sortableReorderOffset(drag, index, shift)
    return {
      disabled: disabled || item.disabled === true,
      dragging: drag?.from === index || grab?.value === item.value,
      style: [item.attributes.style, offset ? `translate: 0 ${offset}px` : ""].filter(Boolean).join("; ") || undefined,
    }
  }
</script>

<span hidden {@attach parts.host}>{@render children?.()}</span>
<div data-slot="sortable-list" data-size={size} class={cn(sortableListRootClassName, className)} {...rest}>
  <ul bind:this={listElement} aria-label={label} data-slot="sortable-list-list" data-disabled={disabled || undefined} data-sorting={drag ? true : undefined} class={sortableListListClassName}>
    {#each order as itemValue, index (itemValue)}
      {#each [byValue.get(itemValue)] as item (itemValue)}
        {#if item}
          {#each [rowState(item, index)] as row (itemValue)}
            <li
              {@attach track(itemValue)}
              data-slot="sortable-list-item"
              data-dragging={row.dragging || undefined}
              data-disabled={row.disabled || undefined}
              class={cn(sortableListItemClassName, sortableListItemSizeClassNames[size], item.class)}
              {...item.attributes}
              style={row.style}
            >
              <button
                type="button"
                data-slot="sortable-list-handle"
                data-dragging={row.dragging || undefined}
                disabled={row.disabled}
                aria-label={fillSortableListLabel(words.handle, { label: item.label })}
                aria-describedby={instructionsId}
                aria-pressed={grab?.value === itemValue}
                class={sortableListHandleClassName}
                onkeydown={(event) => onHandleKeydown(itemValue, item.label, event)}
                onblur={() => onHandleBlur(itemValue, item.label)}
                onpointerdown={(event) => onHandlePointerdown(itemValue, item.label, event)}
              >
                <IconGripVertical size={16} aria-hidden="true" />
              </button>
              <div data-slot="sortable-list-content" class={sortableListContentClassName}>
                {#if item.children}{@render item.children()}{:else}{item.label}{/if}
              </div>
            </li>
          {/each}
        {/if}
      {/each}
    {/each}
  </ul>
  <span id={instructionsId} hidden>{words.instructions}</span>
  <span role="status" aria-live="assertive" aria-atomic="true" class="sr-only">{announcement}</span>
</div>
