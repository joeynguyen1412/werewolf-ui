<script lang="ts">
  import { getContext } from "svelte"

  import { fieldKey, type FieldContext, type FieldControlProps } from "."

  // Hands the field's id, name, state and messages to the one control inside it: an Input, a SelectTrigger, a native
  // element. Spread the props before your own attributes, so the ones set on the control itself win.
  let { child }: FieldControlProps = $props()
  const field = getContext<FieldContext | undefined>(fieldKey)
  if (!field) throw new Error("FieldControl must be inside a Field")
</script>

{@render child({
  props: {
    id: field.id,
    name: field.name,
    required: field.required || undefined,
    disabled: field.disabled || undefined,
    "aria-invalid": field.invalid || undefined,
    "aria-describedby": field.describedBy,
  },
})}
