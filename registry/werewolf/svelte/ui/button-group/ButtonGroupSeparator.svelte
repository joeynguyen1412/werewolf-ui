<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { buttonGroupSeparatorClassName, type ButtonGroupSeparatorProps } from "."

  // Decorative: the Buttons around it carry their own names, so screen readers skip the line.
  let { class: className }: ButtonGroupSeparatorProps = $props()
</script>

<!-- svelte-ignore a11y_role_supports_aria_props -->
<div data-slot="button-group-separator" role="none" aria-hidden="true" class={cn(buttonGroupSeparatorClassName, className)}></div>
