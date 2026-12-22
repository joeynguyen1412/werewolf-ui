<script lang="ts">
  import { getContext, onDestroy } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { navbarKey, navbarLinkClassName, navbarMenuLinkClassName, type NavbarContext, type NavbarLinkProps } from "."

  // Attributes (an href, a handler) go to the link, not to the list item around it.
  let { active = false, class: className, onclick, child, children, ...rest }: NavbarLinkProps = $props()
  const navbar = getContext<NavbarContext>(navbarKey)
  // Inside a NavbarMenu that reads its links, the link only tells it whether it is current.
  if (navbar.collect) onDestroy(navbar.collect(() => active))

  // Following a link closes the sheet, so the next page is not covered.
  function handleClick(event: MouseEvent & { currentTarget: EventTarget & HTMLAnchorElement }) {
    onclick?.(event)
    if (navbar.inMenu) navbar.close()
  }
  const linkProps = $derived({
    ...rest,
    "data-slot": "navbar-link",
    "data-current": active || undefined,
    "aria-current": active ? ("page" as const) : undefined,
    class: cn(navbarLinkClassName, navbar.inMenu && navbarMenuLinkClassName, className),
    onclick: handleClick,
  })
</script>

{#if !navbar.collect}
  <li class="flex shrink-0">
    {#if child}{@render child({ props: linkProps })}{:else}<a {...linkProps}>{@render children?.()}</a>{/if}
  </li>
{/if}
