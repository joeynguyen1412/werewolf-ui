<script lang="ts">
  import { getContext } from "svelte"

  import { colorPickerKey, colorPickerPresetClassName, colorPickerSwatchesClassName, hexToHsv, normalizeHex, type ColorPickerContext } from "."

  // The presets: one press picks the color.
  const picker = getContext<ColorPickerContext | undefined>(colorPickerKey)
  if (!picker) throw new Error("ColorPicker parts must be used inside ColorPicker")
  const canonical = (preset: string) => normalizeHex(preset) ?? preset
  function pick(preset: string) {
    picker!.revertHex.value?.()
    picker!.state.apply(hexToHsv(canonical(preset), picker!.state.hsv.h))
    picker!.state.commit()
  }
</script>

{#if picker.swatches.length}
  <div data-slot="color-picker-swatches" class={colorPickerSwatchesClassName}>
    {#each picker.swatches as preset (preset)}
      <button
        type="button"
        disabled={picker.disabled}
        aria-label={preset}
        aria-pressed={canonical(preset) === picker.state.hex}
        class={colorPickerPresetClassName}
        style={`background-color: ${canonical(preset)}`}
        onclick={() => pick(preset)}
      ></button>
    {/each}
  </div>
{/if}
