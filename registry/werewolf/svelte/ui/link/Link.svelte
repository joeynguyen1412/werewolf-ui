<script lang="ts">
  import IconExternalLink from "@tabler/icons-svelte-runes/icons/external-link"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { linkClassName, linkColors, safeRel, type LinkProps } from "."

  let { variant = "default", external = false, child, href, target, rel, class: className, children, ...rest }: LinkProps = $props()

  // A link that opens a new tab gets noopener and noreferrer, whatever rel says.
  const linkProps = $derived({
    ...rest,
    "data-slot": "link",
    "data-variant": variant,
    "data-external": external || undefined,
    href,
    target,
    rel: safeRel(target, rel),
    class: cn(linkClassName, linkColors[variant], className),
  })
</script>

{#if child}
  {@render child({ props: linkProps })}
{:else}
  <a {...linkProps}>{@render children?.()}{#if external}<IconExternalLink size={16} aria-hidden="true" />{/if}</a>
{/if}
