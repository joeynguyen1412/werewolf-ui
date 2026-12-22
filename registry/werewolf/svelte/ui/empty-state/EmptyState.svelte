<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import type { EmptyStateProps } from "."

  let { title, description, class: className, "aria-label": ariaLabel, "aria-labelledby": ariaLabelledBy, icon, action, ...rest }: EmptyStateProps = $props()
  const titleId = $props.id()
</script>

<section
  {...rest}
  data-slot="empty-state"
  aria-label={ariaLabel}
  aria-labelledby={ariaLabelledBy ?? (ariaLabel ? undefined : titleId)}
  class={cn("flex flex-col items-center gap-lg p-2xl text-center font-sans", className)}
>
  {#if icon}<span data-slot="empty-state-icon" aria-hidden="true" class="inline-flex shrink-0 [&_svg]:text-icon-secondary">{@render icon()}</span>{/if}
  <h3 id={titleId} data-slot="empty-state-title" class="text-md font-medium text-text-primary">{#if typeof title === "function"}{@render title()}{:else}{title}{/if}</h3>
  {#if description != null}
    <div data-slot="empty-state-description" class="max-w-sm text-sm text-text-secondary">{#if typeof description === "function"}{@render description()}{:else}{description}{/if}</div>
  {/if}
  {#if action}<div data-slot="empty-state-actions" class="flex flex-wrap items-center justify-center gap-sm">{@render action()}</div>{/if}
</section>
