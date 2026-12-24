<script lang="ts">
  import { getContext } from "svelte"
  import IconEye from "@tabler/icons-svelte-runes/icons/eye"
  import IconEyeOff from "@tabler/icons-svelte-runes/icons/eye-off"
  import IconLoader2 from "@tabler/icons-svelte-runes/icons/loader-2"
  import IconX from "@tabler/icons-svelte-runes/icons/x"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { fieldControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { useInitial } from "@/registry/werewolf/svelte/lib/presence.svelte"
  import {
    focusInput,
    inputClearClassName,
    inputGroupButtonClassName,
    inputGroupKey,
    inputGroupVariants,
    inputIconClassName,
    inputInGroupClassName,
    inputSpinnerClassName,
    inputTextDisabledClassName,
    inputTextVariants,
    inputVariants,
    numberSpinClassName,
    type InputGroupContext,
    type InputProps,
  } from "."

  // Attributes (placeholder, name, id, aria-label) go on the <input>, never on the box around it.
  let {
    size = "md",
    type = "text",
    value = $bindable(),
    defaultValue,
    leadingText,
    trailingText,
    invalid = false,
    clearable = false,
    clearLabel = "Clear",
    loading = false,
    loadingLabel = "Loading",
    showPasswordToggle: showPasswordToggleProp = false,
    showPasswordLabel = "Show password",
    disabled,
    readonly,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    class: className,
    leadingIcon,
    trailingIcon,
    onValueChange,
    onClear,
    ref = $bindable(null),
    oninput,
    onkeydown,
    ...rest
  }: InputProps = $props()

  const group = getContext<InputGroupContext | undefined>(inputGroupKey)
  const fieldSize = $derived(group?.size ?? size)
  const uid = $props.id()
  const leadingTextId = `${uid}-leading`
  const trailingTextId = `${uid}-trailing`

  useAgentControl(() => fieldControl(() => ref, { kind: "input", sensitive: type === "password" }))

  const current = $derived(String(value ?? defaultValue ?? ""))
  // svelte-ignore state_referenced_locally
  const initialValue = current
  const hasValue = $derived(current.length > 0)
  // The toggle reveals a password; on any other type it has nothing to reveal.
  const showPasswordToggle = $derived(showPasswordToggleProp && type === "password")
  let passwordShown = $state(false)
  const loadingInitially = useInitial(() => loading)

  const hasEnd = $derived(clearable || loading || showPasswordToggle)
  const bare = $derived(!group && !leadingIcon && !trailingIcon && !leadingText && !trailingText && !hasEnd)
  // The fixed text is part of what the value means, so the input points at it after any description passed in.
  const describedBy = $derived(
    [ariaDescribedBy, !bare && leadingText ? leadingTextId : undefined, !bare && trailingText ? trailingTextId : undefined].filter(Boolean).join(" ") ||
      undefined,
  )
  const iconSize = $derived(fieldSize === "xl" ? 20 : 16)
  const textClass = (position: "leading" | "trailing") => cn(inputTextVariants({ position, size: fieldSize }), disabled && inputTextDisabledClassName)

  function set(next: string) {
    value = next
    onValueChange?.(next)
  }
  function onInput(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    oninput?.(event)
    if (type === "file") return
    set(event.currentTarget.value)
  }
  // A form reset puts it back to what it started with, as a native control goes back to its default.
  $effect(() => {
    const page = ref?.getRootNode()
    const reset = (event: Event) => {
      if (event.defaultPrevented || event.target !== ref?.form) return
      if (type !== "file" && current !== initialValue) set(initialValue)
    }
    page?.addEventListener("reset", reset)
    return () => page?.removeEventListener("reset", reset)
  })
  // Empties the field the way typing would, then hands focus back to it.
  function clear() {
    set("")
    onClear?.()
    ref?.focus()
  }
  function onKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    onkeydown?.(event)
    if (event.defaultPrevented) return
    if (clearable && type === "search" && event.key === "Escape" && event.currentTarget.value) {
      event.preventDefault()
      clear()
    }
  }
  const inputProps = $derived({
    ...rest,
    "data-slot": "input",
    "data-size": fieldSize,
    type: showPasswordToggle && passwordShown ? "text" : type,
    ...(type === "file" ? {} : { value: current, defaultValue: initialValue }),
    disabled,
    readonly: readonly || undefined,
    "aria-invalid": invalid || ariaInvalid || undefined,
    "aria-busy": loading || undefined,
    "aria-describedby": describedBy,
    oninput: onInput,
    onkeydown: onKeydown,
  })
</script>

{#if bare}
  <input bind:this={ref} {...inputProps} class={cn(inputVariants({ size: fieldSize }), type === "number" && numberSpinClassName, className)} />
{:else}
  {#snippet parts()}
    {#if leadingText}
      <span id={leadingTextId} data-slot="input-text" data-position="leading" class={textClass("leading")}>{#if typeof leadingText === "function"}{@render leadingText()}{:else}{leadingText}{/if}</span>
    {/if}
    {#if leadingIcon}<span data-slot="input-icon" data-position="leading" aria-hidden="true" class={inputIconClassName}>{@render leadingIcon()}</span>{/if}
    <input bind:this={ref} {...inputProps} class={cn(inputInGroupClassName, type === "number" && numberSpinClassName, group && className)} />
    <!-- The Spinner arc inline (16px, secondary icon color), so Input adds no registry dependency. -->
    {#if loading}
      <span role="status" data-slot="input-spinner" data-initial={loadingInitially.current || undefined} class={inputSpinnerClassName}>
        <IconLoader2 size={16} aria-hidden="true" class="motion-safe:animate-spin" />
        <span class="sr-only">{loadingLabel}</span>
      </span>
    {/if}
    {#if clearable && !disabled && !readonly}
      <span data-slot="input-clear-slot" inert={!hasValue || undefined} class={inputClearClassName}>
        <button type="button" data-slot="input-clear" aria-label={clearLabel} class={inputGroupButtonClassName} onclick={clear}>
          <IconX size={iconSize} aria-hidden="true" />
        </button>
      </span>
    {/if}
    {#if showPasswordToggle}
      <button
        type="button"
        data-slot="input-password-toggle"
        aria-label={showPasswordLabel}
        aria-pressed={passwordShown}
        {disabled}
        class={inputGroupButtonClassName}
        onclick={() => (passwordShown = !passwordShown)}
      >
        <!-- Both eyes stay mounted in one cell and cross-fade, so the mark changes in place (DESIGN.md 11). -->
        <span aria-hidden="true" class="grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard">
          <IconEye size={iconSize} class={cn(passwordShown && "opacity-0")} />
          <IconEyeOff size={iconSize} class={cn(!passwordShown && "opacity-0")} />
        </span>
      </button>
    {/if}
    {#if trailingIcon}<span data-slot="input-icon" data-position="trailing" aria-hidden="true" class={inputIconClassName}>{@render trailingIcon()}</span>{/if}
    {#if trailingText}
      <span id={trailingTextId} data-slot="input-text" data-position="trailing" class={textClass("trailing")}>{#if typeof trailingText === "function"}{@render trailingText()}{:else}{trailingText}{/if}</span>
    {/if}
  {/snippet}
  {#if group}
    <!-- Inside an InputGroup the group draws the box, so the parts render as they are. -->
    {@render parts()}
  {:else}
    <!-- svelte-ignore a11y_no_static_element_interactions: a press on the box focuses the input, which is the control. -->
    <div
      data-slot="input-group"
      data-size={fieldSize}
      class={cn(inputGroupVariants({ size: fieldSize }), (leadingText || trailingText) && "overflow-hidden", leadingText && "ps-0", trailingText && "pe-0", className)}
      onpointerdown={focusInput}
    >
      {@render parts()}
    </div>
  {/if}
{/if}
