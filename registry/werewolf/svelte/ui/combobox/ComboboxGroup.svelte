<script lang="ts">
  import { setContext } from "svelte"

  import { comboboxGroupKey, type ComboboxGroupContext, type ComboboxGroupProps } from "."

  let { heading, children }: ComboboxGroupProps = $props()
  setContext<ComboboxGroupContext>(comboboxGroupKey, {
    get heading() {
      return heading
    },
  })
</script>

{@render children?.()}
