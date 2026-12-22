<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { inputGroupButtonClassName, type InputGroupButtonProps } from "."

  // A small ghost button inside an InputGroup: copy, send, open a picker.
  let { iconOnly = false, type = "button", class: className, children, ...rest }: InputGroupButtonProps = $props()
</script>

<button {...rest} data-slot="input-group-button" data-icon-only={iconOnly || undefined} {type} class={cn(inputGroupButtonClassName, iconOnly && "px-0", className)}>{@render children?.()}</button>
