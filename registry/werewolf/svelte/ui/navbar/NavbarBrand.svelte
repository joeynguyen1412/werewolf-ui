<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { navbarBrandClassName, type NavbarBrandProps } from "."

  let { class: className, child, children, ...rest }: NavbarBrandProps = $props()
  const brandProps = $derived({ ...rest, "data-slot": "navbar-brand", class: cn(navbarBrandClassName, className) })
</script>

{#if child}{@render child({ props: brandProps })}{:else}<a {...brandProps}>{@render children?.()}</a>{/if}
