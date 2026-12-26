<script lang="ts">
  import { onDestroy, setContext, untrack } from "svelte"
  import { Popover as PopoverPrimitive } from "bits-ui"
  import IconCheck from "@tabler/icons-svelte-runes/icons/check"
  import IconChevronDown from "@tabler/icons-svelte-runes/icons/chevron-down"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { comboboxControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { inputGroupVariants, inputInGroupClassName } from "@/registry/werewolf/svelte/ui/input"
  import { selectIndicatorClassName, selectLabelClassName } from "@/registry/werewolf/svelte/ui/select"
  import { orderedParts } from "@/registry/werewolf/svelte/lib/ordered-parts.svelte"
  import {
    COMBOBOX_COLLISION_PADDING,
    COMBOBOX_SIDE_OFFSET,
    comboboxContentClassName,
    comboboxEmptyClassName,
    comboboxItemClassName,
    comboboxKey,
    comboboxListClassName,
    type ComboboxContext,
    type ComboboxOption,
    type ComboboxProps,
  } from "."

  // Attributes (aria-label, placeholder, id) go on the text field.
  let {
    value = $bindable(),
    defaultValue = "",
    onValueChange,
    open = $bindable(),
    defaultOpen = false,
    onOpenChange,
    emptyText,
    invalid = false,
    size = "md",
    name,
    disabled = false,
    class: className,
    "aria-invalid": ariaInvalid,
    oninput,
    onclick,
    onkeydown,
    onmousedown,
    onmouseup,
    onfocus,
    onblur,
    children,
    ...rest
  }: ComboboxProps = $props()

  // The options, in the order their parts stand.
  const parts = orderedParts<ComboboxOption>()
  setContext<ComboboxContext>(comboboxKey, { register: parts.register })
  const options = $derived(parts.list)

  // svelte-ignore state_referenced_locally
  let ownValue = $state(defaultValue)
  const current = $derived(value ?? ownValue)
  // svelte-ignore state_referenced_locally
  let ownOpen = $state(defaultOpen)
  const askedOpen = $derived(open ?? ownOpen)
  // A disabled field has no list, and the app is told so.
  const isOpen = $derived(askedOpen && !disabled)
  // The text the user typed; null while they haven't, so the field shows the picked option.
  let query = $state<string | null>(null)
  // undefined: a person opened the list before it had an option, so the first to arrive takes the highlight.
  let highlighted = $state<string | null | undefined>(null)
  let width = $state<number>()
  let availableHeight = $state<number>()
  let box = $state<HTMLElement | null>(null)
  let input = $state<HTMLInputElement | null>(null)
  const listId = $props.id()

  // What typing is matched on: no letter case and no Latin accents. Marks of other scripts count. Unicode keeps đ whole.
  const fold = (text: string) => text.toLowerCase().normalize("NFD").replace(/(\p{sc=Latn})[\u0300-\u036f]+/gu, "$1").replace(/đ/g, "d").normalize()

  const selected = $derived(options.find((o) => o.value === current))
  const text = $derived(query ?? selected?.text ?? "")
  // The field's text as selected by a pick with Enter, until the person does something else; otherwise null.
  let picked: string | null = null
  function selectPicked() {
    if (!input?.matches(":focus")) return
    input.select()
    picked = input.value
  }
  // The text changes after the pick, also when the app changes it, and stays selected, so typing replaces it.
  $effect(() => {
    void text
    if (picked !== null && picked !== input?.value) selectPicked()
  })
  const shown = $derived(query ? options.filter((o) => fold(o.text).includes(fold(query!))) : options)
  const enabled = $derived(shown.filter((o) => !o.disabled))
  // When the highlighted option is removed, filtered out or disabled, the first match takes its place.
  const active = $derived((enabled.find((o) => o.value === highlighted) ?? (query !== null || highlighted !== null ? enabled[0] : undefined))?.value)
  const idOf = (v: string) => `${listId}${options.findIndex((o) => o.value === v)}`
  const groups = $derived([...new Set(shown.map((o) => o.group))])
  const contentStyle = $derived(
    [width === undefined ? "" : `width: ${width}px`, availableHeight === undefined ? "" : `--combobox-available-height: ${availableHeight}px`].filter(Boolean).join("; ") ||
      undefined,
  )

  function updateHeight() {
    const bounds = box?.getBoundingClientRect()
    if (!bounds) return
    const viewport = window.visualViewport
    const top = viewport?.offsetTop ?? 0
    const bottom = top + (viewport?.height ?? window.innerHeight)
    const space = Math.max(bounds.top - top, bottom - bounds.bottom)
    availableHeight = Math.max(0, space - COMBOBOX_SIDE_OFFSET - COMBOBOX_COLLISION_PADDING)
  }
  function listen(on: boolean) {
    const method = on ? "addEventListener" : "removeEventListener"
    window[method]("resize", updateHeight)
    window[method]("scroll", updateHeight, true)
    window.visualViewport?.[method]("resize", updateHeight)
    window.visualViewport?.[method]("scroll", updateHeight)
  }
  $effect(() => {
    if (!isOpen) {
      query = null
      untrack(() => (highlighted ??= null))
      return
    }
    width = box?.offsetWidth
    updateHeight()
    listen(true)
    return () => listen(false)
  })
  $effect(() => {
    if (!disabled) return
    untrack(() => {
      if (!askedOpen) return
      ownOpen = false
      open = false
      onOpenChange?.(false)
    })
  })
  onDestroy(() => {
    if (typeof window !== "undefined") listen(false)
  })

  // Kept, so it stays on its option when others arrive in front of it. The list shows it from the top.
  $effect(() => {
    if (!isOpen || active === undefined || active === untrack(() => highlighted)) return
    highlighted = active
    document.getElementById(listId)?.scrollTo?.(0, 0)
  })

  function setOpen(next: boolean) {
    if (next === isOpen) return
    // The list is as wide as the field.
    if (next) width = box?.offsetWidth
    else query = null
    ownOpen = next
    open = next
    onOpenChange?.(next)
  }

  function pick(option: ComboboxOption) {
    query = null
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    ownValue = ""
    value = option.value
    onValueChange?.(option.value)
    setOpen(false)
  }

  function openAt(start: "selected" | "first" | "last") {
    setOpen(true)
    const first = start === "last" ? enabled[enabled.length - 1] : enabled[0]
    highlighted = start === "selected" && selected && !selected.disabled ? selected.value : first?.value
  }

  function highlight(next: string) {
    highlighted = next
    document.getElementById(idOf(next))?.scrollIntoView?.({ block: "nearest" })
  }

  // Up and down move through the options that can be picked; with none highlighted, down starts at the first.
  function navigate(event: KeyboardEvent) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return false
    event.preventDefault()
    const items = enabled
    const at = items.findIndex((o) => o.value === active)
    const down = event.key === "ArrowDown"
    const next = at < 0 ? (down ? 0 : items.length - 1) : Math.min(Math.max(at + (down ? 1 : -1), 0), items.length - 1)
    if (items[next]) highlight(items[next].value)
    return true
  }

  // A press on the box or the caret focuses the field and opens or closes the list.
  function onBoxMousedown(event: MouseEvent) {
    if (disabled || event.target === input) return
    event.preventDefault()
    input?.focus()
    if (isOpen) setOpen(false)
    else openAt("selected")
  }

  // A press is bringing focus: its release decides what is selected.
  let pressing = false
  type On<E> = E & { currentTarget: EventTarget & HTMLInputElement }
  function onMousedown(event: On<MouseEvent>) {
    onmousedown?.(event)
    picked = null
    const field = event.currentTarget
    pressing = event.button === 0 && !field.matches(":focus")
    // The selection of an earlier focus would be dragged as text, not replaced by this press.
    if (pressing) field.ownerDocument.getSelection()?.removeAllRanges()
  }
  // Taking focus selects the text, so typing replaces it. A press that dragged over part of it keeps that.
  function onFocus(event: On<FocusEvent>) {
    onfocus?.(event)
    const field = event.currentTarget
    if (!pressing && !(isOpen && query !== null) && field.matches(":focus")) field.select()
  }
  function onMouseup(event: On<MouseEvent>) {
    onmouseup?.(event)
    const field = event.currentTarget
    if (pressing && field.selectionStart === field.selectionEnd && field.matches(":focus")) {
      event.preventDefault()
      field.select()
    }
    pressing = false
  }

  function onInput(event: On<Event>) {
    picked = null
    oninput?.(event)
    const typed = event.currentTarget.value
    query = typed
    setOpen(true)
    highlighted = options.find((o) => !o.disabled && fold(o.text).includes(fold(typed)))?.value ?? null
  }

  function onClick(event: On<MouseEvent>) {
    onclick?.(event)
    if (!isOpen) openAt("selected")
  }

  // A key that an input method uses while it composes. Safari sends the Enter that ends one afterwards, as key code 229.
  const composing = (event: KeyboardEvent) => event.isComposing || event.keyCode === 229

  // The popup closes on Escape, so a Dialog around it keeps the key. In the field its own handler sees the key first,
  // where the app's runs too and can keep it.
  let escaping = false
  function onEscapeKeydown(event: KeyboardEvent) {
    if (!escaping && (composing(event) || document.activeElement === input)) event.preventDefault()
    escaping = false
  }

  function onKeydown(event: On<KeyboardEvent>) {
    picked = null
    onkeydown?.(event)
    if (event.defaultPrevented || composing(event)) return
    if (isOpen && navigate(event)) return
    if (event.key === "ArrowDown") {
      event.preventDefault()
      openAt("selected")
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      openAt("last")
    } else if (event.key === "Enter" && isOpen) {
      // Also with nothing highlighted, so an open list never submits the form.
      event.preventDefault()
      const option = enabled.find((o) => o.value === active)
      if (!option) return
      pick(option)
      selectPicked()
    } else if (event.key === "Escape" && isOpen) {
      event.preventDefault()
      escaping = true
      // A wrapper of the app that stops the key hides it from the popup: then the field closes the list, right after.
      setTimeout(() => {
        if (escaping) setOpen(false)
        escaping = false
      })
    } else if (event.key === "Tab" && isOpen) setOpen(false)
  }

  function clear() {
    query = null
    const changed = current !== ""
    ownValue = ""
    value = ""
    if (changed) onValueChange?.("")
    setOpen(false)
  }
  useAgentControl(() =>
    comboboxControl({
      input: () => input,
      value: current,
      options: options.map((option) => ({ value: option.value, label: option.text.replace(/\s+/g, " ").trim(), disabled: option.disabled })),
      onSelect: (picked) => {
        const target = options.find((option) => option.value === picked.value)
        if (target) pick(target)
      },
      onClear: clear,
    }),
  )

  function onInteractOutside(event: Event) {
    if (box?.contains(event.target as Node)) event.preventDefault()
  }
</script>

{#snippet item(option: ComboboxOption)}
  <!-- The keys that move between options go to the field. -->
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <li
    id={idOf(option.value)}
    role="option"
    data-slot="combobox-item"
    aria-selected={option.value === current}
    aria-disabled={option.disabled || undefined}
    data-disabled={option.disabled ? "" : undefined}
    data-highlighted={option.value === active ? "" : undefined}
    class={comboboxItemClassName}
    onpointermove={() => option.disabled || (highlighted = option.value)}
    onclick={() => option.disabled || pick(option)}
  >
    {#if option.label}{@render option.label()}{:else}{option.text}{/if}
    {#if option.value === current}<span data-slot="combobox-indicator" class={selectIndicatorClassName}><IconCheck size={16} /></span>{/if}
  </li>
{/snippet}

<PopoverPrimitive.Root open={isOpen} onOpenChange={setOpen}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div bind:this={box} data-slot="combobox" data-size={size} class={cn(inputGroupVariants({ size }), className)} onmousedown={onBoxMousedown}>
    <span hidden {@attach parts.host}>{@render children?.()}</span>
    <!-- defaultValue follows the value, so a form reset leaves the text in step with what is submitted. -->
    <input
      bind:this={input}
      {...rest}
      role="combobox"
      data-slot="combobox-input"
      aria-expanded={isOpen}
      aria-controls={listId}
      aria-autocomplete="list"
      aria-activedescendant={isOpen && active !== undefined ? idOf(active) : undefined}
      autocomplete="off"
      class={inputInGroupClassName}
      value={text}
      defaultValue={text}
      {disabled}
      aria-invalid={invalid ? true : ariaInvalid}
      oninput={onInput}
      onclick={onClick}
      onkeydown={onKeydown}
      onmousedown={onMousedown}
      onfocus={onFocus}
      onmouseup={onMouseup}
      onblur={(event) => {
        onblur?.(event)
        pressing = false
        picked = null
      }}
    />
    <IconChevronDown size={size === "xl" ? 20 : 16} aria-hidden="true" />
    {#if name}<input type="hidden" {name} value={current} {disabled} />{/if}
  </div>
  <PopoverPrimitive.Portal>
    <!-- A layer around the listbox, not a dialog: focus never moves into it, and a press on the field doesn't count as
         outside. -->
    <PopoverPrimitive.Content
      side="bottom"
      align="start"
      sideOffset={COMBOBOX_SIDE_OFFSET}
      collisionPadding={COMBOBOX_COLLISION_PADDING}
      customAnchor={box}
      trapFocus={false}
      preventScroll={false}
      onOpenAutoFocus={(event) => event.preventDefault()}
      onCloseAutoFocus={(event) => event.preventDefault()}
      onInteractOutside={onInteractOutside}
      {onEscapeKeydown}
      onFocusOutside={(event) => box?.contains(event.target as Node) || setOpen(false)}
    >
      {#snippet child({ wrapperProps, props })}
        <div {...wrapperProps}>
          <!-- Its own element, so the layer keeps role presentation and no dialog name. -->
          <!-- A press anywhere in the list keeps focus in the field, so typing goes on. -->
          <div {...props} onmousedown={(event) => event.preventDefault()} data-slot="combobox-content" role="presentation" aria-labelledby={undefined} class={comboboxContentClassName} style={[props.style, contentStyle].filter(Boolean).join("; ") || undefined}>
            <ul id={listId} role="listbox" class={comboboxListClassName}>
              {#each groups as group (group ?? "")}
                {#if group === undefined}
                  {#each shown.filter((o) => o.group === undefined) as option (option.value)}{@render item(option)}{/each}
                {:else}
                  <li role="presentation">
                    <ul role="group" aria-label={group}>
                      <li role="presentation" aria-hidden="true" data-slot="combobox-label" class={selectLabelClassName}>{group}</li>
                      {#each shown.filter((o) => o.group === group) as option (option.value)}{@render item(option)}{/each}
                    </ul>
                  </li>
                {/if}
              {/each}
            </ul>
            {#if shown.length === 0}<p data-slot="combobox-empty" role="status" class={comboboxEmptyClassName}>{emptyText}</p>{/if}
          </div>
        </div>
      {/snippet}
    </PopoverPrimitive.Content>
  </PopoverPrimitive.Portal>
</PopoverPrimitive.Root>
