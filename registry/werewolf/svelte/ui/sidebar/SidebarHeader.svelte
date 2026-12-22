<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { readSidebar } from "./state.svelte"
  import { sidebarCompactPaddingClassName, sidebarHeaderClassName, sidebarRailPaddingClassName, type SidebarPartProps } from "."

  let { class: className, children, ...rest }: SidebarPartProps = $props()
  const sidebar = readSidebar()
</script>

<div data-slot="sidebar-header" class={cn(sidebarHeaderClassName, sidebar?.rail && sidebarRailPaddingClassName, sidebarCompactPaddingClassName, className)} {...rest}>
  {@render children?.()}
</div>
