<script lang="ts">
  import { Select as SelectPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { selectLabelClassName, type SelectPartProps } from "."

  let { class: className, children, ...rest }: SelectPartProps = $props()
</script>

<SelectPrimitive.GroupHeading {...rest} data-slot="select-label" class={cn(selectLabelClassName, className)}>{@render children?.()}</SelectPrimitive.GroupHeading>
