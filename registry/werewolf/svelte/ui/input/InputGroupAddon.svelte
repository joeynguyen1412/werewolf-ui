<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { inputGroupAddonClassName, type InputGroupAddonProps } from "."

  let { class: className, children, ...rest }: InputGroupAddonProps = $props()
</script>

<span data-slot="input-group-addon" {...rest} class={cn(inputGroupAddonClassName, className)}>{@render children?.()}</span>
