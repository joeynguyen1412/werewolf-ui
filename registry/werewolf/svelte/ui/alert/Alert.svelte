<script lang="ts">
  import IconAlertCircle from "@tabler/icons-svelte-runes/icons/alert-circle"
  import IconAlertTriangle from "@tabler/icons-svelte-runes/icons/alert-triangle"
  import IconCircleCheck from "@tabler/icons-svelte-runes/icons/circle-check"
  import IconInfoCircle from "@tabler/icons-svelte-runes/icons/info-circle"
  import IconX from "@tabler/icons-svelte-runes/icons/x"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { alertClassName, alertCloseClassName, alertColors, alertIconClassName, alertIconColors, type AlertProps } from "."

  let {
    variant = "info",
    title,
    hideIcon = false,
    dismissible = false,
    dismissLabel,
    onDismiss,
    class: className,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    icon,
    action,
    children,
    ...rest
  }: AlertProps = $props()
  const titleId = $props.id()
  const icons = { info: IconInfoCircle, success: IconCircleCheck, warning: IconAlertTriangle, danger: IconAlertCircle }
  const Icon = $derived(icons[variant])
</script>

<section
  {...rest}
  data-slot="alert"
  data-variant={variant}
  aria-label={ariaLabel}
  aria-labelledby={ariaLabelledBy ?? (ariaLabel ? undefined : titleId)}
  class={cn(alertClassName, alertColors[variant], className)}
>
  {#if !hideIcon}
    <span data-slot="alert-icon" aria-hidden="true" class={cn(alertIconClassName, alertIconColors[variant])}>
      {#if icon}{@render icon()}{:else}<Icon size={16} />{/if}
    </span>
  {/if}
  <div data-slot="alert-content" class="flex min-w-0 flex-1 flex-col gap-xs">
    <h3 id={titleId} data-slot="alert-title" class="font-medium">{#if typeof title === "function"}{@render title()}{:else}{title}{/if}</h3>
    {#if children}<div data-slot="alert-body" class="text-sm">{@render children()}</div>{/if}
    {#if action}<div data-slot="alert-actions" class="py-xs">{@render action()}</div>{/if}
  </div>
  {#if dismissible}
    <button data-slot="alert-close" type="button" aria-label={dismissLabel} class={alertCloseClassName} onclick={() => onDismiss?.()}>
      <IconX size={16} aria-hidden="true" />
    </button>
  {/if}
</section>
