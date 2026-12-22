<script lang="ts">
  import { Select as SelectPrimitive } from "bits-ui"

  import type { SelectPartProps } from "."

  // Options under one heading. role="group", labelled by the SelectLabel inside it.
  let { children, ...rest }: SelectPartProps = $props()
</script>

<SelectPrimitive.Group {...rest} data-slot="select-group">{@render children?.()}</SelectPrimitive.Group>
