<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { kbdVariants, type KbdProps } from "."

  let { size = "md", class: className, children, ...rest }: KbdProps = $props()
</script>

<kbd {...rest} data-slot="kbd" data-size={size} class={cn(kbdVariants({ size }), className)}>{@render children?.()}</kbd>
