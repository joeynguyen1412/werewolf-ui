<script lang="ts">
  import { onDestroy, tick } from "svelte"
  import { Portal } from "bits-ui"
  import IconCheck from "@tabler/icons-svelte-runes/icons/check"
  import IconChevronDown from "@tabler/icons-svelte-runes/icons/chevron-down"
  import IconSearch from "@tabler/icons-svelte-runes/icons/search"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { fieldControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { Logo } from "@/registry/werewolf/svelte/ui/logo"
  import {
    DEFAULT_LABELS,
    formatSubmittedPhone,
    normalizeCountryList,
    phoneCountryContentClassName,
    phoneCountryEmptyClassName,
    phoneCountryIndicatorClassName,
    phoneCountryItemClassName,
    phoneCountryListClassName,
    phoneCountrySearchBoxClassName,
    phoneCountrySearchInputClassName,
    phoneCountryTriggerVariants,
    phoneInputClassName,
    phoneInputPaddingClassNames,
    phoneInputVariants,
    placePhoneContent,
    resolveCountry,
    type FlagCode,
    type PhoneCountryCode,
    type PhoneInputProps,
    type PhonePopupPlacement,
  } from "."

  // Attributes (an id, aria-describedby from a Field) go to the phone input, as React spreads them there.
  let {
    size = "md",
    value = $bindable(),
    defaultValue = "",
    onValueChange,
    country = $bindable(),
    defaultCountry = "US",
    onCountryChange,
    countries,
    placeholder,
    disabled = false,
    readOnly = false,
    invalid = false,
    required = false,
    name,
    labels,
    autocomplete = "tel-national",
    "aria-invalid": ariaInvalid,
    class: className,
    ...rest
  }: PhoneInputProps = $props()

  const mergedLabels = $derived({ ...DEFAULT_LABELS, ...labels })
  const available = $derived(normalizeCountryList(countries))

  // svelte-ignore state_referenced_locally
  let ownValue = $state(defaultValue)
  const currentValue = $derived(value !== undefined ? String(value) : ownValue)
  function setValue(next: string) {
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    ownValue = ""
    value = next
    onValueChange?.(next)
    // A parent that keeps the old value gets it back in the field.
    tick().then(() => {
      if (input && input.value !== currentValue) input.value = currentValue
    })
  }

  // svelte-ignore state_referenced_locally
  let ownCountry = $state<PhoneCountryCode>(resolveCountry(defaultCountry, available).code)
  const selected = $derived(resolveCountry(country ?? ownCountry, available))

  let input = $state<HTMLInputElement>()
  useAgentControl(() => fieldControl(() => input ?? null, { kind: "input" }))
  let group = $state<HTMLDivElement>()
  let trigger = $state<HTMLButtonElement>()
  let popup = $state<HTMLDivElement>()
  let search = $state<HTMLInputElement>()
  const listboxId = $props.id()
  const popupId = `${listboxId}_popup`
  const idOf = (code: string) => `${listboxId}_${code}`

  let open = $state(false)
  let mounted = $state(false)
  let query = $state("")
  // svelte-ignore state_referenced_locally
  let highlighted = $state<string | null>(selected.code)
  let placement = $state<PhonePopupPlacement | null>(null)
  let portalTarget = $state<string | HTMLElement>("body")
  // In a Dialog, Sheet or AlertDialog the list is in the browser's top layer, so the layer's edges do not clip it.
  let inTopLayer = $state(false)

  // What a search is matched on: no letter case and no Latin accents, and đ as d. Marks of other scripts still count.
  const fold = (text: string) => text.toLowerCase().normalize("NFD").replace(/(\p{sc=Latn})[\u0300-\u036f]+/gu, "$1").replace(/đ/g, "d").normalize()
  const matches = (trimmed: string) => {
    const normalizedDial = trimmed.replace(/^\+/, "")
    return (item: { name: string; code: string; dialCode: string }) =>
      fold(item.name).includes(trimmed) ||
      item.code.toLowerCase().includes(trimmed) ||
      item.dialCode.includes(trimmed) ||
      (normalizedDial.length > 0 && item.dialCode.slice(1).includes(normalizedDial))
  }
  const filtered = $derived.by(() => {
    const trimmed = fold(query.trim())
    return trimmed ? available.filter(matches(trimmed)) : available
  })
  const activeDescendant = $derived(highlighted !== null && filtered.some((item) => item.code === highlighted) ? idOf(highlighted) : undefined)

  const isInvalid = $derived(invalid || ariaInvalid === true || ariaInvalid === "true")
  const submittedValue = $derived(formatSubmittedPhone(selected.dialCode, currentValue))
  const iconSize = $derived(size === "xl" ? 20 : 16)
  const popupStyle = $derived(
    // The first part undoes what the browser gives a popover.
    [inTopLayer ? `margin: 0; right: auto; bottom: auto; overflow: visible` : "", `position: fixed`, `left: ${placement?.x ?? 0}px`, `top: ${placement?.y ?? 0}px`, placement ? `max-height: ${placement.maxHeight}px` : "", `pointer-events: auto`]
      .filter(Boolean)
      .join("; "),
  )

  // Places the list under the field, or over it when there is more room there, before paint and again when the page
  // scrolls, the window resizes or the list changes size.
  let stopPlacement: (() => void) | undefined
  function startPlacement() {
    stopPlacement?.()
    const update = () => {
      const node = popup
      const anchor = group
      if (!node || !anchor) return
      const rtl = getComputedStyle(anchor).direction === "rtl"
      const placed = placePhoneContent(anchor.getBoundingClientRect(), node.offsetWidth, node.offsetHeight, rtl)
      // A modal ancestor with backdrop-filter or transform becomes the containing block for fixed positioning; subtract its origin.
      const currentRect = node.getBoundingClientRect()
      // The list may still be scaling in. Its centre and the edge it grows from stay put; its other edges do not.
      const left = currentRect.left + (currentRect.width - node.offsetWidth) / 2
      const top = node.dataset.side === "top" ? currentRect.bottom - node.offsetHeight : currentRect.top
      const offsetX = left - (Number.parseFloat(node.style.left) || 0)
      const offsetY = top - (Number.parseFloat(node.style.top) || 0)
      placement = { ...placed, x: placed.x - offsetX, y: placed.y - offsetY }
    }
    update()
    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    window.addEventListener("resize", schedule)
    window.addEventListener("scroll", schedule, true)
    const viewport = window.visualViewport
    viewport?.addEventListener("resize", schedule)
    viewport?.addEventListener("scroll", schedule)
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(schedule) : null
    if (popup) observer?.observe(popup)
    if (group) observer?.observe(group)
    stopPlacement = () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", schedule)
      window.removeEventListener("scroll", schedule, true)
      viewport?.removeEventListener("resize", schedule)
      viewport?.removeEventListener("scroll", schedule)
      observer?.disconnect()
      stopPlacement = undefined
    }
  }

  // Escape and presses outside the trigger and the list close it; focus stays where the press put it.
  function onDocumentPointerDown(event: PointerEvent) {
    const target = event.target
    if (!(target instanceof Node)) return
    if (trigger?.contains(target) || popup?.contains(target)) return
    setOpen(false)
  }
  function onDocumentKeyDown(event: KeyboardEvent) {
    if (event.key !== "Escape" || event.defaultPrevented) return
    event.preventDefault()
    event.stopPropagation()
    // An input method's Escape ends its composition and nothing else.
    if (event.isComposing || event.keyCode === 229) return
    setOpen(false)
    trigger?.focus()
  }

  async function setOpen(next: boolean) {
    if (next === open) return
    open = next
    if (next) {
      // Mounting inside an enclosing modal dialog keeps focus inside its trap and clicks inside its dismiss layer.
      portalTarget = group?.closest<HTMLElement>('[role="dialog"], [role="alertdialog"]') ?? "body"
      inTopLayer = portalTarget !== "body" && typeof HTMLElement.prototype.showPopover === "function"
      const drawn = mounted
      mounted = true
      query = ""
      highlighted = selected.code
      document.addEventListener("pointerdown", onDocumentPointerDown)
      document.addEventListener("keydown", onDocumentKeyDown, true)
      await tick()
      if (!open) return
      if (!drawn && inTopLayer) popup?.showPopover()
      startPlacement()
      search?.focus()
      return
    }
    document.removeEventListener("pointerdown", onDocumentPointerDown)
    document.removeEventListener("keydown", onDocumentKeyDown, true)
    // The list stays until its exit animation ends, so data-[state=closed]:animate-exit-scale can play.
    await tick()
    const node = popup
    const animation = node ? getComputedStyle(node).animationName : ""
    const finish = () => {
      if (open) return
      mounted = false
      stopPlacement?.()
      placement = null
    }
    if (!node || !animation || animation === "none") return finish()
    const done = (event: AnimationEvent) => {
      if (event.target !== node) return
      node.removeEventListener("animationend", done)
      node.removeEventListener("animationcancel", done)
      finish()
    }
    node.addEventListener("animationend", done)
    node.addEventListener("animationcancel", done)
  }

  onDestroy(() => {
    if (typeof document === "undefined") return
    stopPlacement?.()
    document.removeEventListener("pointerdown", onDocumentPointerDown)
    document.removeEventListener("keydown", onDocumentKeyDown, true)
  })

  function selectCountry(code: PhoneCountryCode) {
    const changed = code !== selected.code
    ownCountry = code
    if (changed) {
      country = code
      onCountryChange?.(code)
    }
    setOpen(false)
    input?.focus()
  }

  function focusInput(event: PointerEvent) {
    const field = input
    const target = event.target as HTMLElement
    if (!field || field.disabled || target === field || target.closest("button, a, select, textarea")) return
    event.preventDefault()
    field.focus()
  }

  function onTriggerClick(event: MouseEvent) {
    if (disabled || readOnly) {
      event.preventDefault()
      return
    }
    setOpen(!open)
  }

  function onTriggerKeyDown(event: KeyboardEvent) {
    if (disabled || readOnly) return
    if (event.key === "ArrowDown" && !open) {
      event.preventDefault()
      setOpen(true)
    }
  }

  function highlight(code: string) {
    highlighted = code
    document.getElementById(idOf(code))?.scrollIntoView({ block: "nearest" })
  }

  function onSearchInput(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    const next = event.currentTarget.value
    query = next
    const trimmed = fold(next.trim())
    highlighted = trimmed ? (available.find(matches(trimmed))?.code ?? null) : selected.code
  }

  function onSearchKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      const list = filtered
      const current = list.findIndex((item) => item.code === highlighted)
      const step = event.key === "ArrowDown" ? 1 : -1
      const next = current === -1 ? (step === 1 ? 0 : list.length - 1) : Math.min(Math.max(current + step, 0), list.length - 1)
      if (list[next]) highlight(list[next].code)
      return
    }
    if (event.key === "Enter") {
      const target = filtered.find((item) => item.code === highlighted) ?? filtered[0]
      if (target) {
        event.preventDefault()
        selectCountry(target.code)
      }
    } else if (event.key === "Tab") {
      setOpen(false)
    }
  }
</script>

<div data-slot="phone-input" data-size={size} data-disabled={disabled ? "" : undefined} data-read-only={readOnly ? "" : undefined} class={cn("relative w-full min-w-0", className)}>
  <!-- A press on the box's padding focuses the phone input; the keyboard reaches the input itself. -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div bind:this={group} data-slot="phone-input-group" data-size={size} class={phoneInputVariants({ size })} onpointerdown={focusInput}>
    <button
      bind:this={trigger}
      type="button"
      data-slot="phone-input-country"
      data-size={size}
      aria-expanded={open}
      aria-controls={popupId}
      aria-haspopup="listbox"
      data-state={open ? "open" : "closed"}
      {disabled}
      aria-disabled={readOnly || undefined}
      aria-label={`${mergedLabels.countrySelect}, ${selected.name} (${selected.dialCode})`}
      class={phoneCountryTriggerVariants({ size })}
      onclick={onTriggerClick}
      onkeydown={onTriggerKeyDown}
    >
      <Logo country={selected.code.toLowerCase() as FlagCode} size={size === "xl" ? "md" : "sm"} />
      <span data-slot="phone-input-dial-code">{selected.dialCode}</span>
      <span data-slot="phone-input-chevron" aria-hidden="true" class="inline-flex shrink-0 items-center text-icon-secondary">
        <IconChevronDown size={iconSize} />
      </span>
    </button>
    <!-- defaultValue follows the value, so a form reset leaves the text in step with what is submitted. -->
    <input
      {...rest}
      bind:this={input}
      data-slot="phone-input-input"
      data-size={size}
      type="tel"
      inputmode="tel"
      {autocomplete}
      value={currentValue}
      defaultValue={currentValue}
      {placeholder}
      {disabled}
      readonly={readOnly}
      {required}
      aria-invalid={isInvalid || undefined}
      class={cn(phoneInputClassName, phoneInputPaddingClassNames[size])}
      oninput={(event) => setValue(event.currentTarget.value)}
    />
    {#if name}<input type="hidden" {name} value={submittedValue} {disabled} />{/if}
  </div>
  {#if mounted}
    <Portal to={portalTarget}>
      <div
        id={popupId}
        bind:this={popup}
        role="presentation"
        data-slot="phone-input-content"
        data-state={open ? "open" : "closed"}
        data-side={placement?.side ?? "bottom"}
        class={phoneCountryContentClassName}
        popover={inTopLayer ? "manual" : undefined}
        style={popupStyle}
      >
        <div data-slot="phone-input-search" class={phoneCountrySearchBoxClassName}>
          <IconSearch size={16} aria-hidden="true" class="shrink-0 text-icon-secondary" />
          <input
            bind:this={search}
            type="text"
            role="combobox"
            data-slot="phone-input-search-input"
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-activedescendant={activeDescendant}
            aria-label={mergedLabels.searchPlaceholder}
            placeholder={mergedLabels.searchPlaceholder}
            value={query}
            class={phoneCountrySearchInputClassName}
            oninput={onSearchInput}
            onkeydown={onSearchKeyDown}
          />
        </div>
        <ul id={listboxId} role="listbox" aria-label={mergedLabels.countrySelect} class={phoneCountryListClassName}>
          {#each filtered as item (item.code)}
            <!-- Keeps focus in the search input while an option is pressed, so the press does not close the list first. The keys
                 that move between options go to the search input, which points at the option. -->
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <li
              id={idOf(item.code)}
              role="option"
              aria-selected={item.code === selected.code}
              data-highlighted={item.code === highlighted ? "" : undefined}
              data-slot="phone-input-option"
              class={phoneCountryItemClassName}
              onmousedown={(event) => event.preventDefault()}
              onpointermove={() => (highlighted = item.code)}
              onclick={() => selectCountry(item.code)}
            >
              <Logo country={item.code.toLowerCase() as FlagCode} size="sm" />
              <span class="min-w-0 flex-1 truncate">{item.name}</span>
              <span class="shrink-0 text-text-secondary tabular-nums">{item.dialCode}</span>
              {#if item.code === selected.code}
                <span data-slot="phone-input-indicator" class={phoneCountryIndicatorClassName}><IconCheck size={16} aria-hidden="true" /></span>
              {/if}
            </li>
          {/each}
        </ul>
        {#if filtered.length === 0}<p data-slot="phone-input-empty" role="status" class={phoneCountryEmptyClassName}>{mergedLabels.emptyText}</p>{/if}
      </div>
    </Portal>
  {/if}
</div>
