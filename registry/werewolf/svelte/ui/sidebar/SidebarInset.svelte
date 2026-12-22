<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { sidebarInsetContentClassName, type SidebarPartProps } from "."

  let { class: className, children, ...rest }: SidebarPartProps = $props()
</script>

<main data-slot="sidebar-inset" class={cn(sidebarInsetContentClassName, className)} {...rest}>{@render children?.()}</main>
