<script lang="ts">
  import { setContext, type Snippet } from "svelte"

  import { menuCoordinatorKey, navbarKey, type MenuCoordinator, type NavbarContext } from "."

  // Gives the part of the bar under it its own context: the sheet's copy of the links, or the links of one submenu.
  let { navbar, coordinator, children }: { navbar: NavbarContext; coordinator?: MenuCoordinator | null; children?: Snippet } = $props()
  // svelte-ignore state_referenced_locally
  setContext(navbarKey, navbar)
  // svelte-ignore state_referenced_locally
  if (coordinator !== undefined) setContext(menuCoordinatorKey, coordinator)
</script>

{@render children?.()}
