<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { Separator } from "@/registry/werewolf/svelte/ui/separator"
  import { readSidebar } from "./state.svelte"
  import { sidebarCompactPaddingClassName, sidebarFooterClassName, sidebarRailPaddingClassName, type SidebarPartProps } from "."

  let { class: className, children, ...rest }: SidebarPartProps = $props()
  const sidebar = readSidebar()
</script>

<footer data-slot="sidebar-footer" class={cn(sidebarFooterClassName, sidebar?.rail && sidebarRailPaddingClassName, sidebarCompactPaddingClassName, className)} {...rest}>
  <Separator />
  <div data-slot="sidebar-footer-actions" class="flex flex-col gap-sm">{@render children?.()}</div>
</footer>
