<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { badgeDotClassName, badgeDotColors, badgeDotRingClassName, badgeVariants, type BadgeProps } from "."

  let { variant = "default", size = "md", dot = false, ring = false, "aria-label": ariaLabel, class: className, children, ...rest }: BadgeProps = $props()
</script>

<!-- A dot with no label is the dot alone: no pill, padding or height. With aria-label it is an image with that name
     (a notification dot that means something); without one it is decorative, for a parent that names it. -->
{#if dot && !children}
  <!-- Your attributes come last, as in React, so a parent can rename the slot (BottomNav's dot). -->
  <span
    data-slot="badge"
    data-variant={variant}
    data-dot-only=""
    role={ariaLabel ? "img" : undefined}
    aria-label={ariaLabel}
    aria-hidden={ariaLabel ? undefined : "true"}
    class={cn(badgeDotClassName, "inline-block", badgeDotColors[variant], ring && badgeDotRingClassName, className)}
    {...rest}
  ></span>
{:else}
  <span data-slot="badge" data-variant={variant} data-size={size} aria-label={ariaLabel} class={cn(badgeVariants({ variant, size }), className)} {...rest}>
    {#if dot}<span data-slot="badge-dot" aria-hidden="true" class={cn(badgeDotClassName, badgeDotColors[variant])}></span>{/if}{@render children?.()}
  </span>
{/if}
