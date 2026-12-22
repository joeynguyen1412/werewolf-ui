<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { navbarActionsClassName, type NavbarClassProps } from "."

  let { class: className, children, ...rest }: NavbarClassProps = $props()
</script>

<div data-slot="navbar-actions" {...rest} class={cn(navbarActionsClassName, className)}>{@render children?.()}</div>
