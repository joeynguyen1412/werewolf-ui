<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { FLAGS } from "@/registry/werewolf/lib/flag-data"
  import { BRAND_LOGOS } from "@/registry/werewolf/lib/logo-data"
  import { logoCva, scopeIds, type LogoProps } from "."

  let { size = "md", label, name = "werewolf", country, colored = true, class: className, ...rest }: LogoProps = $props()
  // Ids inside a full-color mark are scoped to this copy, so two copies never share a gradient.
  const uid = $props.id()
  const scope = uid.replace(/[^a-zA-Z0-9_-]/g, "")

  const flag = $derived(country !== undefined ? FLAGS[country] : undefined)
  const brand = $derived(country === undefined ? BRAND_LOGOS[name] : undefined)
  const full = $derived(brand && !("svg" in brand) && colored && "color" in brand && brand.color ? brand.color : undefined)
  const brandColored = $derived(!!brand && colored && !!(brand.hex || ("color" in brand && brand.color)))
  const a11y = $derived({ role: label ? "img" : undefined, "aria-label": label || undefined, "aria-hidden": label ? undefined : ("true" as const) })
</script>

{#if country !== undefined && flag}
  <span {...rest} data-slot="logo" data-kind="flag" data-country={country} data-size={size} {...a11y} class={cn(logoCva({ kind: "flag", size }), className)}>
    <svg viewBox="0 0 640 480" class="size-full" aria-hidden="true" focusable="false">{@html scopeIds(flag, scope)}</svg>
  </span>
{:else if brand}
  <span
    {...rest}
    data-slot="logo"
    data-kind="brand"
    data-name={name}
    data-size={size}
    data-colored={brandColored ? "" : undefined}
    {...a11y}
    class={cn(logoCva({ kind: "brand", size }), className)}
  >
    {#if "svg" in brand}
      <svg viewBox={brand.viewBox} class="size-full" aria-hidden="true" focusable="false">{@html brand.svg}</svg>
    {:else if full}
      <svg viewBox={full.viewBox} class="size-full" aria-hidden="true" focusable="false">{@html scopeIds(full.svg, scope)}</svg>
    {:else}
      <svg viewBox="0 0 24 24" fill="currentColor" class="size-full" style:color={colored && brand.hex ? brand.hex : undefined} aria-hidden="true" focusable="false">
        <path d={brand.path} />
      </svg>
    {/if}
  </span>
{/if}
