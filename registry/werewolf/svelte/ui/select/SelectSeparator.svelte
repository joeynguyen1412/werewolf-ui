<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { selectSeparatorClassName, type SelectSeparatorProps } from "."

  // Decorative (aria-hidden): the groups already tell assistive tech where one set of options ends.
  let { class: className, ...rest }: SelectSeparatorProps = $props()
</script>

<div {...rest} data-slot="select-separator" aria-hidden="true" class={cn(selectSeparatorClassName, className)}></div>
