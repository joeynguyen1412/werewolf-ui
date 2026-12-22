<script lang="ts">
  import { getContext } from "svelte"

  import { Label } from "@/registry/werewolf/svelte/ui/label"
  import { fieldKey, type FieldContext, type FieldLabelProps } from "."

  let { optional = false, children, ...rest }: FieldLabelProps = $props()
  const field = getContext<FieldContext | undefined>(fieldKey)
  if (!field) throw new Error("FieldLabel must be inside a Field")
</script>

<Label {...rest} data-slot="field-label" for={field.id} disabled={field.disabled} required={field.required} optional={field.required ? false : optional}>
  {@render children?.()}
</Label>
