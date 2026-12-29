<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { tokensControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { Token } from "@/registry/werewolf/svelte/ui/token"
  import { TOKENIZER_SEPARATORS, tokenizerInputClassName, tokenizerVariants, type TokenizerProps } from "."

  // id, aria-label, aria-describedby and the other input attributes go on the text field, not the box around it.
  let {
    size = "md",
    value = $bindable(),
    defaultValue,
    onValueChange,
    max,
    name,
    disabled = false,
    placeholder,
    invalid = false,
    "aria-invalid": ariaInvalid,
    removeLabel,
    class: className,
    ref = $bindable(null),
    onkeydown,
    ...rest
  }: TokenizerProps = $props()

  // svelte-ignore state_referenced_locally
  let own = $state<string[]>(defaultValue ?? [])
  const values = $derived(value ?? own)
  // An app may pass the same text twice, so a repeat gets a key of its own.
  const keyed = $derived(values.map((item, index) => ({ item, key: values.indexOf(item) === index ? item : `${item} ${index}` })))
  let text = $state("")
  const full = $derived(max !== undefined && values.length >= max)
  const labelFor = (item: string) => (removeLabel ? removeLabel(item) : `Remove ${item}`)

  function change(next: string[]) {
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    own = []
    value = next
    onValueChange?.(next)
  }

  useAgentControl(() => tokensControl({ input: () => ref, values, max, change }))

  function add() {
    const next = text.trim()
    if (!next || full || values.includes(next)) return
    change([...values, next])
    text = ""
  }

  function remove(index: number) {
    change(values.filter((_, i) => i !== index))
    ref?.focus()
  }

  function onKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    onkeydown?.(event)
    // A key pressed during a composition belongs to the input method, not to the list.
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return
    // Enter adds the token instead of submitting the form; a comma never lands in the text.
    if (TOKENIZER_SEPARATORS.has(event.key) && (event.key === "," || text.trim())) {
      event.preventDefault()
      add()
    } else if (event.key === "Backspace" && text === "" && values.length > 0) {
      remove(values.length - 1)
    }
  }

  // A press on the box, between the tokens, puts the caret in the text field.
  function onMousedown(event: MouseEvent) {
    if (event.target === event.currentTarget) {
      event.preventDefault()
      ref?.focus()
    }
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div data-slot="tokenizer" data-size={size} class={cn(tokenizerVariants({ size }), className)} onmousedown={onMousedown}>
  {#each keyed as { item, key }, index (key)}
    {#if disabled}
      <Token>{item}</Token>
    {:else}
      <Token removeLabel={labelFor(item)} onRemove={() => remove(index)}>{item}</Token>
    {/if}
  {/each}
  <!-- At the cap the field still takes Backspace, to remove the last token, but no more text. -->
  <input
    bind:this={ref}
    bind:value={text}
    data-slot="tokenizer-input"
    class={tokenizerInputClassName}
    {disabled}
    readonly={full}
    placeholder={values.length ? undefined : placeholder}
    {...rest}
    aria-invalid={invalid ? true : ariaInvalid}
    onkeydown={onKeydown}
  />
  {#if name}
    {#each keyed as { item, key } (key)}
      <input type="hidden" {name} value={item} {disabled} />
    {/each}
  {/if}
</div>
