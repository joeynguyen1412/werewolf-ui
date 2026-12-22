<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { breadcrumbLinkClassName, type BreadcrumbLinkProps } from "."

  let { class: className, children, child, ...rest }: BreadcrumbLinkProps = $props()
  const linkProps = $derived({ ...rest, "data-slot": "breadcrumb-link", class: cn(breadcrumbLinkClassName, className) })
</script>

{#if child}{@render child({ props: linkProps })}{:else}<a {...linkProps}>{@render children?.()}</a>{/if}
