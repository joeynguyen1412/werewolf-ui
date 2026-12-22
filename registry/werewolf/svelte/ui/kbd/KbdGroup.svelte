<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { kbdGroupClassName, type KbdGroupProps } from "."

  let { class: className, children, ...rest }: KbdGroupProps = $props()
</script>

<span data-slot="kbd-group" {...rest} class={cn(kbdGroupClassName, className)}>{@render children?.()}</span>
