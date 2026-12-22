<script lang="ts">
  import { setContext, untrack } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { fieldKey, fieldVariants, type FieldContext, type FieldPart, type FieldProps } from "."

  let { orientation = "vertical", id: idProp, name, required = false, disabled = false, invalid = false, class: className, children, ...rest }: FieldProps = $props()
  const uid = $props.id()
  const descriptionId = `${uid}-description`
  const errorId = `${uid}-error`
  // How many descriptions and errors show text now: each registers itself while it does.
  const counts = $state<Record<FieldPart, number>>({ description: 0, error: 0 })
  const isInvalid = $derived(invalid || counts.error > 0)
  let opened = $state(false)
  $effect(() => {
    opened = true
  })

  setContext<FieldContext>(fieldKey, {
    get id() {
      return idProp ?? `${uid}-control`
    },
    get name() {
      return name
    },
    get required() {
      return required
    },
    get disabled() {
      return disabled
    },
    get invalid() {
      return isInvalid
    },
    get opened() {
      return opened
    },
    descriptionId,
    errorId,
    get describedBy() {
      return [counts.description > 0 && descriptionId, counts.error > 0 && errorId].filter(Boolean).join(" ") || undefined
    },
    // Untracked, so the part's effect that registers it never reruns on the count it writes.
    register(part) {
      untrack(() => (counts[part] += 1))
      return () => untrack(() => (counts[part] -= 1))
    },
  })
</script>

<div
  {...rest}
  data-slot="field"
  data-orientation={orientation}
  data-disabled={disabled ? "" : undefined}
  data-invalid={isInvalid ? "" : undefined}
  class={cn(fieldVariants({ orientation }), className)}
>
  {@render children?.()}
</div>
