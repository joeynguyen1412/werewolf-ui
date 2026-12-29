<script lang="ts">
  import { getContext } from "svelte"

  import { Input } from "@/registry/werewolf/svelte/ui/input"
  import { Label } from "@/registry/werewolf/svelte/ui/label"
  import ColorPickerSwatch from "./ColorPickerSwatch.svelte"
  import { colorPickerHexErrorClassName, colorPickerHexFieldClassName, colorPickerHexRowClassName, colorPickerKey, hexToHsv, normalizeHex, type ColorPickerContext } from "."

  // The hex field: the main way for screen reader users to pick a color. Typed text applies on Enter or blur.
  const picker = getContext<ColorPickerContext | undefined>(colorPickerKey)
  if (!picker) throw new Error("ColorPicker parts must be used inside ColorPicker")
  const color = picker.state
  const uid = $props.id()
  const id = `${uid}-hex`
  const errorId = `${uid}-error`
  let draft = $state<string | null>(null)
  const text = $derived(draft ?? color.hex)
  const invalid = $derived(draft !== null && normalizeHex(draft) === null)

  $effect(() => {
    color.hex
    draft = null
  })

  $effect(() => {
    picker!.revertHex.value = () => {
      if (draft === null) return false
      draft = null
      return true
    }
    return () => (picker!.revertHex.value = null)
  })

  function submit() {
    if (draft === null) return
    const next = normalizeHex(draft)
    if (!next) return
    color.apply(hexToHsv(next, color.hsv.h))
    color.commit()
    draft = null
  }
  function onkeydown(e: KeyboardEvent) {
    if (e.key !== "Enter") return
    e.preventDefault()
    submit()
  }
  const size = $derived(picker.isDesktop ? "md" : "lg")
</script>

<!-- The panel already dims as a whole, so a disabled field here would dim twice. -->
<div data-slot="color-picker-hex" class={colorPickerHexRowClassName}>
  <Label for={id}>{picker.labels.hex}</Label>
  <Input
    {id}
    {size}
    maxlength={7}
    spellcheck="false"
    autocomplete="off"
    readonly={picker.disabled || undefined}
    tabindex={picker.disabled ? -1 : undefined}
    aria-disabled={picker.disabled || undefined}
    value={text}
    placeholder={picker.labels.hexPlaceholder}
    aria-invalid={invalid || undefined}
    aria-describedby={invalid && picker.labels.hexError ? errorId : undefined}
    class={colorPickerHexFieldClassName}
    onValueChange={(value) => (draft = value)}
    onblur={submit}
    {onkeydown}
  >
    {#snippet leadingIcon()}<ColorPickerSwatch color={color.hex} {size} class="pointer-events-none" />{/snippet}
  </Input>
  {#if invalid && picker.labels.hexError}<p id={errorId} role="alert" class={colorPickerHexErrorClassName}>{picker.labels.hexError}</p>{/if}
</div>
