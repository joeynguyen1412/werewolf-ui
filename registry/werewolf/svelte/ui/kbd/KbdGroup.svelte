<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { kbdGroupClassName, type KbdGroupProps } from "."

  let { class: className, children, ...rest }: KbdGroupProps = $props()
</script>

<span {...rest} data-slot="kbd-group" class={cn(kbdGroupClassName, className)}>{@render children?.()}</span>
