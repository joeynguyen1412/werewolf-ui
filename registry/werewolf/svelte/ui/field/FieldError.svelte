<script lang="ts">
  import IconAlertCircle from "@tabler/icons-svelte-runes/icons/alert-circle"

  import { cn } from "@/registry/werewolf/lib/utils"
  import Reveal from "@/registry/werewolf/svelte/lib/reveal.svelte"
  import { fieldErrorClassName, fieldErrorIconClassName, fieldErrorRevealClassName, type FieldTextProps } from "."
  import { useFieldText } from "./text.svelte"

  let { class: className, children, ...rest }: FieldTextProps = $props()
  const text = useFieldText("error")
  // An error that is there at the first render shows at once; one that comes later opens its space.
  const arrives = text.field.opened
</script>

<!-- Renders only with text. With text it sets aria-invalid on the control and joins its description. -->
<Reveal open={text.shown} {arrives} class={fieldErrorRevealClassName}>
  <p {...rest} data-slot="field-error" id={text.field.errorId} class={cn(fieldErrorClassName, className)}>
    <span data-slot="field-error-icon" aria-hidden="true" class={fieldErrorIconClassName}><IconAlertCircle size={12} /></span>
    <span {@attach text.shown ? text.hold : undefined}>{@render children?.()}</span>
  </p>
</Reveal>
{#if !text.shown}
  <!-- With no text the children wait here, so the error comes back as soon as they have some. -->
  <span hidden {@attach text.hold}>{@render children?.()}</span>
{/if}
